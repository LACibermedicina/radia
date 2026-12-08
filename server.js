#!/usr/bin/env node
/* Servidor do radIA.M3D: arquivos estáticos, banco JSON com permissões no servidor, login e ponte de IA. Sem dependências. */
const http = require('http'), fs = require('fs'), path = require('path'), https = require('https');
const { openStore } = require('./lib/store');
const { createAuth } = require('./lib/auth');
const { createRules } = require('./lib/rules');
const { createAI } = require('./lib/ai');

const PORT = +process.env.PORT || 8080, HOST = process.env.HOST || '0.0.0.0', ROOT = __dirname;
const DATA = path.resolve(process.env.RADIA_DATA || path.join(ROOT, 'data'));
const store = openStore(path.join(DATA, 'db.json'));

// Registro de eventos feito pelo próprio servidor (logins, falhas, pedidos de integração).
const logEvent = (u, act, det) => {
  const id = Date.now() + '-s' + Math.random().toString(36).slice(2, 6);
  store.set('radia_log', id, { id, ts: Date.now(), u, act, det: String(det || '').slice(0, 200) });
};
const auth = createAuth(store, { rootFile: path.join(DATA, 'root-password.json'), log: logEvent });
const rules = createRules(store, auth, logEvent);
const ai = createAI();

// Só estes arquivos e pastas são servidos. Todo o resto (data/, lib/, .git, scripts) fica de fora.
const PUBLIC_FILES = new Set(['index.html', 'db-shim.js', 'sw.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png']);
const PUBLIC_DIRS = ['css/', 'js/', 'vendor/'];
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const SEC = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'SAMEORIGIN', 'Permissions-Policy': 'microphone=(self), camera=()' };

// three.js para uso offline, baixado uma vez.
const V = path.join(ROOT, 'vendor', 'three.min.js');
if (!fs.existsSync(V) && process.env.RADIA_NO_VENDOR !== '1') {
  fs.mkdirSync(path.dirname(V), { recursive: true });
  https.get('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', (r) => {
    if (r.statusCode !== 200) return r.resume();
    const tmp = V + '.tmp', f = fs.createWriteStream(tmp);
    r.pipe(f);
    f.on('finish', () => { fs.renameSync(tmp, V); console.log('three.js salvo em vendor/ (funciona offline)'); });
  }).on('error', () => console.log('Sem internet: o navegador carregará o three.js do CDN.'));
}

function send(res, code, body, extra) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...SEC, ...(extra || {}) });
  res.end(JSON.stringify(body));
}
const reply = (res, r) => send(res, r.code, r.body, r.cookie ? { 'Set-Cookie': r.cookie } : null);

function readJSON(req, limit) {
  return new Promise((resolve) => {
    let b = '', over = false;
    req.on('data', (d) => { if (over) return; b += d; if (b.length > limit) { over = true; resolve({ __tooBig: true }); } });
    req.on('end', () => { if (over) return; try { resolve(JSON.parse(b || '{}')); } catch (e) { resolve(null); } });
  });
}

// Escritas exigem o cabeçalho X-Radia: formulários de outros sites não conseguem enviá-lo (proteção contra CSRF).
const csrfOk = (req) => req.headers['x-radia'] === '1';

async function api(req, res, p, url) {
  const user = auth.current(req), m = req.method;
  if (p === '/api/ping') return send(res, 200, { ok: true, auth: true, ai: ai.status().enabled });

  if (p.startsWith('/api/auth/')) {
    const act = p.slice(10);
    if (act === 'me' && m === 'GET') return send(res, 200, { user: user && { ...user, tok: undefined }, rootDefault: !!user && user.u === 'root' && auth.rootIsDefault() });
    if (m !== 'POST') return send(res, 405, { error: 'método' });
    if (!csrfOk(req)) return send(res, 403, { error: 'cabeçalho X-Radia ausente' });
    const body = await readJSON(req, 1e4);
    if (!body || body.__tooBig) return send(res, 400, { error: 'json' });
    if (act === 'login') return reply(res, await auth.login(req, body));
    if (act === 'signup') return reply(res, await auth.signup(req, body));
    if (act === 'logout') {
      if (user) { logEvent(user.u, 'logout', ''); store.del('radia_presence', user.u); }
      return reply(res, auth.logout(req));
    }
    if (act === 'password') { if (!user) return send(res, 401, { error: 'entre primeiro' }); return reply(res, auth.changePassword(user, body)); }
    if (act === 'users') { // root cria contas (com senha) pelo painel
      if (!user || user.role !== 'root') return send(res, 403, { error: 'só o root cria contas' });
      const r = auth.createUser(body.u, body.p, body.role);
      if (r.code === 200) logEvent('root', 'moderação', 'criou usuário ' + r.body.user.u + ' (' + r.body.user.role + ')');
      return reply(res, r);
    }
    return send(res, 404, { error: 'não encontrado' });
  }

  if (p === '/api/ai') {
    if (m === 'GET') return send(res, 200, ai.status());
    if (m !== 'POST') return send(res, 405, { error: 'método' });
    if (!csrfOk(req)) return send(res, 403, { error: 'cabeçalho X-Radia ausente' });
    if (process.env.RADIA_AI_LOGIN === '1' && !user) return send(res, 401, { error: 'entre para usar a IA' });
    const body = await readJSON(req, 8e4);
    if (!body || body.__tooBig) return send(res, 400, { error: 'json' });
    return reply(res, await ai.handle((user && 'u:' + user.u) || req.socket.remoteAddress || '?', body));
  }

  const mm = p.match(/^\/api\/db\/([^/]+)(?:\/(.+))?$/);
  if (mm) {
    const col = rules[mm[1]], id = mm[2];
    if (!col) return send(res, 404, { error: 'coleção desconhecida' });
    if (m === 'GET' && !id) return send(res, 200, col.list(user, url.searchParams).map(([k, v]) => ({ id: k, data: v })));
    if (!id) return send(res, 405, { error: 'método' });
    if (!csrfOk(req)) return send(res, 403, { error: 'cabeçalho X-Radia ausente' });
    if (m === 'PUT') {
      const body = await readJSON(req, 2e6);
      if (!body || body.__tooBig || typeof body !== 'object') return send(res, 400, { error: 'json' });
      return reply(res, col.put(user, id, body));
    }
    if (m === 'DELETE') return reply(res, col.del(user, id));
    return send(res, 405, { error: 'método' });
  }
  return send(res, 404, { error: 'não encontrado' });
}

function serveStatic(req, res, p) {
  const rel = p === '/' ? 'index.html' : p.replace(/^\/+/, '');
  const okPath = !rel.split('/').some((s) => s.startsWith('.') || s === '') && (PUBLIC_FILES.has(rel) || PUBLIC_DIRS.some((d) => rel.startsWith(d)));
  const f = path.join(ROOT, rel);
  if (!okPath || !f.startsWith(ROOT + path.sep)) return send(res, 404, { error: 'não encontrado' });
  fs.readFile(f, (e, d) => {
    if (e) return send(res, 404, { error: 'não encontrado' });
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache', ...SEC });
    res.end(d);
  });
}

const server = http.createServer(async (req, res) => {
  let url, p;
  try { url = new URL(req.url, 'http://x'); p = decodeURIComponent(url.pathname); } catch (e) { return send(res, 400, { error: 'url' }); }
  try {
    if (p.startsWith('/api/')) return await api(req, res, p, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'método' });
    serveStatic(req, res, p);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) send(res, 500, { error: 'erro interno' });
  }
});

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log(`radIA.M3D rodando em http://localhost:${PORT}  (banco: ${path.join(DATA, 'db.json')})`);
    if (auth.rootIsDefault() && !process.env.RADIA_ROOT_PASSWORD) console.log('ATENÇÃO: o root ainda usa a senha padrão. Troque com: node set-root-password.js NOVA_SENHA');
    const s = ai.status();
    console.log(s.enabled ? `IA ligada, nesta ordem de tentativa: ${s.providers.join(' → ')}.` : 'IA desligada: defina GEMINI_API_KEY e/ou POLLINATIONS_API_KEY (ou copie do APPET com deploy/sync-ai-keys.sh).');
  });
  const bye = () => { store.flushSync(); process.exit(0); };
  process.on('SIGINT', bye); process.on('SIGTERM', bye);
}

module.exports = { server, store };
