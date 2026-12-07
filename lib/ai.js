/* Ponte de IA do servidor: o navegador nunca vê a chave. Suporta a API da Anthropic e APIs compatíveis com OpenAI (ex.: Ollama local). */
const https = require('https'), http = require('http');

function config() {
  const e = process.env;
  if (e.RADIA_AI === '0') return null;
  if (e.RADIA_AI_BASE_URL) {
    return { kind: 'openai', base: e.RADIA_AI_BASE_URL.replace(/\/$/, ''), key: e.RADIA_AI_KEY || '', quick: e.RADIA_AI_MODEL_QUICK || e.RADIA_AI_MODEL || 'llama3.1', main: e.RADIA_AI_MODEL || 'llama3.1' };
  }
  if (e.ANTHROPIC_API_KEY) {
    return { kind: 'anthropic', base: 'https://api.anthropic.com', key: e.ANTHROPIC_API_KEY, quick: e.RADIA_AI_MODEL_QUICK || 'claude-haiku-5-5', main: e.RADIA_AI_MODEL || 'claude-sonnet-5-5' };
  }
  return null;
}

function post(url, headers, body, timeoutMs) {
  return new Promise((resolve, reject) => {
    const u = new URL(url), lib = u.protocol === 'http:' ? http : https, data = JSON.stringify(body);
    const r = lib.request(u, { method: 'POST', headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(data), ...headers }, timeout: timeoutMs }, (res) => {
      let b = '';
      res.on('data', (d) => (b += d));
      res.on('end', () => { let j = null; try { j = JSON.parse(b); } catch (e) { /* resposta não-JSON */ } resolve({ status: res.statusCode, json: j, raw: b }); });
    });
    r.on('timeout', () => r.destroy(new Error('timeout')));
    r.on('error', reject);
    r.end(data);
  });
}

function createAI() {
  const perIp = new Map(); // ip -> [timestamps]
  let day = '', used = 0;
  const PER_MIN = +process.env.RADIA_AI_PER_MINUTE || 20, PER_DAY = +process.env.RADIA_AI_DAILY_LIMIT || 3000;

  function allow(ip) {
    const d = new Date().toISOString().slice(0, 10);
    if (d !== day) { day = d; used = 0; }
    if (used >= PER_DAY) return false;
    const now = Date.now(), l = (perIp.get(ip) || []).filter((t) => now - t < 60e3);
    if (l.length >= PER_MIN) { perIp.set(ip, l); return false; }
    l.push(now); perIp.set(ip, l); used++;
    return true;
  }

  async function complete(prompt, tier) {
    const c = config();
    if (!c) throw Object.assign(new Error('IA não configurada'), { status: 503 });
    const model = tier === 'quick' ? c.quick : c.main;
    if (c.kind === 'anthropic') {
      const r = await post(c.base + '/v1/messages', { 'x-api-key': c.key, 'anthropic-version': '2023-06-01' }, { model, max_tokens: 4096, messages: [{ role: 'user', content: prompt }] }, 45e3);
      if (r.status === 429) throw Object.assign(new Error('rate_limited'), { status: 429 });
      if (r.status !== 200 || !r.json) throw Object.assign(new Error('falha na IA (' + r.status + ')'), { status: 502, detail: r.raw.slice(0, 300) });
      return (r.json.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
    }
    const r = await post(c.base + '/chat/completions', c.key ? { authorization: 'Bearer ' + c.key } : {}, { model, messages: [{ role: 'user', content: prompt }] }, 60e3);
    if (r.status === 429) throw Object.assign(new Error('rate_limited'), { status: 429 });
    if (r.status !== 200 || !r.json) throw Object.assign(new Error('falha na IA (' + r.status + ')'), { status: 502, detail: r.raw.slice(0, 300) });
    return ((r.json.choices || [])[0] || {}).message?.content || '';
  }

  async function handle(ip, body) {
    if (!config()) return { code: 503, body: { error: 'IA não configurada no servidor' } };
    const prompt = String(body.prompt || '');
    if (!prompt || prompt.length > 24000) return { code: 400, body: { error: 'prompt vazio ou longo demais' } };
    if (!allow(ip)) return { code: 429, body: { error: 'rate_limited' } };
    try {
      return { code: 200, body: { text: await complete(prompt, body.tier === 'quick' ? 'quick' : 'main') } };
    } catch (e) {
      if (e.detail) console.error('IA:', e.message, e.detail);
      return { code: e.status || 502, body: { error: e.message } };
    }
  }

  const status = () => { const c = config(); return c ? { enabled: true, provider: c.kind } : { enabled: false }; };
  return { handle, status };
}

module.exports = { createAI };
