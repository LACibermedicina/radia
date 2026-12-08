/* Ponte de IA do servidor, com failsafe: tenta cada provedor na ordem até um responder.
   Padrão: Gemini → Pollinations → Claude → OpenAI (só entram os que têm credencial).
   Usa os mesmos nomes de variáveis do APPET, então as chaves podem ser copiadas de lá
   (deploy/sync-ai-keys.sh). O navegador nunca vê nenhuma chave. */
const https = require('https'), http = require('http');

const env = () => process.env;
const first = (...v) => v.find((x) => x != null && String(x).trim() !== '');

// Provedores. quick = traduções e tarefas curtas; main = pauta e falas.
const PROVIDERS = {
  gemini: {
    ok: () => !!env().GEMINI_API_KEY,
    model: (tier) => tier === 'quick' ? first(env().RADIA_GEMINI_MODEL_QUICK, env().RADIA_GEMINI_MODEL, env().GEMINI_MODEL, 'gemini-flash-latest') : first(env().RADIA_GEMINI_MODEL, env().GEMINI_MODEL, 'gemini-flash-latest'),
    async run(prompt, model, json, ms) {
      const r = await post(`${first(env().RADIA_GEMINI_BASE_URL, 'https://generativelanguage.googleapis.com')}/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        { 'x-goog-api-key': env().GEMINI_API_KEY },
        { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: 8192, ...(json ? { responseMimeType: 'application/json' } : {}) } }, ms);
      check(r);
      return ((r.json.candidates || [])[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
    },
  },
  pollinations: {
    ok: () => !!(env().POLLINATIONS_API_KEY || env().POLLINATIONS_BASE_URL),
    model: () => first(env().RADIA_POLLINATIONS_MODEL, env().POLLINATIONS_MODEL, 'openai'),
    run: (prompt, model, json, ms) => openaiCompat(pollinationsUrl(), env().POLLINATIONS_API_KEY, model, prompt, ms),
  },
  claude: {
    ok: () => !!env().ANTHROPIC_API_KEY,
    model: (tier) => tier === 'quick' ? first(env().RADIA_AI_MODEL_QUICK, env().CLAUDE_MODEL, 'claude-haiku-5-5') : first(env().RADIA_AI_MODEL, env().CLAUDE_MODEL, 'claude-sonnet-5-5'),
    async run(prompt, model, json, ms) {
      const r = await post('https://api.anthropic.com/v1/messages', { 'x-api-key': env().ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
        { model, max_tokens: 4096, messages: [{ role: 'user', content: prompt }] }, ms);
      check(r);
      return (r.json.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
    },
  },
  openai: {
    ok: () => !!(env().OPENAI_API_KEY || env().RADIA_AI_BASE_URL),
    model: (tier) => tier === 'quick' ? first(env().RADIA_AI_MODEL_QUICK, env().OPENAI_MODEL, 'gpt-4o-mini') : first(env().RADIA_AI_MODEL, env().OPENAI_MODEL, 'gpt-4o-mini'),
    run: (prompt, model, json, ms) => openaiCompat(first(env().RADIA_AI_BASE_URL, env().OPENAI_BASE_URL, 'https://api.openai.com/v1'), first(env().RADIA_AI_KEY, env().OPENAI_API_KEY), model, prompt, ms),
  },
};

// Pollinations: aceita o endereço novo (gen.pollinations.ai) e o antigo (text.pollinations.ai/openai).
function pollinationsUrl() {
  const b = first(env().POLLINATIONS_BASE_URL, 'https://gen.pollinations.ai').replace(/\/$/, '');
  if (/\/chat\/completions$/.test(b) || /\/openai$/.test(b)) return b;
  return /\/v1$/.test(b) ? b + '/chat/completions' : b + '/v1/chat/completions';
}
async function openaiCompat(base, key, model, prompt, ms) {
  const url = /\/chat\/completions$/.test(base) || /\/openai$/.test(base) ? base : base.replace(/\/$/, '') + '/chat/completions';
  const r = await post(url, key ? { authorization: 'Bearer ' + key } : {}, { model, messages: [{ role: 'user', content: prompt }] }, ms);
  check(r);
  return ((r.json.choices || [])[0] || {}).message?.content || '';
}

function check(r) {
  if (r.status === 429) throw Object.assign(new Error('limite de uso (429)'), { rate: true });
  if (r.status !== 200 || !r.json) throw new Error('HTTP ' + r.status + ' ' + String(r.raw || '').slice(0, 160).replace(/\s+/g, ' '));
}

function post(url, headers, body, timeoutMs) {
  return new Promise((resolve, reject) => {
    const u = new URL(url), lib = u.protocol === 'http:' ? http : https, data = JSON.stringify(body);
    const r = lib.request(u, { method: 'POST', headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(data), ...headers }, timeout: timeoutMs }, (res) => {
      let b = '';
      res.on('data', (d) => (b += d));
      res.on('end', () => { let j = null; try { j = JSON.parse(b); } catch (e) { /* resposta não-JSON */ } resolve({ status: res.statusCode, json: j, raw: b }); });
    });
    r.on('timeout', () => r.destroy(new Error('tempo esgotado')));
    r.on('error', reject);
    r.end(data);
  });
}

const order = () => first(env().RADIA_AI_ORDER, 'gemini,pollinations,claude,openai').split(',').map((s) => s.trim()).filter((n) => PROVIDERS[n]);
const active = () => env().RADIA_AI === '0' ? [] : order().filter((n) => PROVIDERS[n].ok());

function createAI() {
  const perUser = new Map(), pause = {}; // pause[provedor] = até quando fica de fora (após 429)
  let day = '', used = 0;
  const PER_MIN = +env().RADIA_AI_PER_MINUTE || 20, PER_DAY = +env().RADIA_AI_DAILY_LIMIT || 3000;
  const TIMEOUT = +env().RADIA_AI_TIMEOUT_MS || 25000;

  function allow(who) {
    const d = new Date().toISOString().slice(0, 10);
    if (d !== day) { day = d; used = 0; }
    if (used >= PER_DAY) return false;
    const now = Date.now(), l = (perUser.get(who) || []).filter((t) => now - t < 60e3);
    if (l.length >= PER_MIN) { perUser.set(who, l); return false; }
    l.push(now); perUser.set(who, l); used++;
    return true;
  }

  // Tenta cada provedor até um devolver texto. Um provedor no limite de uso fica 1 min de fora.
  async function complete(prompt, tier, json) {
    const list = active(), errors = [];
    if (!list.length) throw Object.assign(new Error('IA não configurada'), { status: 503 });
    for (const name of list) {
      if (pause[name] > Date.now()) { errors.push(name + ': em pausa após limite de uso'); continue; }
      const p = PROVIDERS[name];
      try {
        const text = await p.run(prompt, p.model(tier), json, TIMEOUT);
        if (!String(text).trim()) throw new Error('resposta vazia');
        return { provider: name, text };
      } catch (e) {
        if (e.rate) pause[name] = Date.now() + 60e3;
        errors.push(name + ': ' + e.message);
      }
    }
    const rate = errors.every((x) => /limite|pausa/.test(x));
    throw Object.assign(new Error(rate ? 'rate_limited' : 'nenhum provedor de IA respondeu'), { status: rate ? 429 : 502, detail: errors.join(' | ') });
  }

  async function handle(who, body) {
    if (!active().length) return { code: 503, body: { error: 'IA não configurada no servidor' } };
    const prompt = String(body.prompt || '');
    if (!prompt || prompt.length > 40000) return { code: 400, body: { error: 'prompt vazio ou longo demais' } };
    if (!allow(who)) return { code: 429, body: { error: 'rate_limited' } };
    try {
      const r = await complete(prompt, body.tier === 'quick' ? 'quick' : 'main', !!body.json);
      return { code: 200, body: { text: r.text, provider: r.provider } };
    } catch (e) {
      if (e.detail) console.error('IA:', e.message, '→', e.detail);
      return { code: e.status || 502, body: { error: e.message } };
    }
  }

  const status = () => { const l = active(); return l.length ? { enabled: true, providers: l } : { enabled: false }; };
  return { handle, status };
}

module.exports = { createAI, pollinationsUrl };
