/* Camada de servidor para o radIA.M3D: fala com server.js (/api/db, /api/auth, /api/ai).
   Imita a interface window.claude.use(...) da plataforma original. Sem servidor, o app usa só o armazenamento local. */
(function () {
  if (location.protocol === 'file:') return; // arquivo aberto direto: não há servidor para chamar
  const j =(u, o) => fetch(u, { credentials: 'same-origin', ...o, headers: { 'Content-Type': 'application/json', 'X-Radia': '1', ...((o && o.headers) || {}) } })
    .then(async (r) => {
      const b = await r.json().catch(() => ({}));
      if (!r.ok) throw Object.assign(new Error((b && b.error) || String(r.status)), { status: r.status, code: b && b.error === 'rate_limited' ? 'rate_limited' : undefined });
      return b;
    });
  const split = (p) => { const i = p.indexOf('/'); return [p.slice(0, i), p.slice(i + 1)]; };
  const mk = (x) => ({ id: x.id, data: () => x.data });
  const snap = (l, ch) => ({ docs: l.map(mk), docChanges: () => ch, size: l.length, empty: !l.length });
  // Estação privada aberta por link (#live-id): pede ao servidor para incluí-la na lista.
  const linkId = () => { const m = location.hash.match(/^#live-(.+)$/); return m ? decodeURIComponent(m[1]) : ''; };

  async function list(col, ord, lim) {
    const inc = col === 'radia_channels' && linkId() ? '?inc=' + encodeURIComponent(linkId()) : '';
    let l = await j('/api/db/' + encodeURIComponent(col) + inc);
    if (ord) l.sort((a, b) => { const x = a.data[ord.f], y = b.data[ord.f]; return (x > y ? 1 : x < y ? -1 : 0) * (ord.d === 'desc' ? -1 : 1); });
    return lim ? l.slice(0, lim) : l;
  }
  function Query(col, ord, lim) {
    return {
      orderBy(f, d) { return Query(col, { f, d: d || 'asc' }, lim); },
      limit(n) { return Query(col, ord, n); },
      async get() { return snap(await list(col, ord, lim), []); },
      onSnapshot(cb, err) {
        let prev = null, stop = false;
        const tick = async () => {
          if (stop) return;
          try {
            const l = await list(col, ord, lim), pm = new Map((prev || []).map((x) => [x.id, JSON.stringify(x.data)])), cm = new Map(l.map((x) => [x.id, JSON.stringify(x.data)])), ch = [];
            l.forEach((x) => { if (!pm.has(x.id)) ch.push({ type: 'added', doc: mk(x) }); else if (pm.get(x.id) !== cm.get(x.id)) ch.push({ type: 'modified', doc: mk(x) }); });
            (prev || []).forEach((x) => { if (!cm.has(x.id)) ch.push({ type: 'removed', doc: mk(x) }); });
            const first = prev === null;
            prev = l;
            if (first || ch.length) cb(snap(l, ch));
          } catch (e) { err && err(e); }
          setTimeout(tick, 2500);
        };
        tick();
        return () => { stop = true; };
      },
    };
  }
  const post = (u, b) => j(u, { method: 'POST', body: JSON.stringify(b || {}) });
  const DB = {
    doc(p) {
      const [c, i] = split(p), u = '/api/db/' + encodeURIComponent(c) + '/' + encodeURIComponent(i);
      return {
        set: (d) => j(u, { method: 'PUT', body: JSON.stringify(d) }),
        delete: () => j(u, { method: 'DELETE' }),
        async get() { const x = (await list(c)).find((v) => v.id === i); return { exists: !!x, data: () => x && x.data }; },
      };
    },
    collection: (c) => Query(c),
    // Login no servidor (cookie HttpOnly). O app usa isto quando existe; senão, cai no login local antigo.
    auth: {
      me: () => j('/api/auth/me'),
      login: (u, p) => post('/api/auth/login', { u, p }),
      signup: (u, p) => post('/api/auth/signup', { u, p }),
      logout: () => post('/api/auth/logout'),
      createUser: (u, p, role) => post('/api/auth/users', { u, p, role }),
      password: (old, p) => post('/api/auth/password', { old, p }),
    },
  };

  // IA pelo servidor, com a mesma forma do recurso "sample" da plataforma original.
  const parseJSON = (t) => {
    const s = String(t).replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '');
    try { return JSON.parse(s); } catch (e) { /* tenta achar o primeiro bloco JSON */ }
    const m = s.match(/[[{][\s\S]*[\]}]/);
    if (m) return JSON.parse(m[0]);
    throw new Error('resposta da IA sem JSON');
  };
  const tier = (o) => (o && o.modelTier === 'quick' ? 'quick' : 'main');
  const SAMPLE = {
    text: async (prompt, o) => (await post('/api/ai', { prompt, tier: tier(o) })).text,
    json: async (prompt, o) => parseJSON((await post('/api/ai', { prompt, tier: tier(o), json: true })).text),
  };

  let ping = null;
  const getPing = () => (ping = ping || j('/api/ping'));
  window.claude = {
    use: async (n) => {
      const p = await getPing();
      if (n === 'db') return DB;
      if (n === 'sample') { if (!p.ai) throw new Error('IA não configurada no servidor'); return SAMPLE; }
      throw new Error('recurso indisponível: ' + n);
    },
  };
})();
