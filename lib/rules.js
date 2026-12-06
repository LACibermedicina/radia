/* Regras de leitura e escrita por coleção da API /api/db. Quem decide é o servidor, não o navegador. */
const { safe } = require('./auth');

const isStaff = (u) => !!u && (u.role === 'root' || u.role === 'admin');
const active = (u) => !!u && u.status !== 'suspended';
const parseCh = (doc) => { try { return JSON.parse(doc.json); } catch (e) { return null; } };
const editor = (u, ch) => active(u) && (isStaff(u) || (!(u.limits && u.limits.noEdit) && (ch.owner === u.u || (ch.team || []).includes(u.u))));
const err = (code, error) => ({ code, body: { error } });
const ok = (body) => ({ code: 200, body: body || { ok: true } });

function createRules(store, auth, log) {
  const collections = {
    radia_channels: {
      // Estações privadas só aparecem para quem pode editar ou para quem pediu o id (veio pelo link).
      list(user, q) {
        const inc = new Set(String(q.get('inc') || '').split(',').filter(Boolean));
        return Object.entries(store.col('radia_channels')).filter(([id, d]) => {
          const c = parseCh(d);
          return c && (c.pub !== false || inc.has(id) || (user && editor(user, c)));
        });
      },
      put(user, id, body) {
        if (typeof body.json !== 'string') return err(400, 'formato');
        const c = parseCh(body);
        if (!c || c.id !== id || !Array.isArray(c.cast)) return err(400, 'estação inválida');
        const prev = store.get('radia_channels', id), old = prev && parseCh(prev);
        if (!old) {
          // Estação nova. A estação de exemplo (sem dono) só entra quando o banco ainda está vazio.
          if (!c.owner) {
            if (!isStaff(user) && Object.keys(store.col('radia_channels')).length) return err(403, 'sem permissão');
          } else {
            if (!active(user)) return err(401, 'entre para criar estações');
            if (c.owner !== user.u && !isStaff(user)) return err(403, 'dono inválido');
            const max = user.limits && user.limits.maxCh;
            if (max != null && !isStaff(user)) {
              const mine = Object.values(store.col('radia_channels')).filter((d) => { const x = parseCh(d); return x && x.owner === user.u; }).length;
              if (mine >= max) return err(403, 'limite de estações atingido');
            }
          }
          c.req = []; // ninguém entra na fila de integração por conta própria ao criar
          store.set('radia_channels', id, { json: JSON.stringify(c), owner: c.owner || '', ts: Date.now() });
          return ok();
        }
        if (user && editor(user, old)) {
          if (!isStaff(user)) { c.owner = old.owner; } // só root/admin transferem a estação
          if (old.owner !== user.u && !isStaff(user)) c.team = old.team || []; // integrantes não mexem na equipe
          store.set('radia_channels', id, { json: JSON.stringify(c), owner: c.owner || '', ts: Date.now() });
          return ok();
        }
        // Ouvinte logado: só pode entrar (ou sair) da fila de pedidos de integração.
        if (!active(user)) return err(401, 'entre para alterar');
        const want = (c.req || []).includes(user.u), had = (old.req || []).includes(user.u);
        if (want === had) return err(403, 'sem permissão para editar esta estação');
        old.req = (old.req || []).filter((x) => x !== user.u).concat(want ? [user.u] : []);
        store.set('radia_channels', id, { json: JSON.stringify(old), owner: old.owner || '', ts: Date.now() });
        log(user.u, 'pediu integração', old.name || id);
        return ok();
      },
      del(user, id) {
        const d = store.get('radia_channels', id), c = d && parseCh(d);
        if (!c) return ok();
        if (!active(user) || !(isStaff(user) || c.owner === user.u)) return err(403, 'sem permissão');
        store.del('radia_channels', id);
        return ok();
      },
    },

    // Lista pública de usuários: sem nenhum dado de senha.
    radia_users: {
      list() {
        return Object.keys(store.col('radia_users')).map((u) => [u, auth.publicUser(u)]).filter(([, v]) => v)
          .map(([u, v]) => [u, { ...v, limits: JSON.stringify(v.limits), orders: JSON.stringify(v.orders) }]);
      },
      // Moderação (papel, suspensão, limites, conduta): só o root.
      put(user, id, body) {
        if (!user || user.role !== 'root') return err(403, 'só o root modera usuários');
        const d = store.get('radia_users', id);
        if (!d) return err(404, 'usuário não existe');
        const n = {
          ...d,
          role: body.role === 'admin' ? 'admin' : 'user',
          status: body.status === 'suspended' ? 'suspended' : 'active',
          limits: JSON.stringify(safe(body.limits, {})),
          conduct: String(body.conduct || '').slice(0, 4000),
          orders: JSON.stringify(safe(body.orders, []).slice(0, 12).map(String)),
        };
        store.set('radia_users', id, n);
        return ok();
      },
      del(user, id) {
        if (!user || user.role !== 'root') return err(403, 'só o root exclui usuários');
        store.del('radia_users', id);
        auth.removeUser(id);
        return ok();
      },
    },

    // Histórico de ações: qualquer um registra (o autor é definido pelo servidor), só o root lê.
    radia_log: {
      list(user) { return user && user.role === 'root' ? Object.entries(store.col('radia_log')) : []; },
      put(user, id, body) {
        if (!/^[0-9a-z-]{5,40}$/.test(id)) return err(400, 'id');
        store.set('radia_log', id, { id, ts: Date.now(), u: user ? user.u : 'anon', act: String(body.act || '').slice(0, 60), det: String(body.det || '').slice(0, 200) });
        prune('radia_log', 2000);
        return ok();
      },
      del(user, id) {
        if (!user || user.role !== 'root') return err(403, 'sem permissão');
        store.del('radia_log', id);
        return ok();
      },
    },

    // Presença: cada um só marca a si mesmo; o papel vem da conta, não do navegador.
    radia_presence: {
      list() { return Object.entries(store.col('radia_presence')); },
      put(user, id, body) {
        if (!user || user.u !== id) return err(403, 'presença só do próprio usuário');
        store.set('radia_presence', id, { u: user.u, role: user.role, ch: String(body.ch || '').slice(0, 80), ts: Date.now() });
        return ok();
      },
      del(user, id) {
        if (!user || (user.u !== id && user.role !== 'root')) return err(403, 'sem permissão');
        store.del('radia_presence', id);
        return ok();
      },
    },
  };

  function prune(col, max) {
    const c = store.col(col), ks = Object.keys(c);
    if (ks.length <= max) return;
    ks.sort((a, b) => (c[a].ts || 0) - (c[b].ts || 0)).slice(0, ks.length - max).forEach((k) => delete c[k]);
  }

  return collections;
}

module.exports = { createRules };
