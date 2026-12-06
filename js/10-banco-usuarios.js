/* banco de dados (db), root e gestão de usuários */
var DB = null, dbq = {}, dbt = 0, dbFirst = 0, dbWarned = 0;
// SRV(): o banco é o server.js com login no servidor (não a plataforma original nem o modo arquivo).
const SRV = () => !!(DB && DB.auth);
// Usuário vindo do servidor: nunca traz dados de senha.
const srvUser = (v) => ({ u: v.u, role: v.role, status: v.status || "active", limits: safeJ(v.limits, {}), conduct: v.conduct || "", orders: safeJ(v.orders, []) });
// Com servidor, só envia o que o usuário pode gravar: estações que ele edita, a de exemplo do banco vazio,
// ou o próprio pedido de integração. O servidor confere tudo de novo.
const mayPush = (c) => !SRV() || (U ? can(c) || (c.req || []).includes(U.u) : !c.owner);
function dbPush() {
  if (!DB) return;
  clearTimeout(dbt);
  dbt = setTimeout(() => {
    chans.forEach((c) => {
      const j = JSON.stringify(c);
      if (dbq[c.id] === j || !mayPush(c)) return;
      dbq[c.id] = j;
      DB.doc("radia_channels/" + c.id).set({ json: j, owner: c.owner || "", ts: Date.now() }).catch((e) => {
        delete dbq[c.id];
        if (e && (e.status === 401 || e.status === 403)) return;
        if (!dbWarned) {
          dbWarned = 1;
          toast("Banco de dados indisponível para escrita; salvando só neste navegador");
        }
      });
    });
  }, 500);
}
function userSave(x) {
  try {
    localStorage.setItem("radia_users", JSON.stringify(users));
  } catch (_) {
  }
  if (SRV() && x && x.u !== "root") DB.doc("radia_users/" + x.u).set({ u: x.u, role: x.role, status: x.status || "active", limits: JSON.stringify(x.limits || {}), conduct: x.conduct || "", orders: JSON.stringify(x.orders || []) }).catch((e) => toast(e.message || "Falha ao salvar usuário"));
  else if (DB && x && x.u !== "root") DB.doc("radia_users/" + x.u).set({ u: x.u, salt: x.salt, h: x.h, role: x.role, status: x.status || "active", limits: JSON.stringify(x.limits || {}), conduct: x.conduct || "", orders: JSON.stringify(x.orders || []) }).catch(() => {
  });
}
function dbStart() {
  DB.collection("radia_channels").onSnapshot((snap) => {
    let ch = false;
    snap.docChanges().forEach((d) => {
      if (d.type === "removed") return;
      const v = d.doc.data();
      if (!v || !v.json || dbq[d.doc.id] === v.json) return;
      try {
        const c = fix(JSON.parse(v.json)), old = chans.find((q) => q.id === c.id);
        dbq[c.id] = v.json;
        if (old) {
          Object.keys(old).forEach((k) => delete old[k]);
          Object.assign(old, c);
        } else chans.push(c);
        if (lastJ) lastJ[c.id] = JSON.stringify(chans.find((q) => q.id === c.id));
        ch = true;
      } catch (e) {
      }
    });
    if (ch) {
      try {
        localStorage.setItem("radia", JSON.stringify(chans));
      } catch (e) {
      }
      if (mode === "home") buildHome();
    }
    if (!dbFirst) {
      dbFirst = 1;
      dbPush();
    }
  }, () => {
  });
  DB.collection("radia_users").onSnapshot((snap) => {
    snap.docChanges().forEach((d) => {
      if (d.type === "removed") {
        users = users.filter((x) => x.u !== d.doc.id || x.u === "root");
        return;
      }
      const v = d.doc.data();
      if (!v || !v.u || v.u === "root") return;
      const n = { u: v.u, salt: v.salt, h: v.h, role: v.role === "root" ? "user" : v.role, status: v.status || "active", limits: safeJ(v.limits, {}), conduct: v.conduct || "", orders: safeJ(v.orders, []) }, o = users.find((x) => x.u === v.u);
      if (o) Object.assign(o, n);
      else users.push(n);
    });
    try {
      localStorage.setItem("radia_users", JSON.stringify(users));
    } catch (e) {
    }
    if (!U && SRV()) {
    } else if (!U) {
      try {
        const s = localStorage.getItem("radia_sess");
        const f = s && users.find((x) => x.u === s);
        if (f) {
          U = f;
          buildTB();
          route();
        }
      } catch (e) {
      }
    } else {
      const f = users.find((x) => x.u === U.u);
      if (f && f !== U) U = f;
      if (f && f.status === "suspended" && f.role !== "root") {
        U = null;
        try {
          localStorage.removeItem("radia_sess");
        } catch (_) {
        }
        buildTB();
        route();
        toast("Conta suspensa pelo root");
      }
    }
  }, () => {
  });
}
(async () => {
  try {
    if (window.claude && window.claude.use) DB = await window.claude.use("db");
  } catch (e) {
  }
  if (SRV()) await srvSession();
  if (DB) {
    dbStart();
    dbLog();
    dbPres();
  }
})();
// A sessão vale o que o servidor diz (cookie HttpOnly), não o que ficou guardado no navegador.
async function srvSession() {
  let me = null;
  try {
    me = (await DB.auth.me()).user;
  } catch (e) {
  }
  const was = U && U.u;
  if (me) {
    const x = srvUser(me), o = users.find((v) => v.u === x.u);
    if (o) Object.assign(o, x);
    else users.push(x);
    U = o || x;
    try {
      localStorage.setItem("radia_sess", U.u);
    } catch (_) {
    }
    beat();
  } else {
    U = null;
    try {
      localStorage.removeItem("radia_sess");
    } catch (_) {
    }
  }
  if ((U && U.u) !== was) {
    buildTB();
    route();
  }
}
function usersBox() {
  if (!U || U.role !== "root") return;
  let m = $("#ubx");
  if (!m) {
    m = document.createElement("div");
    m.id = "ubx";
    m.className = "card";
    m.style.cssText = "left:50%;top:90px;transform:translateX(-50%);width:min(380px,92vw);max-height:70vh;overflow:auto;z-index:15";
    document.body.appendChild(m);
    m.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.x) return m.remove();
      const x = users.find((v) => v.u === b.dataset.u);
      if (!x || x.role === "root") return;
      if (b.dataset.k === "rl") {
        x.role = x.role === "admin" ? "user" : "admin";
        userSave(x);
      } else if (b.dataset.k === "del") {
        users.splice(users.indexOf(x), 1);
        try {
          localStorage.setItem("radia_users", JSON.stringify(users));
        } catch (_) {
        }
        if (DB) DB.doc("radia_users/" + x.u).delete().catch(() => {
        });
      }
      rUsers();
    };
  }
  rUsers();
}
function rUsers() {
  const m = $("#ubx");
  if (!m) return;
  m.innerHTML = `<div class='hd'><b>Usuários</b><button class='g' data-x='1'>✕</button></div>` + users.map((x) => `<div class='ag'><i>${x.role === "root" ? "♛" : x.role === "admin" ? "★" : "👤"}</i><div><b>${esc(x.u)}</b> <span class='mu'>${x.role}</span>${x.role === "root" ? "" : `<br><button class='g' data-k='rl' data-u='${esc(x.u)}'>${x.role === "admin" ? "Tornar usuário" : "Tornar admin"}</button> <button class='g' data-k='del' data-u='${esc(x.u)}'>Excluir</button>`}</div></div>`).join("");
}
