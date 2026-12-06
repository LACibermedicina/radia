/* Autenticação no servidor: senhas com scrypt, sessões por cookie HttpOnly, limite de tentativas. */
const crypto = require('crypto'), fs = require('fs');

const SESSION_DAYS = 30, COOKIE = 'radia_sid';
const USER_RE = /^[a-z0-9_]{3,20}$/;

const scrypt = (pw, salt) => crypto.scryptSync(String(pw), salt, 64).toString('hex');
const makeSecret = (pw) => { const salt = crypto.randomBytes(16).toString('hex'); return { salt, hash: scrypt(pw, salt) }; };
const checkSecret = (s, pw) => {
  if (!s || !s.salt || !s.hash) return false;
  const a = Buffer.from(scrypt(pw, s.salt), 'hex'), b = Buffer.from(s.hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};
// Formato antigo do app (hash calculado no navegador): sha256(salt + senha).
const legacyOk = (salt, h, pw) => !!salt && !!h && crypto.createHash('sha256').update(salt + pw).digest('hex') === h;

function createAuth(store, opts) {
  const rootFile = opts.rootFile, log = opts.log || (() => {});
  const sessions = store.col('_sessions'), secrets = store.col('_secrets');
  const fails = new Map(); // ip -> {n, until}

  // Senha do root: variável de ambiente > data/root-password.json > padrão "arcano".
  function rootSecret() {
    if (process.env.RADIA_ROOT_PASSWORD) return { env: process.env.RADIA_ROOT_PASSWORD };
    try { return JSON.parse(fs.readFileSync(rootFile, 'utf8')); } catch (e) { return { env: 'arcano', isDefault: true }; }
  }
  const rootIsDefault = () => !!rootSecret().isDefault;

  function publicUser(u) {
    if (u === 'root') return { u: 'root', role: 'root', status: 'active', limits: {}, conduct: '', orders: [] };
    const d = store.get('radia_users', u);
    if (!d) return null;
    return { u: d.u, role: d.role === 'admin' ? 'admin' : 'user', status: d.status || 'active', limits: safe(d.limits, {}), conduct: d.conduct || '', orders: safe(d.orders, []) };
  }

  function verify(u, pw) {
    if (u === 'root') {
      const s = rootSecret();
      if (s.env !== undefined) {
        const a = Buffer.from(crypto.createHash('sha256').update(String(pw)).digest()), b = Buffer.from(crypto.createHash('sha256').update(String(s.env)).digest());
        return crypto.timingSafeEqual(a, b);
      }
      return checkSecret(s, pw);
    }
    const d = store.get('radia_users', u);
    if (!d) return false;
    if (secrets[u]) return checkSecret(secrets[u], pw);
    // Migração: conta criada pela versão antiga. Confere o hash antigo e troca por scrypt.
    if (legacyOk(d.salt, d.h, pw)) {
      secrets[u] = makeSecret(pw);
      const { salt, h, ...rest } = d;
      store.set('radia_users', u, rest);
      return true;
    }
    return false;
  }

  function newSession(u) {
    const tok = crypto.randomBytes(32).toString('hex');
    sessions[tok] = { u, exp: Date.now() + SESSION_DAYS * 864e5 };
    store.flush();
    return tok;
  }
  function endSessionsOf(u) {
    for (const [k, v] of Object.entries(sessions)) if (v.u === u) delete sessions[k];
    store.flush();
  }

  function cookies(req) {
    const o = {};
    (req.headers.cookie || '').split(';').forEach((p) => { const i = p.indexOf('='); if (i > 0) o[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); });
    return o;
  }
  // Devolve o usuário da sessão (perfil público) ou null. Contas suspensas ou apagadas perdem a sessão.
  function current(req) {
    const tok = cookies(req)[COOKIE], s = tok && sessions[tok];
    if (!s) return null;
    if (s.exp < Date.now()) { delete sessions[tok]; store.flush(); return null; }
    const p = publicUser(s.u);
    if (!p || p.status === 'suspended') { delete sessions[tok]; store.flush(); return null; }
    return { ...p, tok };
  }

  function cookieHeader(req, tok, maxAge) {
    const secure = process.env.RADIA_SECURE_COOKIE === '1' || req.headers['x-forwarded-proto'] === 'https';
    return `${COOKIE}=${tok}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
  }

  function ipOf(req) { return (process.env.RADIA_TRUST_PROXY === '1' && (req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress || '?'; }
  function blocked(ip) { const f = fails.get(ip); return f && f.until > Date.now(); }
  function fail(ip) {
    const f = fails.get(ip) || { n: 0, until: 0 };
    f.n++;
    if (f.n >= 8) { f.until = Date.now() + 10 * 60e3; f.n = 0; }
    fails.set(ip, f);
  }

  async function login(req, body) {
    const ip = ipOf(req);
    if (blocked(ip)) return { code: 429, body: { error: 'Muitas tentativas. Aguarde alguns minutos.' } };
    const u = String(body.u || '').trim().toLowerCase(), p = String(body.p || '');
    if (!verify(u, p)) { fail(ip); log(u || 'anon', 'login falhou', 'tentativa de ' + ip); return { code: 401, body: { error: 'Usuário ou senha inválidos' } }; }
    const pu = publicUser(u);
    if (pu.status === 'suspended') { log(u, 'login bloqueado', 'conta suspensa'); return { code: 403, body: { error: 'Conta suspensa pelo root' } }; }
    fails.delete(ip);
    const tok = newSession(u);
    return { code: 200, body: { user: pu, rootDefault: u === 'root' && rootIsDefault() }, cookie: cookieHeader(req, tok, SESSION_DAYS * 86400) };
  }

  function createUser(u, p, role) {
    u = String(u || '').trim().toLowerCase(); p = String(p || '');
    if (!USER_RE.test(u) || p.length < 6) return { code: 400, body: { error: 'Usuário: 3-20 letras minúsculas, números ou _; senha com 6+ caracteres' } };
    if (u === 'root' || store.get('radia_users', u)) return { code: 409, body: { error: 'Usuário já existe' } };
    secrets[u] = makeSecret(p);
    store.set('radia_users', u, { u, role: role === 'admin' ? 'admin' : 'user', status: 'active', limits: '{}', conduct: '', orders: '[]' });
    return { code: 200, body: { user: publicUser(u) } };
  }

  async function signup(req, body) {
    if (process.env.RADIA_OPEN_SIGNUP === '0') return { code: 403, body: { error: 'Cadastro fechado. Peça uma conta ao root.' } };
    const r = createUser(body.u, body.p, 'user');
    if (r.code !== 200) return r;
    log(r.body.user.u, 'cadastro', 'conta criada');
    const tok = newSession(r.body.user.u);
    return { ...r, cookie: cookieHeader(req, tok, SESSION_DAYS * 86400) };
  }

  function logout(req) {
    const tok = cookies(req)[COOKIE];
    if (tok && sessions[tok]) { delete sessions[tok]; store.flush(); }
    return { code: 200, body: { ok: true }, cookie: cookieHeader(req, '', 0) };
  }

  function changePassword(user, body) {
    if (user.u === 'root') return { code: 400, body: { error: 'Use: node set-root-password.js NOVA_SENHA' } };
    if (!verify(user.u, String(body.old || ''))) return { code: 401, body: { error: 'Senha atual incorreta' } };
    if (String(body.p || '').length < 6) return { code: 400, body: { error: 'Senha com 6+ caracteres' } };
    secrets[user.u] = makeSecret(body.p);
    endSessionsOf(user.u);
    store.flush();
    return { code: 200, body: { ok: true } };
  }

  function removeUser(u) { delete secrets[u]; endSessionsOf(u); }

  // Limpa sessões vencidas de vez em quando.
  setInterval(() => { const n = Date.now(); for (const [k, v] of Object.entries(sessions)) if (v.exp < n) delete sessions[k]; }, 3600e3).unref();

  return { current, login, signup, logout, createUser, changePassword, removeUser, publicUser, rootIsDefault, makeSecret };
}

function safe(s, d) { try { return typeof s === 'string' ? JSON.parse(s) : s == null ? d : s; } catch (e) { return d; } }

module.exports = { createAuth, makeSecret, safe, USER_RE };
