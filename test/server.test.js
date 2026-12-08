/* Testes do servidor: node --test   (sobe o servidor numa porta livre com um banco temporário) */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');

const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'radia-test-'));
process.env.RADIA_DATA = DATA;
process.env.RADIA_NO_VENDOR = '1';
delete process.env.RADIA_ROOT_PASSWORD;
delete process.env.ANTHROPIC_API_KEY;
delete process.env.RADIA_AI_BASE_URL;
for (const k of ['GEMINI_API_KEY', 'POLLINATIONS_API_KEY', 'POLLINATIONS_BASE_URL', 'OPENAI_API_KEY']) delete process.env[k];

// Conta no formato antigo (hash feito no navegador), para testar a migração.
const legacySalt = 'abc123';
fs.writeFileSync(path.join(DATA, 'db.json'), JSON.stringify({ radia_users: { velho: { u: 'velho', salt: legacySalt, h: crypto.createHash('sha256').update(legacySalt + 'senha-antiga').digest('hex'), role: 'user', status: 'active', limits: '{}', conduct: '', orders: '[]' } } }));

const { server, store } = require('../server');
let base;
test.before(() => new Promise((r) => server.listen(0, '127.0.0.1', () => { base = 'http://127.0.0.1:' + server.address().port; r(); })));
test.after(() => { server.close(); fs.rmSync(DATA, { recursive: true, force: true }); });

// Cliente simples com cookie de sessão.
function client() {
  let cookie = '';
  async function call(method, p, body, headers) {
    const r = await fetch(base + p, { method, headers: { 'content-type': 'application/json', 'x-radia': '1', ...(cookie ? { cookie } : {}), ...(headers || {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
    const sc = r.headers.get('set-cookie');
    if (sc) cookie = sc.split(';')[0].endsWith('=') ? '' : sc.split(';')[0];
    let j = null; try { j = await r.json(); } catch (e) { /* sem corpo */ }
    return { status: r.status, body: j, headers: r.headers };
  }
  return { call, get: (p) => call('GET', p), post: (p, b) => call('POST', p, b), put: (p, b) => call('PUT', p, b), del: (p) => call('DELETE', p) };
}
const chan = (id, owner, extra) => ({ json: JSON.stringify({ id, name: 'radIA ' + id, owner, team: [], req: [], pub: true, cast: [{ id: 'a1' }], ...(extra || {}) }), owner, ts: 1 });

test('arquivos privados não são servidos', async () => {
  for (const p of ['/server.js', '/lib/auth.js', '/data/db.json', '/.git/config', '/set-root-password.js', '/test/server.test.js', '/js/../server.js', '/.DS_Store']) {
    const r = await fetch(base + p);
    assert.strictEqual(r.status, 404, p);
  }
  for (const p of ['/', '/index.html', '/css/app.css', '/js/00-base.js', '/db-shim.js']) {
    const r = await fetch(base + p);
    assert.strictEqual(r.status, 200, p);
    assert.strictEqual(r.headers.get('x-content-type-options'), 'nosniff');
  }
});

test('escritas sem o cabeçalho X-Radia são recusadas (CSRF)', async () => {
  const r = await fetch(base + '/api/auth/login', { method: 'POST', body: JSON.stringify({ u: 'root', p: 'arcano' }) });
  assert.strictEqual(r.status, 403);
});

test('login do root com senha padrão e sessão por cookie', async () => {
  const c = client();
  assert.strictEqual((await c.post('/api/auth/login', { u: 'root', p: 'errada' })).status, 401);
  const r = await c.post('/api/auth/login', { u: 'root', p: 'arcano' });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.user.role, 'root');
  assert.strictEqual(r.body.rootDefault, true);
  assert.match(r.headers.get('set-cookie'), /HttpOnly/);
  assert.strictEqual((await c.get('/api/auth/me')).body.user.u, 'root');
  await c.post('/api/auth/logout', {});
  assert.strictEqual((await c.get('/api/auth/me')).body.user, null);
});

test('cadastro, lista de usuários sem segredos e migração de hash antigo', async () => {
  const c = client();
  assert.strictEqual((await c.post('/api/auth/signup', { u: 'Ana Maria', p: '123456' })).status, 400);
  const r = await c.post('/api/auth/signup', { u: 'ana', p: '123456' });
  assert.strictEqual(r.status, 200);
  assert.strictEqual((await c.post('/api/auth/signup', { u: 'ana', p: '123456' })).status, 409);
  const v = client();
  assert.strictEqual((await v.post('/api/auth/login', { u: 'velho', p: 'senha-antiga' })).status, 200);
  const list = (await c.get('/api/db/radia_users')).body;
  const txt = JSON.stringify(list);
  assert.ok(list.some((x) => x.id === 'ana'));
  assert.ok(!/"salt"|"h"|"hash"/.test(txt), 'lista não pode ter dados de senha');
  assert.ok(!store.get('radia_users', 'velho').h, 'hash antigo removido após migração');
  assert.strictEqual((await c.get('/api/db/_secrets')).status, 404);
  assert.strictEqual((await c.get('/api/db/_sessions')).status, 404);
});

test('permissões de estação: dono, ouvinte, anônimo, equipe', async () => {
  const ana = client(), bia = client(), anon = client(), root = client();
  await ana.post('/api/auth/login', { u: 'ana', p: '123456' });
  await bia.post('/api/auth/signup', { u: 'bia', p: '123456' });
  await root.post('/api/auth/login', { u: 'root', p: 'arcano' });

  // estação de exemplo sem dono: aceita só com o banco vazio
  assert.strictEqual((await anon.put('/api/db/radia_channels/saude', chan('saude', ''))).status, 200);
  assert.strictEqual((await anon.put('/api/db/radia_channels/outra', chan('outra', ''))).status, 403);
  // anônimo não cria nem altera
  assert.strictEqual((await anon.put('/api/db/radia_channels/x1', chan('x1', 'ana'))).status, 401);
  // não dá para criar estação em nome de outro
  assert.strictEqual((await bia.put('/api/db/radia_channels/x1', chan('x1', 'ana'))).status, 403);
  assert.strictEqual((await ana.put('/api/db/radia_channels/x1', chan('x1', 'ana'))).status, 200);
  // ouvinte logado não edita, mas pode pedir integração
  assert.strictEqual((await bia.put('/api/db/radia_channels/x1', chan('x1', 'ana', { name: 'invadida' }))).status, 403);
  assert.strictEqual((await bia.put('/api/db/radia_channels/x1', chan('x1', 'ana', { req: ['bia'], name: 'invadida' }))).status, 200);
  let saved = JSON.parse(store.get('radia_channels', 'x1').json);
  assert.deepStrictEqual(saved.req, ['bia']);
  assert.strictEqual(saved.name, 'radIA x1', 'só o pedido entra, o resto é ignorado');
  // dono aceita na equipe; integrante edita mas não muda dono nem equipe
  assert.strictEqual((await ana.put('/api/db/radia_channels/x1', chan('x1', 'ana', { team: ['bia'] }))).status, 200);
  assert.strictEqual((await bia.put('/api/db/radia_channels/x1', chan('x1', 'bia', { team: ['bia', 'zeca'], name: 'nova' }))).status, 200);
  saved = JSON.parse(store.get('radia_channels', 'x1').json);
  assert.strictEqual(saved.owner, 'ana');
  assert.deepStrictEqual(saved.team, ['bia']);
  assert.strictEqual(saved.name, 'nova');
  // id do caminho precisa bater com o do conteúdo
  assert.strictEqual((await ana.put('/api/db/radia_channels/x2', chan('x1', 'ana'))).status, 400);
  // root edita qualquer uma
  assert.strictEqual((await root.put('/api/db/radia_channels/x1', chan('x1', 'ana', { name: 'root mexeu', team: ['bia'] }))).status, 200);
});

test('estações privadas só aparecem para editores ou com o link', async () => {
  const ana = client(), bia = client(), anon = client();
  await ana.post('/api/auth/login', { u: 'ana', p: '123456' });
  await bia.post('/api/auth/login', { u: 'bia', p: '123456' });
  assert.strictEqual((await ana.put('/api/db/radia_channels/priv-abc', chan('priv-abc', 'ana', { pub: false }))).status, 200);
  const ids = async (c, q) => (await c.get('/api/db/radia_channels' + (q || ''))).body.map((x) => x.id);
  assert.ok((await ids(ana)).includes('priv-abc'));
  assert.ok(!(await ids(anon)).includes('priv-abc'));
  assert.ok(!(await ids(bia)).includes('priv-abc'));
  assert.ok((await ids(anon, '?inc=priv-abc')).includes('priv-abc'));
});

test('moderação e histórico: só o root', async () => {
  const ana = client(), root = client(), anon = client();
  await ana.post('/api/auth/login', { u: 'ana', p: '123456' });
  await root.post('/api/auth/login', { u: 'root', p: 'arcano' });
  // ana não pode virar admin sozinha
  assert.strictEqual((await ana.put('/api/db/radia_users/ana', { u: 'ana', role: 'admin' })).status, 403);
  // root não consegue criar outro root nem trocar senha por PUT
  assert.strictEqual((await root.put('/api/db/radia_users/ana', { role: 'root', h: 'x', salt: 'y' })).status, 200);
  assert.strictEqual(store.get('radia_users', 'ana').role, 'user');
  assert.ok(!store.get('radia_users', 'ana').h);
  // root cria conta com senha pelo endpoint próprio
  assert.strictEqual((await ana.post('/api/auth/users', { u: 'caio', p: '123456', role: 'admin' })).status, 403);
  assert.strictEqual((await root.post('/api/auth/users', { u: 'caio', p: '123456', role: 'admin' })).status, 200);
  // log: o autor é definido pelo servidor
  await ana.put('/api/db/radia_log/123-abcd', { u: 'root', act: 'fingiu', det: 'x' });
  assert.strictEqual(store.get('radia_log', '123-abcd').u, 'ana');
  assert.deepStrictEqual((await ana.get('/api/db/radia_log')).body, []);
  assert.deepStrictEqual((await anon.get('/api/db/radia_log')).body, []);
  assert.ok((await root.get('/api/db/radia_log')).body.length > 0);
});

test('suspensão derruba a sessão e bloqueia o login', async () => {
  const caio = client(), root = client();
  await caio.post('/api/auth/login', { u: 'caio', p: '123456' });
  await root.post('/api/auth/login', { u: 'root', p: 'arcano' });
  assert.strictEqual((await root.put('/api/db/radia_users/caio', { role: 'admin', status: 'suspended' })).status, 200);
  assert.strictEqual((await caio.get('/api/auth/me')).body.user, null);
  assert.strictEqual((await caio.post('/api/auth/login', { u: 'caio', p: '123456' })).status, 403);
  // excluir apaga a conta e a senha
  assert.strictEqual((await root.del('/api/db/radia_users/caio')).status, 200);
  assert.strictEqual((await caio.post('/api/auth/login', { u: 'caio', p: '123456' })).status, 401);
});

test('presença: cada um só marca a si mesmo', async () => {
  const ana = client();
  await ana.post('/api/auth/login', { u: 'ana', p: '123456' });
  assert.strictEqual((await ana.put('/api/db/radia_presence/bia', { u: 'bia', role: 'root' })).status, 403);
  assert.strictEqual((await ana.put('/api/db/radia_presence/ana', { u: 'ana', role: 'root', ch: 'x1' })).status, 200);
  assert.strictEqual(store.get('radia_presence', 'ana').role, 'user');
});

test('troca de senha do usuário', async () => {
  const ana = client();
  await ana.post('/api/auth/login', { u: 'ana', p: '123456' });
  assert.strictEqual((await ana.post('/api/auth/password', { old: 'errada', p: 'nova-senha' })).status, 401);
  assert.strictEqual((await ana.post('/api/auth/password', { old: '123456', p: 'nova-senha' })).status, 200);
  assert.strictEqual((await ana.get('/api/auth/me')).body.user, null, 'outras sessões encerradas');
  assert.strictEqual((await client().post('/api/auth/login', { u: 'ana', p: 'nova-senha' })).status, 200);
});

test('senha do root via arquivo (set-root-password.js)', async () => {
  const { makeSecret } = require('../lib/auth');
  fs.writeFileSync(path.join(DATA, 'root-password.json'), JSON.stringify(makeSecret('outra-senha')));
  assert.strictEqual((await client().post('/api/auth/login', { u: 'root', p: 'arcano' })).status, 401);
  const r = await client().post('/api/auth/login', { u: 'root', p: 'outra-senha' });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.rootDefault, false);
});

test('limite de tentativas de login', async () => {
  const c = client();
  let last;
  for (let i = 0; i < 9; i++) last = await c.post('/api/auth/login', { u: 'ana', p: 'x' + i });
  assert.strictEqual(last.status, 429);
});

test('IA desligada sem chave responde 503', async () => {
  const c = client();
  assert.deepStrictEqual((await c.get('/api/ai')).body, { enabled: false });
  assert.strictEqual((await c.post('/api/ai', { prompt: 'oi' })).status, 503);
});
