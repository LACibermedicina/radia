/* log de ações, moderação e ordens de conduta */
var LOG = [], lastJ = null, lct = 0, LASTC = {}, ut = 0, ufil = "", cu = null, delc = "";
try {
  LOG = JSON.parse(localStorage.getItem("radia_log") || "[]");
} catch (e) {
}
lastJ = {};
chans.forEach((c) => lastJ[c.id] = JSON.stringify(c));
const safeJ = (s, d) => {
  try {
    return typeof s === "string" ? JSON.parse(s) : s == null ? d : s;
  } catch (e) {
    return d;
  }
};
function logAct(act, det, u) {
  const e = { id: Date.now() + "-" + Math.random().toString(36).slice(2, 6), ts: Date.now(), u: u || U && U.u || "anon", act, det: String(det || "").slice(0, 200) };
  LOG.unshift(e);
  if (LOG.length > 500) LOG.length = 500;
  try {
    localStorage.setItem("radia_log", JSON.stringify(LOG.slice(0, 300)));
  } catch (_) {
  }
  if (DB) DB.doc("radia_log/" + e.id).set(e).catch(() => {
  });
  if ($("#ubx")) rUsers();
}
function logChanges() {
  if (!lastJ) return;
  clearTimeout(lct);
  lct = setTimeout(() => {
    chans.forEach((c) => {
      const j = JSON.stringify(c);
      if (lastJ[c.id] === j) return;
      const old = lastJ[c.id] ? JSON.parse(lastJ[c.id]) : null, ks = old ? Object.keys(c).filter((k) => JSON.stringify(c[k]) !== JSON.stringify(old[k])) : ["nova"];
      lastJ[c.id] = j;
      if (U) logAct("editou estação", c.name + " [" + ks.slice(0, 6).join(", ") + "]");
    });
  }, 1500);
}
function dbLog() {
  try {
    DB.collection("radia_log").orderBy("ts", "desc").limit(300).onSnapshot((snap) => {
      const r = snap.docs.map((d) => d.data()).filter(Boolean);
      if (r.length) {
        LOG = r;
        try {
          localStorage.setItem("radia_log", JSON.stringify(LOG.slice(0, 300)));
        } catch (e) {
        }
        if ($("#ubx")) rUsers();
      }
    }, () => {
    });
  } catch (e) {
  }
}
function mkOrders(t) {
  return t.replace(/([.!?;])\s+/g, "$1\n").split(/\n+/).map((s) => s.trim().replace(/[.;]$/, "")).filter((s) => s.length > 3).slice(0, 12).map((s, i) => "Ordem " + (i + 1) + ": " + s);
}
function ruleOf(os) {
  const r = { bans: [], noSlang: false, short: false, disc: false };
  os.forEach((o) => {
    const s = o.replace(/^Ordem \d+:\s*/, "").toLowerCase();
    const m = s.match(/^(?:proibido|proibir|vetar|evitar|n[aã]o (?:fal(?:e|ar)|mencion(?:e|ar)|cit(?:e|ar))(?: de| sobre)?)\s*:?\s*(.+)$/);
    if (m) m[1].split(/[,;]| e /).map((w) => w.trim()).filter((w) => w.length > 2).forEach((w) => r.bans.push(w));
    if (/sem g[ií]rias?|n[aã]o use g[ií]rias?|evite g[ií]rias?/.test(s)) r.noSlang = true;
    if (/respostas? curtas?|fala curta|seja breve/.test(s)) r.short = true;
    if (/aviso|ressalva|disclaimer/.test(s) && /sa[uú]de|m[eé]dic/.test(s)) r.disc = true;
  });
  return r;
}
function conduct(a, ch, t) {
  const o = a.owner || ch.owner, u = o && users.find((x) => x.u === o);
  if (!u || !u.orders || !u.orders.length) return t;
  const r = ruleOf(u.orders);
  let s = t;
  if (r.noSlang) Object.values(REG).flat().forEach((w) => {
    s = s.split(w + ", ").join("").split(w + "! ").join("").split(w + "!").join("").split(w + ",").join("");
  });
  if (r.bans.length) {
    const l = s.toLowerCase(), hit = r.bans.find((w) => l.includes(w));
    if (hit) {
      const n = Date.now();
      if (!LASTC[u.u] || n - LASTC[u.u] > 2e4) {
        LASTC[u.u] = n;
        logAct("conduta", "fala de " + a.name + " bloqueada (proibido: " + hit + ")", u.u);
      }
      return null;
    }
  }
  if (r.short) {
    const p = s.split(/[.!?]\s/)[0];
    s = /[.!?]$/.test(p) ? p : p + ".";
  }
  if (r.disc && a.role === "doctor" && !/profissional/i.test(s)) s += " Procure sempre um profissional de saúde.";
  return s;
}
const lastAct = (u) => {
  const e = LOG.find((x) => x.u === u);
  return e ? new Date(e.ts).toLocaleString("pt-BR") : "—";
};
async function createUser(n, p, r) {
  if (SRV()) {
    try {
      const x = srvUser((await DB.auth.createUser(n, p, r)).user);
      if (!users.some((v) => v.u === x.u)) users.push(x);
      toast("Usuário " + x.u + " criado");
    } catch (e) {
      toast(e.message || "Falha ao criar usuário");
    }
    rUsers();
    return;
  }
  const salt = Math.random().toString(36).slice(2), x = { u: n, salt, h: await sha(salt + p), role: r === "admin" ? "admin" : "user", status: "active", limits: {} };
  users.push(x);
  userSave(x);
  logAct("moderação", "criou usuário " + n + " (" + x.role + ")");
  rUsers();
}
function usersBox() {
  if (!U || U.role !== "root") return;
  let m = $("#ubx");
  if (!m) {
    m = document.createElement("div");
    m.id = "ubx";
    m.className = "card";
    m.style.cssText = "left:50%;top:80px;transform:translateX(-50%);width:min(540px,94vw);max-height:78vh;overflow:auto;z-index:15";
    document.body.appendChild(m);
    m.onclick = ubClick;
    m.onchange = (e) => {
      const t = e.target;
      if (t.dataset.k === "lim") {
        const x = users.find((v2) => v2.u === t.dataset.u);
        if (!x) return;
        x.limits = x.limits || {};
        const v = t.value === "" ? null : Math.max(0, +t.value);
        x.limits.maxCh = v;
        logAct("moderação", "limite de estações de " + x.u + ": " + (v == null ? "sem limite" : v));
        userSave(x);
      } else if (t.id === "ufil") {
        ufil = t.value;
        rUsers();
      }
    };
  }
  rUsers();
}
function ubClick(e) {
  const b = e.target.closest("button");
  if (!b) return;
  const k = b.dataset.k, u = b.dataset.u, x = u && users.find((v) => v.u === u);
  if (b.dataset.x) {
    $("#ubx").remove();
    return;
  }
  if (k === "tab") {
    ut = +b.dataset.i;
    cu = null;
  } else if (k === "new") {
    const n = $("#nu").value.trim().toLowerCase(), p = $("#np").value;
    if (!/^[a-z0-9_]{3,20}$/.test(n) || p.length < 6) return toast("Usuário 3-20 (a-z, 0-9, _) e senha com 6+ caracteres");
    if (users.some((v) => v.u === n)) return toast("Usuário já existe");
    createUser(n, p, $("#nr").value);
    return;
  } else if (k === "cdsave") {
    const cx = users.find((v) => v.u === cu), t = $("#cdp").value;
    if (cx) {
      cx.conduct = t;
      cx.orders = mkOrders(t);
      userSave(cx);
      logAct("conduta", "ordens de conduta de " + cx.u + ": " + cx.orders.length + " ordem(ns)");
    }
    cu = null;
  } else if (k === "cdx") cu = null;
  else if (x && x.role !== "root") {
    if (k === "rl") {
      x.role = x.role === "admin" ? "user" : "admin";
      logAct("moderação", "papel de " + u + ": " + x.role);
      userSave(x);
    } else if (k === "st") {
      x.status = x.status === "suspended" ? "active" : "suspended";
      logAct("moderação", (x.status === "suspended" ? "suspendeu " : "reativou ") + u);
      userSave(x);
    } else if (k === "mu") {
      x.limits = x.limits || {};
      x.limits.muted = !x.limits.muted;
      logAct("moderação", (x.limits.muted ? "silenciou " : "liberou a interação de ") + u);
      userSave(x);
    } else if (k === "ro") {
      x.limits = x.limits || {};
      x.limits.noEdit = !x.limits.noEdit;
      logAct("moderação", (x.limits.noEdit ? "somente leitura: " : "edição liberada: ") + u);
      userSave(x);
    } else if (k === "cd") cu = u;
    else if (k === "del") {
      if (delc !== u) {
        delc = u;
        toast("Clique em Excluir de novo para confirmar");
      } else {
        delc = "";
        users.splice(users.indexOf(x), 1);
        try {
          localStorage.setItem("radia_users", JSON.stringify(users));
        } catch (_) {
        }
        if (DB) DB.doc("radia_users/" + u).delete().catch(() => {
        });
        logAct("moderação", "excluiu " + u);
      }
    }
  }
  rUsers();
}
function rUsers() {
  const m = $("#ubx");
  if (!m) return;
  const tabs = ["Usuários", "Histórico"].map((t, i) => `<button class='g ${i == ut ? "on" : ""}' data-k='tab' data-i='${i}'>${t}</button>`).join("");
  let b = "";
  if (ut === 0) {
    b = `<div class='ag' style='display:block'><b>Novo usuário</b><br><input type='text' id='nu' placeholder='usuário'><input type='password' id='np' placeholder='senha (6+)'><select id='nr'><option value='user'>usuário</option><option value='admin'>administrador</option></select><button data-k='new'>Criar usuário</button></div>` + users.map((x) => {
      const L = x.limits || {}, rt = x.role === "root", e = esc(x.u);
      return `<div class='ag' style='display:block'><b>${rt ? "♛" : x.role === "admin" ? "★" : "👤"} ${e}</b> <span class='mu'>${x.role}${x.status === "suspended" ? " · SUSPENSO" : ""}${L.muted ? " · silenciado" : ""}${L.noEdit ? " · somente leitura" : ""} · última ação: ${lastAct(x.u)}</span>${rt ? "" : `<br><button class='g' data-k='rl' data-u='${e}'>${x.role === "admin" ? "Tornar usuário" : "Tornar admin"}</button> <button class='g' data-k='st' data-u='${e}'>${x.status === "suspended" ? "Reativar" : "Suspender"}</button> <button class='g' data-k='mu' data-u='${e}'>${L.muted ? "Liberar interação" : "Silenciar"}</button> <button class='g' data-k='ro' data-u='${e}'>${L.noEdit ? "Liberar edição" : "Somente leitura"}</button> <button class='g' data-k='cd' data-u='${e}'>Conduta (${(x.orders || []).length})</button> <button class='g' data-k='del' data-u='${e}'>${delc === x.u ? "Confirmar exclusão" : "Excluir"}</button><br><label>Limite de estações</label> <input type='number' min='0' style='width:80px;background:transparent;color:inherit;border:1px solid var(--bd);border-radius:8px;padding:4px' data-k='lim' data-u='${e}' value='${L.maxCh == null ? "" : L.maxCh}' placeholder='sem limite'>`}</div>`;
    }).join("");
    if (cu) {
      const x = users.find((v) => v.u === cu);
      b += `<div class='ag' style='display:block'><b>Ordens de conduta: ${esc(cu)}</b><br><label>Descreva os critérios para os avatares deste usuário. Exemplos: Proibido: política, futebol. Sem gírias. Respostas curtas. Sempre incluir aviso de saúde.</label><textarea id='cdp' style='height:100px'>${esc(x && x.conduct || "")}</textarea><button data-k='cdsave'>Gerar e salvar ordens</button> <button class='g' data-k='cdx'>Cancelar</button>${(x && x.orders || []).map((o) => `<p class='ev'>${esc(o)}</p>`).join("")}</div>`;
    }
  } else {
    const fl = LOG.filter((e) => !ufil || e.u === ufil).slice(0, 150);
    b = `<select id='ufil'><option value=''>Todos os usuários</option>${[...new Set(LOG.map((e) => e.u))].map((u) => `<option ${u === ufil ? "selected" : ""}>${esc(u)}</option>`).join("")}</select>` + (fl.map((e) => `<div class='ev'><span class='mu'>${new Date(e.ts).toLocaleString("pt-BR")}</span> <b>${esc(e.u)}</b> · ${esc(e.act)}<br>${esc(e.det || "")}</div>`).join("") || "<p class=mu>Sem registros.</p>");
  }
  m.innerHTML = `<div class='hd'><b>♛ Painel do root</b><button class='g' data-x='1'>✕</button></div><div class='row' style='margin:0 0 8px'>${tabs}</div>${b}`;
}
