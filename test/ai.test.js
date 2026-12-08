/* Testes da ponte de IA (failsafe Gemini → Pollinations → ...). Provedores falsos em servidores locais. */
const test = require('node:test'), assert = require('node:assert'), http = require('http');

for (const k of ['ANTHROPIC_API_KEY', 'OPENAI_API_KEY', 'RADIA_AI_BASE_URL', 'GEMINI_API_KEY', 'POLLINATIONS_API_KEY', 'POLLINATIONS_BASE_URL', 'RADIA_AI_ORDER', 'RADIA_AI', 'GEMINI_MODEL', 'RADIA_GEMINI_MODEL']) delete process.env[k];
const { createAI, pollinationsUrl } = require('../lib/ai');

// Provedores falsos: o comportamento muda conforme a variável "modo".
const modo = { gemini: 'ok', poll: 'ok' }, seen = { gemini: [], poll: [] };
function fake(name, handler) {
  return new Promise((r) => {
    const s = http.createServer((req, res) => {
      let b = '';
      req.on('data', (d) => (b += d));
      req.on('end', () => { seen[name].push({ url: req.url, headers: req.headers, body: JSON.parse(b) }); handler(req, res); });
    }).listen(0, '127.0.0.1', () => r(s));
  });
}
let gs, ps;
test.before(async () => {
  gs = await fake('gemini', (req, res) => {
    if (modo.gemini === 'erro') { res.statusCode = 500; return res.end('{"error":"x"}'); }
    if (modo.gemini === '429') { res.statusCode = 429; return res.end('{"error":"quota"}'); }
    res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'pensando', thought: true }, { text: '["do gemini"]' }] } }] }));
  });
  ps = await fake('poll', (req, res) => {
    if (modo.poll === 'erro') { res.statusCode = 503; return res.end('{}'); }
    res.end(JSON.stringify({ choices: [{ message: { content: '["do pollinations"]' } }] }));
  });
  process.env.GEMINI_API_KEY = 'chave-gemini';
  process.env.GEMINI_MODEL = 'gemini-flash-latest';
  process.env.RADIA_GEMINI_BASE_URL = 'http://127.0.0.1:' + gs.address().port;
  process.env.POLLINATIONS_API_KEY = 'chave-poll';
  process.env.POLLINATIONS_BASE_URL = 'http://127.0.0.1:' + ps.address().port + '/v1';
});
test.after(() => { gs.close(); ps.close(); });

test('ordem padrão: Gemini primeiro, com pedido de JSON e sem o "pensamento"', async () => {
  const ai = createAI();
  assert.deepStrictEqual(ai.status(), { enabled: true, providers: ['gemini', 'pollinations'] });
  const r = await ai.handle('t1', { prompt: 'oi', json: true });
  assert.deepStrictEqual(r.body, { text: '["do gemini"]', provider: 'gemini' });
  const req = seen.gemini.at(-1);
  assert.match(req.url, /\/v1beta\/models\/gemini-flash-latest:generateContent$/);
  assert.strictEqual(req.headers['x-goog-api-key'], 'chave-gemini');
  assert.strictEqual(req.body.generationConfig.responseMimeType, 'application/json');
});

test('se o Gemini falha, o Pollinations responde (com a chave e o endereço /v1/chat/completions)', async () => {
  modo.gemini = 'erro';
  const r = await createAI().handle('t2', { prompt: 'oi' });
  assert.deepStrictEqual(r.body, { text: '["do pollinations"]', provider: 'pollinations' });
  const req = seen.poll.at(-1);
  assert.strictEqual(req.url, '/v1/chat/completions');
  assert.strictEqual(req.headers.authorization, 'Bearer chave-poll');
  assert.strictEqual(req.body.model, 'openai');
  modo.gemini = 'ok';
});

test('Gemini no limite de uso (429) fica 1 minuto de fora', async () => {
  const ai = createAI();
  modo.gemini = '429';
  assert.strictEqual((await ai.handle('t3', { prompt: 'a' })).body.provider, 'pollinations');
  const n = seen.gemini.length;
  modo.gemini = 'ok';
  assert.strictEqual((await ai.handle('t3', { prompt: 'b' })).body.provider, 'pollinations');
  assert.strictEqual(seen.gemini.length, n, 'não chamou o Gemini durante a pausa');
});

test('todos falhando: erro claro, sem derrubar o servidor', async () => {
  modo.gemini = 'erro'; modo.poll = 'erro';
  const r = await createAI().handle('t4', { prompt: 'oi' });
  assert.strictEqual(r.code, 502);
  modo.gemini = 'ok'; modo.poll = 'ok';
});

test('ordem configurável e limite por usuário', async () => {
  process.env.RADIA_AI_ORDER = 'pollinations,gemini';
  const ai = createAI();
  assert.strictEqual((await ai.handle('t5', { prompt: 'oi' })).body.provider, 'pollinations');
  delete process.env.RADIA_AI_ORDER;
  let last;
  for (let i = 0; i < 21; i++) last = await ai.handle('mesmo', { prompt: 'x' });
  assert.strictEqual(last.code, 429);
});

test('endereços do Pollinations: novo e antigo', () => {
  const save = process.env.POLLINATIONS_BASE_URL;
  delete process.env.POLLINATIONS_BASE_URL;
  assert.strictEqual(pollinationsUrl(), 'https://gen.pollinations.ai/v1/chat/completions');
  process.env.POLLINATIONS_BASE_URL = 'https://text.pollinations.ai/openai';
  assert.strictEqual(pollinationsUrl(), 'https://text.pollinations.ai/openai');
  process.env.POLLINATIONS_BASE_URL = 'https://gen.pollinations.ai/v1/';
  assert.strictEqual(pollinationsUrl(), 'https://gen.pollinations.ai/v1/chat/completions');
  process.env.POLLINATIONS_BASE_URL = save;
});
