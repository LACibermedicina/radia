/* ícones claymorphism, bandeja macOS, skins e estilos gráficos */
const GCOL = { pink: ["#ffb3d1", "#ff5fa2"], yellow: ["#fff2a0", "#ffc933"], blue: ["#a8d8ff", "#4a90f0"], teal: ["#9ff0e0", "#1fb8a3"], gray: ["#f1f3f6", "#9aa3b2"], orange: ["#ffd29a", "#ff8a3d"], green: ["#b9f5b0", "#37c26a"], purple: ["#d8c2ff", "#8b5cf6"], red: ["#ffb0b0", "#ef4444"], white: ["#ffffff", "#dfe5ee"] };
const GR = Object.entries(GCOL).map(([k, [a, b]]) => `<linearGradient id='g-${k}' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient>`).join("");
const sh = `<ellipse cx='32' cy='59' rx='19' ry='3' fill='#000' opacity='.2'/>`, hl = (x, y, w) => `<ellipse cx='${x}' cy='${y}' rx='${w}' ry='${w / 3}' fill='#fff' opacity='.5'/>`;
const IC = {
  chat: sh + `<path d='M6 14a8 8 0 0 1 8-8h22a8 8 0 0 1 8 8v13a8 8 0 0 1-8 8H23l-10 8v-8a8 8 0 0 1-7-8z' fill='url(#g-pink)'/><path d='M27 27a8 8 0 0 1 8-8h15a8 8 0 0 1 8 8v12a8 8 0 0 1-7 8v8l-10-8H35a8 8 0 0 1-8-8z' fill='url(#g-yellow)'/>` + hl(17, 12, 7),
  send: sh + `<path d='M8 30 56 8 44 54 30 38 22 50 20 36z' fill='url(#g-blue)'/><path d='M20 36 56 8 30 38z' fill='#fff' opacity='.45'/>`,
  gear: sh + `<circle cx='32' cy='30' r='22' fill='none' stroke='url(#g-blue)' stroke-width='9' stroke-dasharray='7.2 6'/><circle cx='32' cy='30' r='18' fill='url(#g-blue)'/><circle cx='32' cy='30' r='7' fill='#fff' opacity='.9'/>` + hl(24, 19, 8),
  users: sh + `<circle cx='23' cy='20' r='9' fill='url(#g-teal)'/><path d='M7 50a16 16 0 0 1 32 0z' fill='url(#g-teal)'/><circle cx='44' cy='25' r='7' fill='url(#g-purple)'/><path d='M32 52a12 12 0 0 1 24 0z' fill='url(#g-purple)'/>` + hl(20, 16, 5),
  trash: sh + `<path d='M13 18h38l-3 37a4 4 0 0 1-4 3H20a4 4 0 0 1-4-3z' fill='url(#g-gray)'/><rect x='9' y='10' width='46' height='9' rx='4.5' fill='url(#g-gray)'/><rect x='24' y='4' width='16' height='8' rx='4' fill='url(#g-gray)'/><path d='M25 26v24M32 26v24M39 26v24' stroke='#9aa3b2' stroke-width='3' stroke-linecap='round'/>`,
  cal: sh + `<rect x='7' y='11' width='50' height='45' rx='10' fill='url(#g-white)'/><path d='M7 21a10 10 0 0 1 10-10h30a10 10 0 0 1 10 10v6H7z' fill='url(#g-red)'/><circle cx='20' cy='9' r='3.5' fill='#8a8fa0'/><circle cx='44' cy='9' r='3.5' fill='#8a8fa0'/><circle cx='20' cy='38' r='4' fill='url(#g-orange)'/><circle cx='32' cy='38' r='4' fill='url(#g-teal)'/><circle cx='44' cy='38' r='4' fill='url(#g-purple)'/><circle cx='20' cy='49' r='4' fill='url(#g-blue)'/>`,
  reset: sh + `<circle cx='32' cy='31' r='24' fill='url(#g-green)'/><path d='M43 23a14 14 0 1 0 3 12' stroke='#fff' stroke-width='5' fill='none' stroke-linecap='round'/><path d='M46 12v14H32z' fill='#fff'/>` + hl(23, 15, 8),
  plus: sh + `<circle cx='32' cy='31' r='24' fill='url(#g-purple)'/><path d='M32 20v22M21 31h22' stroke='#fff' stroke-width='6' stroke-linecap='round'/>` + hl(23, 15, 8),
  palette: sh + `<path d='M32 5C16 5 6 17 6 30c0 12 10 24 24 24 5 0 6-3 4-6-2-3 0-6 4-6h8c8 0 14-4 14-12C60 13 48 5 32 5z' fill='url(#g-orange)'/><circle cx='20' cy='27' r='4.5' fill='#fff'/><circle cx='31' cy='17' r='4.5' fill='url(#g-yellow)'/><circle cx='44' cy='21' r='4.5' fill='url(#g-teal)'/><circle cx='47' cy='33' r='4.5' fill='url(#g-purple)'/>`,
  folder: sh + `<path d='M6 18a6 6 0 0 1 6-6h14l6 6h20a6 6 0 0 1 6 6v26a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z' fill='url(#g-orange)'/><rect x='6' y='25' width='52' height='28' rx='6' fill='url(#g-yellow)'/>` + hl(18, 29, 9),
  shield: sh + `<path d='M32 5 54 13v16c0 14-9 25-22 30C19 54 10 43 10 29V13z' fill='url(#g-blue)'/><path d='m32 20 4 8 9 1-6.5 6 2 9L32 40l-8.5 4 2-9L19 29l9-1z' fill='#fff'/>`,
  radio: sh + `<rect x='6' y='20' width='52' height='34' rx='10' fill='url(#g-purple)'/><circle cx='22' cy='37' r='9' fill='url(#g-white)'/><rect x='38' y='28' width='14' height='4' rx='2' fill='#fff' opacity='.9'/><rect x='38' y='36' width='14' height='4' rx='2' fill='#fff' opacity='.6'/><path d='m40 20 12-12' stroke='#8b5cf6' stroke-width='3.5' stroke-linecap='round'/>`,
  lock: sh + `<path d='M20 28v-8a12 12 0 0 1 24 0v8' stroke='#9aa3b2' stroke-width='6' fill='none' stroke-linecap='round'/><rect x='10' y='27' width='44' height='30' rx='9' fill='url(#g-orange)'/><circle cx='32' cy='40' r='4' fill='#fff'/><rect x='30' y='42' width='4' height='8' rx='2' fill='#fff'/>`
};
document.body.insertAdjacentHTML("afterbegin", `<svg width='0' height='0' style='position:absolute'><defs>${GR}</defs>${Object.entries(IC).map(([k, v]) => `<symbol id='i-${k}' viewBox='0 0 64 64'>${v}</symbol>`).join("")}</svg>`);
const iconSvg = (n) => `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><defs>${GR}</defs>${IC[n]}</svg>`;
function iconSprite(n) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, opacity: 0 })), im = new Image();
  im.onload = () => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    c.getContext("2d").drawImage(im, 0, 0, 256, 256);
    s.material.map = new THREE.CanvasTexture(c);
    s.material.opacity = 1;
    s.material.needsUpdate = true;
  };
  im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(iconSvg(n));
  return s;
}
const tt = (s) => {
  const r = trs(s);
  if (LANG !== "pt" && r === s) enqueue(s);
  return r;
};
function loadTR() {
  const d = { pins: ["ask", "msg", "prog", "users", "trash", "reset"], mini: false, pos: null, wins: {} };
  try {
    const j = JSON.parse(localStorage.getItem("radia_tray") || "{}");
    return { pins: j.pins || d.pins, mini: !!j.mini, pos: j.pos || null, wins: {} };
  } catch (e) {
    return d;
  }
}
var TR = loadTR(), TA = null, POP = null, PU = "", PRES = {};
function saveTR() {
  const t = $("#tray");
  if (t && t.style.left && t.style.transform === "none") TR.pos = { l: t.style.left, t: t.style.top };
  try {
    localStorage.setItem("radia_tray", JSON.stringify({ pins: TR.pins, mini: TR.mini, pos: TR.pos }));
  } catch (e) {
  }
}
const FN = { ask: ["chat", "Interagir", () => toggleAsk(), 1], msg: ["send", "Mensagem à mesa", () => openMsg("all"), 1], prog: ["cal", "Programação", () => popOpen("prog")], users: ["users", "Online", () => popOpen("users")], trash: ["trash", "Lixeira", () => popOpen("trash")], reset: ["reset", "Restaurar layout", () => resetAll()], cfg: ["gear", "Configurar estação", () => {
  if (cur && can(cur)) openEditor(cur);
  else denied();
}, 1], skins: ["palette", "Visual e skins", () => {
  if (cur && can(cur)) {
    openEditor(cur);
    tab = 7;
    rEd();
  } else denied();
}, 1], root: ["shield", "Painel do root", () => usersBox(), 0, 1] };
const WI = { panel: "radio", ask: "chat", modal: "folder", msg: "send", ubx: "shield", lgn: "lock" };
function bounce(el) {
  el.classList.remove("bounce");
  void el.offsetWidth;
  el.classList.add("bounce");
}
function minimizeWin(el) {
  if (!el || !el.id) return;
  const h = el.querySelector("#mb h2,.hd b");
  TR.wins[el.id] = { t: (h ? h.textContent : el.id).trim().slice(0, 30), i: WI[el.id] || "folder" };
  el.dataset.dp = el.style.display;
  el.style.display = "none";
  renderTray();
  const n = $('#tray [data-w="' + el.id + '"]');
  if (n) bounce(n);
}
function restoreWin(id) {
  const e = $("#" + id);
  delete TR.wins[id];
  if (e) e.style.display = e.dataset.dp || "";
  renderTray();
}
function closeWin(id) {
  const e = $("#" + id);
  delete TR.wins[id];
  if (e) {
    if (["msg", "ubx", "lgn"].includes(id)) e.remove();
    else {
      e.style.display = "none";
      if (id === "modal") ed = null;
    }
  }
  renderTray();
}
function renderTray() {
  let t = $("#tray");
  if (!t) {
    t = document.createElement("div");
    t.id = "tray";
    document.body.appendChild(t);
    bindTray(t);
    if (TR.pos) {
      t.style.left = TR.pos.l;
      t.style.top = TR.pos.t;
      t.style.transform = "none";
      t.style.bottom = "auto";
    }
  }
  Object.keys(TR.wins).forEach((id) => {
    const e = $("#" + id);
    if (!e || e.style.display !== "none") delete TR.wins[id];
  });
  t.classList.toggle("mini", TR.mini);
  if (TR.mini) {
    t.innerHTML = `<div class='ti hd' data-fn='_show' data-t='${tt("Mostrar bandeja")}'><svg class='ic3'><use href='#lg2'/></svg></div>`;
    return;
  }
  const isR = U && U.role === "root", W = Object.entries(TR.wins), P = TR.pins.filter((k) => FN[k] && (!FN[k][3] || cur) && (!FN[k][4] || isR));
  t.innerHTML = `<div class='hd tgrip' title='${tt("Mover")}'>⋮⋮</div>` + W.map(([id, w]) => `<div class='ti win' data-w='${id}' data-t='${esc(w.t)}'><svg class='ic3'><use href='#i-${w.i}'/></svg><b class='tx' data-wx='${id}'>✕</b></div>`).join("") + (W.length ? `<i class='sep'></i>` : "") + P.map((k) => `<div class='ti' data-fn='${k}' data-t='${tt(FN[k][1])}'><svg class='ic3'><use href='#i-${FN[k][0]}'/></svg></div>`).join("") + (cur ? `<div class='ti grp' data-fn='_av' data-t='${tt("Avatares")}'><div class='st'>${cur.cast.slice(0, 4).map((a, i) => `<i style='left:${i * 9}px;background:${a.color};z-index:${9 - i}'>${esc(a.icon)}</i>`).join("")}</div></div>` : "") + `<div class='ti' data-fn='_add' data-t='${tt("Adicionar à bandeja")}'><svg class='ic3' style='width:30px;height:30px'><use href='#i-plus'/></svg></div><i class='sep'></i><div class='tclk'><b id='tck'></b><span id='tpg'></span></div><div class='ti' data-fn='_hide' data-t='${tt("Ocultar bandeja")}' style='width:28px'><span style='font-size:16px'>⌄</span></div>`;
  updClock();
}
function updClock() {
  const a = $("#tck"), b = $("#tpg");
  if (!a) return;
  a.textContent = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const c = cur || chans.find((x) => x.pub);
  b.textContent = c ? c.name + " · " + topicNow(c) : "radIA.M3D";
}
setInterval(updClock, 15e3);
function bindTray(t) {
  t.addEventListener("click", (e) => {
    if (TR._dm) {
      TR._dm = 0;
      return;
    }
    const x = e.target.closest("[data-wx]");
    if (x) {
      closeWin(x.dataset.wx);
      return;
    }
    const w = e.target.closest("[data-w]");
    if (w) {
      restoreWin(w.dataset.w);
      return;
    }
    const f = e.target.closest("[data-fn]");
    if (!f) return;
    const k = f.dataset.fn;
    TA = f;
    bounce(f);
    if (k === "_hide") {
      TR.mini = true;
      saveTR();
      popClose();
      renderTray();
    } else if (k === "_show") {
      TR.mini = false;
      saveTR();
      renderTray();
    } else if (k === "_av") {
      popOpen("av");
    } else if (k === "_add") {
      popOpen("add");
    } else if (FN[k]) FN[k][2]();
  });
  t.addEventListener("pointermove", (e) => {
    t.querySelectorAll(".ti").forEach((i) => {
      const b = i.getBoundingClientRect(), d = Math.abs(e.clientX - (b.left + b.width / 2)), s = 1 + 0.6 * Math.exp(-(d * d) / (2 * 48 * 48));
      i.style.transform = `translateY(${-(s - 1) * 16}px) scale(${s.toFixed(2)})`;
    });
  });
  t.addEventListener("pointerleave", () => t.querySelectorAll(".ti").forEach((i) => i.style.transform = ""));
}
document.addEventListener("pointerdown", (e) => {
  if (e.target.closest("#tray")) TR._dm = 0;
});
addEventListener("pointermove", () => {
  if (dg && dg.el.id === "tray") TR._dm = 1;
});
addEventListener("pointerup", saveTR);
document.addEventListener("click", (e) => {
  if (POP && !e.target.closest("#tray,#tpop")) popClose();
});
function popClose() {
  POP = null;
  PU = "";
  const p = $("#tpop");
  if (p) p.remove();
}
function popOpen(k) {
  if (POP && POP.k === k) {
    popClose();
    return;
  }
  POP = { k };
  PU = "";
  renderPop();
}
function renderPop() {
  if (!POP) return;
  let p = $("#tpop");
  if (!p) {
    p = document.createElement("div");
    p.id = "tpop";
    document.body.appendChild(p);
    p.addEventListener("click", popClick);
  }
  const k = POP.k;
  p.innerHTML = k === "av" ? popAv() : k === "users" ? PU ? popUser(PU) : popUsers() : k === "trash" ? popTrash() : k === "prog" ? popProg() : popAdd();
  const t = $("#tray").getBoundingClientRect(), a = TA ? TA.getBoundingClientRect() : t, w = p.offsetWidth || 260;
  p.style.left = Math.max(8, Math.min(innerWidth - w - 8, a.left + a.width / 2 - w / 2)) + "px";
  if (t.top > innerHeight / 2) {
    p.style.top = "";
    p.style.bottom = innerHeight - t.top + 10 + "px";
  } else {
    p.style.bottom = "";
    p.style.top = t.bottom + 10 + "px";
  }
}
const popAv = () => `<b>${tt("Avatares")}</b>` + cur.cast.map((a) => `<div class='pr' data-pa='${a.id}'><span style='font-size:20px'>${esc(a.icon)}</span><b>${esc(a.name)}</b><span class='mu'>${esc(ROLE[a.role] || a.role)}</span>${can(cur) ? `<button class='g' data-pe='${a.id}' style='margin-left:auto;padding:2px 8px'>✎</button>` : ""}</div>`).join("");
function beat() {
  if (!U) return;
  const e = { u: U.u, role: U.role, ch: cur ? cur.id : "", ts: Date.now() };
  PRES[U.u] = e;
  if (DB) DB.doc("radia_presence/" + U.u).set(e).catch(() => {
  });
}
function unbeat() {
  if (!U) return;
  delete PRES[U.u];
  if (DB) DB.doc("radia_presence/" + U.u).delete().catch(() => {
  });
}
setInterval(beat, 3e4);
function dbPres() {
  try {
    DB.collection("radia_presence").onSnapshot((snap) => {
      snap.docChanges().forEach((d) => {
        if (d.type === "removed") delete PRES[d.doc.id];
        else PRES[d.doc.id] = d.doc.data();
      });
      if (POP && POP.k === "users") renderPop();
    }, () => {
    });
  } catch (e) {
  }
}
const online = () => Object.values(PRES).filter((p) => p && Date.now() - p.ts < 9e4);
function popUsers() {
  const on = online(), g = {};
  on.forEach((p) => {
    const c = chans.find((x) => x.id === p.ch), n = c ? c.name : tt("Início");
    (g[n] = g[n] || []).push(p);
  });
  return `<b>${tt("Online agora")} (${on.length})</b>` + (Object.entries(g).map(([n, l]) => `<div class='mu' style='margin-top:6px'>${esc(n)}</div>` + l.map((p) => `<div class='pr' data-pu='${esc(p.u)}'><span class='dot'></span><b>${esc(p.u)}</b> <span class='mu'>${esc(p.role || "")}</span></div>`).join("")).join("") || `<p class='mu'>${tt("Ninguém online")}</p>`);
}
function popUser(u) {
  const x = users.find((v) => v.u === u) || { u, role: "?" }, p = PRES[u], c = p && chans.find((q) => q.id === p.ch), L = x.limits || {}, adm = U && (U.role === "root" || U.role === "admin"), av = cur && cur.cast.find((a) => a.owner === u || cur.owner === u && a.role === "host");
  return `<b>${esc(u)}</b> <span class='mu'>${esc(x.role)}</span><div class='mu' style='margin:6px 0;font-size:12px'>${c ? esc(c.name) : tt("Início")}${x.status === "suspended" ? " · " + tt("bloqueado") : ""}${L.muted ? " · " + tt("silenciado") : ""}<br>${tt("Última ação")}: ${lastAct(u)}</div><div class='row'>${av ? `<button data-pc='${av.id}'>${tt("Falar com o avatar")}</button>` : ""}${adm && x.role !== "root" && U && u !== U.u ? `<button class='g' data-pb='${esc(u)}'>${tt("Bloquear")}</button>` : ""}<button class='g' data-pk='1'>${tt("Voltar")}</button></div>`;
}
function popTrash() {
  const b = users.filter((x) => x.status === "suspended"), adm = U && (U.role === "root" || U.role === "admin");
  return `<b>${tt("Lixeira")}</b> <span class='mu'>${tt("usuários bloqueados")}</span>` + (b.map((x) => `<div class='pr'><b>${esc(x.u)}</b><span class='mu'>${esc(x.role)}</span>${adm ? `<button class='g' data-pr='${esc(x.u)}' style='margin-left:auto;padding:2px 8px'>${tt("Restaurar")}</button>` : ""}</div>`).join("") || `<p class='mu'>${tt("Vazia")}</p>`);
}
function popProg() {
  const L = cur ? [cur] : chans.filter((c) => c.pub || can(c)), td = (/* @__PURE__ */ new Date()).getDay();
  return `<b>${tt("Programação")}</b>` + L.map((c) => `<div class='mu' style='margin-top:6px'>${esc(c.name)}</div>` + c.sched.map((s) => `<div class='pr' style='${s.d === td ? "font-weight:700" : ""}'>${DN[s.d]} ${s.h}h · ${esc(s.t.split(" · ")[0])}${s.d === td ? " ◀" : ""}</div>`).join("")).join("");
}
const popAdd = () => `<b>${tt("Adicionar à bandeja")}</b>` + Object.keys(FN).filter((k) => !FN[k][4] || U && U.role === "root").map((k) => `<div class='pr' data-pt='${k}'><svg class='ic3' style='width:26px;height:26px'><use href='#i-${FN[k][0]}'/></svg>${tt(FN[k][1])}<span style='margin-left:auto'>${TR.pins.includes(k) ? "✓" : ""}</span></div>`).join("");
function popClick(e) {
  const g = (s) => e.target.closest("[" + s + "]");
  let el;
  if (el = g("data-pt")) {
    const k = el.dataset.pt, i = TR.pins.indexOf(k);
    if (i < 0) TR.pins.push(k);
    else TR.pins.splice(i, 1);
    saveTR();
    renderTray();
    renderPop();
    return;
  }
  if (el = g("data-pe")) {
    e.stopPropagation();
    popClose();
    if (cur && can(cur)) editAv(cur, el.dataset.pe);
    return;
  }
  if (el = g("data-pa")) {
    popClose();
    openMsg(el.dataset.pa);
    return;
  }
  if (el = g("data-pu")) {
    PU = el.dataset.pu;
    renderPop();
    return;
  }
  if (g("data-pk")) {
    PU = "";
    renderPop();
    return;
  }
  if (el = g("data-pc")) {
    popClose();
    openMsg(el.dataset.pc);
    return;
  }
  if (el = g("data-pb")) {
    const x = users.find((v) => v.u === el.dataset.pb);
    if (x && x.role !== "root") {
      x.status = "suspended";
      logAct("moderação", "bloqueou " + x.u);
      userSave(x);
      PU = "";
      renderPop();
    }
    return;
  }
  if (el = g("data-pr")) {
    const x = users.find((v) => v.u === el.dataset.pr);
    if (x) {
      x.status = "active";
      logAct("moderação", "restaurou " + x.u);
      userSave(x);
      renderPop();
    }
  }
}
const SK0 = [{ id: "queen", n: "Rainha maga (fantasia)", p: "Full body character skin texture, high fantasy sunlight queen mage, intricate golden runes, silky skin with subtle subsurface scattering, PBR material, clean UV wrap, unreal engine 5 style, isolated on neutral background, 4k resolution." }, { id: "cyborg", n: "Ciborgue sci-fi", p: "Sci-fi armored cyborg skin, sleek matte carbon fiber, glowing neon magenta and cyan circuit lines, metallic joints, weathered scratches, PBR texture map, game-ready asset." }, { id: "dragon", n: "Dragão gótico", p: "Gothic dragon skin scales texture, dark emerald and obsidian plates, iridescent sheen, weathered reptile skin, organic displacement, high-detail normal map." }, { id: "rabbit", n: "Coelho inteligente (Pixar)", p: "Full body 3D render of an anthropomorphic father rabbit, Pixar style. He is standing on two legs, wearing a sharp tweed vest, a white shirt, a tiny bow tie, and smart reading glasses. He has a warm, intelligent smile and holds a tiny holographic tablet. Fluffy brown and white fur, highly detailed textures, studio lighting, solid white background, cinematic, 8k." }];
const skinLib = (c) => SK0.concat(c.skinLib || []), SKC = {};
const GFN = { "": "Padrão (NURBS)", clay: "Argila (clay)", neon: "Neon", toon: "Toon", noir: "Noir" }, GF = { "": { amb: 0.7, pc: 16777215, pi: 1.3, table: 7031343 }, clay: { amb: 0.95, pc: 16773600, pi: 1, table: 14262374 }, neon: { amb: 0.35, pc: 7002367, pi: 1.9, table: 1773616 }, toon: { amb: 1, pc: 16777215, pi: 0.8, table: 16752412 }, noir: { amb: 0.5, pc: 16777215, pi: 1.4, table: 3355443 } };
function applyGfx(ch) {
  const g = GF[ch.gfx || ""] || GF[""];
  sc.children.forEach((o) => {
    if (o.isAmbientLight) o.intensity = g.amb;
    if (o.isPointLight) {
      o.color.setHex(g.pc);
      o.intensity = g.pi;
    }
  });
  if (tblM) tblM.material.color.setHex(g.table);
  document.body.dataset.gfx = ch.gfx || "";
}
function skinFromPrompt(p) {
  const s = p.toLowerCase(), has = (...w) => w.some((x) => s.includes(x));
  const CM = [["gold", "#e8b923"], ["dourad", "#e8b923"], ["magenta", "#ff2bd6"], ["cyan", "#19e6ff"], ["emerald", "#0f8a5f"], ["esmeralda", "#0f8a5f"], ["obsidian", "#15101c"], ["black", "#17171c"], ["preto", "#17171c"], ["brown", "#8b5a2b"], ["marrom", "#8b5a2b"], ["white", "#f2efe9"], ["branco", "#f2efe9"], ["blue", "#3b82f6"], ["azul", "#3b82f6"], ["red", "#e5484d"], ["vermelho", "#e5484d"], ["purple", "#8b5cf6"], ["roxo", "#8b5cf6"], ["pink", "#ff7ab8"], ["rosa", "#ff7ab8"], ["green", "#3ddc84"], ["verde", "#3ddc84"], ["silver", "#c0c6d0"], ["prata", "#c0c6d0"]], f = [];
  CM.forEach(([w, c]) => {
    if (s.includes(w) && !f.includes(c)) f.push(c);
  });
  const sk = { base: f[0] || "#cfd4dc", acc: f[1] || f[0] || "#ffffff", metal: has("metal", "chrome", "armor", "carbon", "cyborg") ? 0.65 : 0.1, rough: has("matte", "fosco") ? 0.8 : has("glossy", "silky", "silk", "iridescent", "brilh") ? 0.22 : 0.5, glow: has("neon", "glow") ? 1 : 0, pat: has("rune") ? "runes" : has("circuit", "carbon") ? "circuit" : has("scale", "dragon", "reptile", "escama") ? "scales" : has("fur", "fluffy", "pelo") ? "fur" : "plain", acs: [] };
  if (has("rabbit", "coelho", "bunny")) sk.acs.push("ears");
  if (has("glasses", "óculos", "oculos")) sk.acs.push("glasses");
  if (has("bow tie", "gravata")) sk.acs.push("bow");
  if (has("queen", "crown", "rainha", "coroa")) sk.acs.push("crown");
  if (has("dragon", "dragão", "dragao")) sk.acs.push("horns");
  if (has("cyborg", "visor", "ciborgue")) sk.acs.push("visor");
  return sk;
}
function skinTex(sk) {
  const key = JSON.stringify([sk.base, sk.acc, sk.pat]);
  if (SKC[key]) return SKC[key];
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d"), r = (a, b) => a + Math.random() * (b - a), g = x.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, sk.base);
  g.addColorStop(1, sk.acc);
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  if (sk.pat === "runes") {
    x.strokeStyle = "#fff3b0";
    x.lineWidth = 3;
    x.shadowColor = sk.acc;
    x.shadowBlur = 8;
    for (let i = 0; i < 46; i++) {
      const px = r(10, 246), py = r(10, 246);
      x.beginPath();
      x.moveTo(px, py);
      x.lineTo(px + r(-14, 14), py + r(6, 18));
      x.moveTo(px - 6, py + 8);
      x.lineTo(px + 8, py + 4);
      x.stroke();
    }
  } else if (sk.pat === "circuit") {
    x.fillStyle = "#0d0f14";
    x.fillRect(0, 0, 256, 256);
    x.strokeStyle = "#1c2029";
    x.lineWidth = 2;
    for (let i = -256; i < 256; i += 8) {
      x.beginPath();
      x.moveTo(i, 0);
      x.lineTo(i + 256, 256);
      x.stroke();
    }
    [sk.base, sk.acc].forEach((col) => {
      x.strokeStyle = col;
      x.shadowColor = col;
      x.shadowBlur = 10;
      x.lineWidth = 3;
      for (let i = 0; i < 9; i++) {
        let px = r(0, 256), py = r(0, 256);
        x.beginPath();
        x.moveTo(px, py);
        for (let j = 0; j < 4; j++) {
          if (j % 2) py += r(-50, 50);
          else px += r(-50, 50);
          x.lineTo(px, py);
        }
        x.stroke();
      }
    });
  } else if (sk.pat === "scales") {
    for (let a = 0; a < 18; a++) for (let q = 0; q < 10; q++) {
      const px = q * 26 + (a % 2 ? 13 : 0), py = a * 14, gg = x.createRadialGradient(px, py, 2, px, py, 15);
      gg.addColorStop(0, sk.acc);
      gg.addColorStop(1, sk.base);
      x.fillStyle = gg;
      x.beginPath();
      x.arc(px, py, 14, 0, 6.3);
      x.fill();
      x.strokeStyle = "#0008";
      x.stroke();
    }
  } else if (sk.pat === "fur") {
    x.globalAlpha = 0.5;
    for (let i = 0; i < 2200; i++) {
      x.strokeStyle = Math.random() < 0.35 ? sk.acc : sk.base;
      x.beginPath();
      const px = r(0, 256), py = r(0, 256);
      x.moveTo(px, py);
      x.lineTo(px + r(-4, 4), py + r(4, 10));
      x.stroke();
    }
    x.globalAlpha = 1;
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  SKC[key] = t;
  return t;
}
function applySkin(m, p) {
  const sk = skinFromPrompt(p), mt = m.material, M2 = THREE.MeshStandardMaterial, mk = (col, em) => new M2({ color: col, roughness: 0.4, metalness: 0.3, emissive: em || 0, emissiveIntensity: em ? 0.8 : 0 }), add = (g, col, x, y, z, rz, em) => {
    const o = new THREE.Mesh(g, mk(col, em));
    o.position.set(x, y, z);
    if (rz) o.rotation.z = rz;
    m.add(o);
    return o;
  };
  mt.map = skinTex(sk);
  mt.color.set(16777215);
  if ("metalness" in mt) {
    mt.metalness = sk.metal;
    mt.roughness = sk.rough;
  }
  if (sk.glow || sk.pat === "circuit") mt.emissiveMap = mt.map;
  mt.needsUpdate = true;
  sk.acs.forEach((a) => {
    if (a === "ears") [-1, 1].forEach((s) => {
      const o = add(new THREE.SphereGeometry(0.28, 12, 12), sk.base, s * 0.4, 1.25, 0, -s * 0.25);
      o.scale.set(1, 2.6, 0.6);
    });
    if (a === "glasses") [-1, 1].forEach((s) => add(new THREE.TorusGeometry(0.2, 0.035, 8, 20), 2236962, s * 0.3, 0.15, 0.95));
    if (a === "bow") [-1, 1].forEach((s) => add(new THREE.ConeGeometry(0.15, 0.3, 8), 3379, s * 0.18, -0.72, 0.9, s * 1.57));
    if (a === "crown") add(new THREE.ConeGeometry(0.5, 0.45, 5), 16765514, 0, 1.15, 0, 0, 11172352);
    if (a === "horns") [-1, 1].forEach((s) => add(new THREE.ConeGeometry(0.14, 0.6, 8), 1380380, s * 0.55, 0.95, 0, -s * 0.4));
    if (a === "visor") add(new THREE.BoxGeometry(1.1, 0.18, 0.2), 1697535, 0, 0.15, 0.95, 0, 1697535);
  });
}
function blob2(a) {
  const m = blob2o(a);
  if (a.skin && a.skin.p) applySkin(m, a.skin.p);
  return m;
}
function visUI() {
  const c = ed;
  return `<label>Estilo gráfico da estação</label><select data-k='gfx' data-gfx='1'>${Object.entries(GFN).map(([k, v]) => `<option value='${k}' ${(c.gfx || "") === k ? "selected" : ""}>${v}</option>`).join("")}</select><label>Aplicar skin em</label><select id='skt'><option value='all'>Todos os avatares</option>${c.cast.map((a) => `<option value='${a.id}'>${esc(a.icon)} ${esc(a.name)}</option>`).join("")}</select>${skinLib(c).map((s, i) => `<div class='ag' style='display:block'><b>${esc(s.n)}</b><br><span class='mu' style='font-size:11px'>${esc(s.p.slice(0, 130))}…</span><br><button data-a='ska' data-i='${i}'>Aplicar</button></div>`).join("")}<button class='g' data-a='skr'>Remover skin do alvo</button><label>Novo estilo (nome)</label><input type='text' id='skn'><label>Prompt do estilo</label><textarea id='skp' placeholder='Ex.: Full body character skin texture, ...'></textarea><button data-a='skn'>+ Adicionar à biblioteca</button>`;
}
M.addEventListener("input", (e) => {
  if (e.target.dataset.gfx && mode === "stage" && cur === ed) applyGfx(ed);
});
M.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]");
  if (!b || !ed) return;
  const a = b.dataset.a;
  if (!["ska", "skr", "skn"].includes(a)) return;
  const tg = () => {
    const v = $("#skt").value;
    return v === "all" ? ed.cast : ed.cast.filter((x) => x.id === v);
  };
  if (a === "ska") {
    const s = skinLib(ed)[+b.dataset.i];
    tg().forEach((x) => x.skin = { n: s.n, p: s.p });
    toast("Skin aplicada: " + s.n);
  } else if (a === "skr") {
    tg().forEach((x) => delete x.skin);
    toast("Skin removida");
  } else {
    const n = $("#skn").value.trim(), p = $("#skp").value.trim();
    if (!n || !p) return toast("Informe nome e prompt do estilo");
    ed.skinLib = (ed.skinLib || []).concat({ id: "u" + Date.now(), n, p });
    toast("Estilo adicionado");
  }
  save();
  if (mode === "stage" && cur === ed) buildStage(cur);
  rEd();
});
renderTray();
function nurbsMini(a, cn) {
  return `<div class='mn'><span class='nbm ${a.style || "nurbs"}' data-v='${a.id}' style='--c:${a.color}' title='${cn ? "Editar visual e comportamento" : ""}'><i>${esc(a.icon)}</i></span><div class='mt' data-t='${a.id}'><b>${esc(a.name)}</b> <span class='mu'>${esc(ROLE[a.role] || a.role)} · ${RN[a.reg]}</span><br>${esc(a.trait)}</div></div>`;
}
function openModal(ch) {
  const m = $("#modal"), cn = can(ch);
  ed = null;
  m.style.display = "block";
  m._ch = ch;
  $("#mb").innerHTML = `<h2>${ch.pub ? "▣" : "🔒"} ${esc(ch.name)}</h2><p class='mu'>${esc(ch.niche)} · ${ch.pub ? "público" : "privado"} · ${esc(ch.owner || "sistema")}</p><p>${ch.sched.map((s) => `<span class='chip'>${DN[s.d]} ${s.h}h</span>`).join("")}</p><div class='mini ${cn ? "edt" : ""}'>${ch.cast.map((a) => nurbsMini(a, cn)).join("")}</div>${cn ? `<p class='mu' style='font-size:11px'>Clique no texto para editar as características e no desenho para editar visual e comportamento por prompt.</p>` : `<p class='mu' style='font-size:11px'>Clique no texto de um avatar para ver os detalhes.</p>`}<div id='pe'></div><div class='row'><button data-a='enter'>Entrar na estação</button><button class='g' data-a='home'>← Voltar ao início</button>${cn ? `<button class='g' data-a='adm'>Admin 3D</button><button class='g' data-a='cfgm'>Configurar</button>` : U && !(ch.team || []).includes(U.u) ? `<button class='g' data-a='req'>Solicitar integração</button>` : ""}<button class='g' data-a='cp'>Copiar link</button></div>`;
}
document.addEventListener("click", (e) => {
  const m = $("#modal");
  if (m.style.display === "block" && !ed && m._ch && !e.target.closest("#modal,#lgn,#msg,#tip,#tb")) hide();
}, true);
M.addEventListener("click", (e) => {
  const v = e.target.closest("[data-v]"), t = e.target.closest("[data-t]"), b = e.target.closest("[data-a]"), ch = M._ch;
  if (b && !ed && ch) {
    const a = b.dataset.a;
    if (a === "home") {
      hide();
      return;
    }
    if (a === "req") {
      if (!U) return loginBox("Entre para solicitar integração");
      if (!ch.req.includes(U.u)) {
        ch.req.push(U.u);
        save();
      }
      toast("Pedido de integração enviado");
      return;
    }
    if (a === "pno") {
      $("#pe").innerHTML = "";
      return;
    }
    if (a === "pap") {
      if (!can(ch)) return denied();
      const x = ch.cast.find((q) => q.id === b.dataset.id), tx = $("#pet").value;
      let L;
      if (b.dataset.w === "v") {
        const p = x.prompt, tr = x.trait, nm = x.name, ic = x.icon;
        L = applyPrompt(x, tx);
        x.prompt = p;
        x.trait = tr;
        x.name = nm;
        x.icon = ic;
        x.vprompt = tx;
      } else L = applyPrompt(x, tx);
      save();
      openModal(ch);
      toast(L.length ? "Aplicado: " + L.join(", ") : "Prompt salvo");
      return;
    }
  }
  if (!ed && ch && (v || t)) {
    if (!can(ch)) return;
    const x = ch.cast.find((q) => q.id === (v || t).dataset[v ? "v" : "t"]);
    if (!x) return;
    $("#pe").innerHTML = `<label>${v ? "Prompt de visual e comportamento de " + esc(x.name) : "Prompt do perfil de " + esc(x.name)}</label><textarea id='pet' style='height:90px'>${esc(v ? x.vprompt || "Estilo cartoon, voz calma, ação: ..." : x.prompt)}</textarea><div class='row'><button data-a='pap' data-w='${v ? "v" : "t"}' data-id='${x.id}'>✨ Aplicar</button><button class='g' data-a='pno'>Cancelar</button></div>`;
    $("#pet").focus();
  }
});
function addTeam(c, u) {
  if (!c.team.includes(u)) c.team.push(u);
  if (!c.cast.some((a) => a.owner === u)) {
    const a = { id: "g" + u, role: "guest", owner: u, name: u, icon: "👤", trait: `Avatar convidado de ${u}, integrante da equipe.`, psy: "Colaborativo e curioso", pitch: +(0.9 + Math.random() * 0.3).toFixed(2), rate: 1, vi: c.cast.length, k: +(1.5 + Math.random() * 3).toFixed(1), color: COL[c.cast.length % 6], reg: "sp", v: "", style: "nurbs", size: 1, act: "Trazer a visão da equipe" };
    a.prompt = gen(a, c);
    c.cast.push(a);
  }
  save();
  if (mode === "stage" && cur === c) buildStage(c);
}
function teamUI() {
  const c = ed;
  return `<p class='mu'>Dono: <b>${esc(c.owner || "sistema")}</b>. Integrantes configuram o canal e seus avatares participam da conversa na mesa.</p>${c.team.map((u) => `<div class='ag'><i>👤</i><div><b>${esc(u)}</b><br><button class='g' data-a='trm' data-u='${esc(u)}'>Remover</button></div></div>`).join("") || "<p class=mu>Sem integrantes.</p>"}<label>Adicionar integrante (usuário)</label><input type='text' id='tu' placeholder='nome de usuário'><button data-a='tadd'>Adicionar</button><label>Pedidos de integração</label>${c.req.map((u) => `<div class='ag'><i>✋</i><div><b>${esc(u)}</b><br><button data-a='tok' data-u='${esc(u)}'>Aprovar</button> <button class='g' data-a='tno' data-u='${esc(u)}'>Recusar</button></div></div>`).join("") || "<p class=mu>Nenhum pedido.</p>"}`;
}
M.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]");
  if (!b || !ed || !U) return;
  if (!(U.role === "root" || U.role === "admin" || ed.owner === U.u)) return;
  const a = b.dataset.a, u = b.dataset.u;
  if (a === "tadd") {
    const n = ($("#tu").value || "").trim().toLowerCase();
    if (!users.some((x) => x.u === n)) return toast("Usuário não encontrado");
    addTeam(ed, n);
    rEd();
  } else if (a === "trm") {
    ed.team = ed.team.filter((x) => x !== u);
    ed.cast = ed.cast.filter((q) => q.owner !== u);
    save();
    if (mode === "stage" && cur === ed) buildStage(cur);
    rEd();
  } else if (a === "tok") {
    ed.req = ed.req.filter((x) => x !== u);
    addTeam(ed, u);
    rEd();
  } else if (a === "tno") {
    ed.req = ed.req.filter((x) => x !== u);
    save();
    rEd();
  }
});
function guestL(ch, n) {
  const g = ch.cast.filter((a) => a.role === "guest"), G = g[n % g.length], hs = ch.cast.filter((a) => a.role === "host" || a.role === "cohost"), H = hs[ch.lead || 0], C = hs[1 - (ch.lead || 0)], D = ch.cast.find((a) => a.role === "doctor"), w = (a) => R(REG[a.reg] || REG.sp);
  return [{ w: H, k: "say", t: G.owner ? `Chegou à mesa o avatar convidado ${G.name}, da equipe de ${G.owner}! ${w(H)}, fica à vontade.` : `Na mesa, ${G.name}, convidado(a) especialista em ${G.area || "nosso tema"}. Seja bem-vindo(a).` }, { w: G, k: "say", t: `${w(G)}, valeu pelo convite! Eu sou ${G.name}. ${G.act}.` }, { w: C, k: "say", to: G, t: `${w(C)}! ${G.name}, o que você acha de ${topicNow(ch)}? Pode falar, a doutora não morde.` }, { w: G, k: "say", t: `Eu trago a visão da equipe: ${R(["começar simples e testar", "ouvir quem vive o assunto", "juntar dados e histórias reais"])}.` }, { w: D, k: "say", to: G, t: `${w(D)}, concordo em parte, ${G.name}. Vamos aprofundar isso juntos.` }];
}
function openAv(i) {
  if (!can(cur)) return denied();
  ed = cur;
  tab = 1;
  edAv = i;
  const m = $("#modal");
  m.style.display = "block";
  m._ch = cur;
  rEd();
}
function blob2o(a) {
  const st = a.style || "nurbs", col = a.color, k = a.k, S = THREE.MeshStandardMaterial;
  let g, mat, wire = 0.16;
  if (st === "lowpoly") {
    g = new THREE.IcosahedronGeometry(1, 1);
    mat = new S({ color: col, flatShading: true, roughness: 0.8, emissive: col, emissiveIntensity: 0.25 });
    wire = 0;
  } else if (st === "cartoon" || st === "manga") {
    g = new THREE.SphereGeometry(1, 18, 14);
    mat = new THREE.MeshToonMaterial({ color: st === "manga" ? 16053492 : col, emissive: col, emissiveIntensity: 0.25 });
    wire = st === "manga" ? 0.35 : 0;
  } else if (st === "abstract") {
    g = new THREE.TorusKnotGeometry(0.7, 0.28, 72, 10);
    mat = new S({ color: col, emissive: col, emissiveIntensity: 0.25, metalness: 0.7, roughness: 0.25 });
    wire = 0.3;
  } else if (st === "pixel") {
    g = new THREE.BoxGeometry(1.5, 1.5, 1.5, 4, 4, 4);
    mat = new S({ color: col, flatShading: true, emissive: col, emissiveIntensity: 0.25 });
    wire = 0.3;
  } else {
    g = new THREE.IcosahedronGeometry(1, 3);
    mat = new S({ color: col, emissive: col, emissiveIntensity: 0.25, roughness: 0.35, metalness: 0.2 });
  }
  const m = new THREE.Mesh(g, mat);
  if (wire) m.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: st === "manga" ? 0 : 16777215, wireframe: true, transparent: true, opacity: wire })));
  if (st === "cartoon" || st === "manga") {
    const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 1118481, side: THREE.BackSide }));
    o.scale.setScalar(1.08);
    m.add(o);
  }
  if (st === "lowpoly") [-1, 1].forEach((s) => {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.8, 4), mat);
    c.position.set(s * 1.05, 0.25, 0);
    c.rotation.z = -s * 1.25;
    m.add(c);
  });
  m.userData = { o: g.attributes.position.array.slice(), k, e: 0 };
  return m;
}
function actL(ch, it) {
  const a = ch.cast.find((x) => x.id === it.to) || ch.cast[0], c = (r) => ch.cast.find((x) => x.role === r), w = (x) => R(REG[x.reg] || REG.sp), T = topicNow(ch), N = ch.niche, H = c("host");
  const th = {
    host: [{ w: a, k: "say", t: `${w(a)}, recapitulando até aqui: estamos falando de ${T}, e o ponto é ir fundo sem perder o bom humor. Bora pro próximo passo!` }],
    cohost: [{ w: a, k: "say", t: `${w(a)}! Stand-up relâmpago: ${R(JK(T, N))}` }, { w: a, k: "say", t: R(JK(T, N)) }],
    composer: [{ w: a, k: "think", t: `Improvisando vinheta com o clima de ${T}.` }, { w: a, k: "music", to: H, t: "♪ Improviso do compositor", seed: T + Math.random(), jg: `${T}, em notas e em cores!` }],
    doctor: [{ w: a, k: "calc", t: `Selecionando a dica educativa do dia sobre ${T}.` }, { w: a, k: "say", t: `${w(a)}, dica do dia: informação boa, hábito pequeno e constância. Em caso de dúvida pessoal de saúde, procure um profissional.` }],
    platform: [{ w: a, k: "msg", to: H, t: `Ranking de interesse: 1º ${T}, 2º ${N}, 3º perguntas dos ouvintes.` }, { w: a, k: "say", t: `${w(a)}, o ranking tá no painel, e o povo adora exemplo prático.` }],
    musician: [{ w: a, k: "music", to: H, t: "♪ Solo de beat", seed: "solo" + Math.random(), jg: "Solo de beat! Solo de beat!" }]
  }[a.role] || [];
  return [{ w: a, k: "think", t: `Ação personalizada: ${a.act}.` }, ...th, { w: H, k: "say", t: R(RX) }];
}
function parseCards(t) {
  t = t.trim();
  const out = [], push = (f, b, pro, con) => {
    f = String(f || "").trim();
    if (f) out.push({ f: f.slice(0, 200), b: String(b || "").slice(0, 400), pro: String(pro || "").slice(0, 300), con: String(con || "").slice(0, 300) });
  };
  try {
    const j = JSON.parse(t), arr = Array.isArray(j) ? j : j.cards || j.flashcards || j.notes || j.items || j.topics || j.debates || j.temas || [];
    arr.forEach((x) => typeof x === "string" ? push(x) : Array.isArray(x) ? push(x[0], x[1], x[1], x[2]) : push(x.front || x.term || x.question || x.q || x.pergunta || x.topic || x.tema || x.title || x.name, x.back || x.definition || x.answer || x.a || x.resposta || x.description, x.pro || x.pros || x.favor || x.for, x.con || x.cons || x.contra || x.against));
    return out.slice(0, 300);
  } catch (e) {
  }
  t.split(/\r?\n/).forEach((l) => {
    l = l.trim();
    if (!l || l[0] === "#") return;
    const m = l.match(/^(?:Q|P|Pergunta|Tema)\s*[:\-]\s*(.+?)\s*(?:\||;|\t)\s*(?:A|R|Resposta)?\s*[:\-]?\s*(.+)$/i);
    let p;
    if (m) p = [m[1], m[2]];
    else {
      const s = l.includes("	") ? "	" : l.includes("|") ? "|" : l.includes(";") ? ";" : l.includes(",") && l.indexOf(",") < 80 ? "," : null;
      p = s ? l.split(s).map((x) => x.replace(/^"|"$/g, "").trim()) : [l];
    }
    push(p[0], p[1], p[1], p[2]);
  });
  return out.slice(0, 300);
}
function impUI() {
  const c = ed;
  return `<p class='mu'>Importe flashcards (Anki .txt, Quizlet, CSV, JSON, Markdown Q:/A:) ou temas de debate exportados por outros apps. Cada linha vira um item; separadores aceitos: tab, | , ; ou vírgula. Para debate: tema | a favor | contra.</p><label>Tipo</label><select id='itp'><option value='cards'>Flashcards</option><option value='deb'>Temas de debate</option></select><textarea id='itx' style='height:100px' placeholder='Cole aqui ou escolha um arquivo'></textarea><input type='file' id='ifl' accept='.txt,.csv,.tsv,.json,.md'><div class='row'><button data-a='imp2'>Importar</button><button class='g' data-a='exp'>Exportar JSON</button><button class='g' data-a='clr'>Limpar listas</button></div><p class='mu'>${c.cards.length} flashcards · ${c.deb.length} temas de debate. Eles entram na programação ao vivo.</p>`;
}
M.addEventListener("change", async (e) => {
  if (e.target.id === "ifl") {
    const f = e.target.files[0];
    if (f) $("#itx").value = await f.text();
  }
});
M.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]");
  if (!b || !ed) return;
  const a = b.dataset.a, i = +b.dataset.i;
  if (a === "gp") {
    ed.cast[i].prompt = gen(ed.cast[i], ed);
    edAv = i;
    rEd();
  } else if (a === "th") {
    themeCast(ed.cast, ed.niche);
    ed.cast.forEach((x) => x.prompt = gen(x, ed));
    if (mode === "stage" && cur === ed) buildStage(cur);
    save();
    toast("Elenco adaptado ao tema");
    rEd();
  } else if (a === "imp2") {
    const L = parseCards($("#itx").value);
    ed[$("#itp").value].push(...L);
    save();
    toast(L.length + " itens importados");
    rEd();
  } else if (a === "exp") copy(JSON.stringify({ cards: ed.cards, debates: ed.deb }), b);
  else if (a === "clr") {
    ed.cards = [];
    ed.deb = [];
    save();
    rEd();
  }
});
function flash(ch, n) {
  const c = (r) => ch.cast.find((x) => x.role === r), hs = ch.cast.filter((a) => a.role === "host" || a.role === "cohost"), H = hs[ch.lead || 0], C = hs[1 - (ch.lead || 0)], D = c("doctor"), w = (a) => R(REG[a.reg] || REG.sp), k = ch.cards[(n >> 1) % ch.cards.length];
  return [{ w: H, k: "say", t: `Hora do flashcard! ${w(H)}, presta atenção: ${k.f}` }, { w: C, k: "say", t: `${w(C)}! ${R(["Deixa eu chutar... é a B! Ou será a C?", "Eu sei, eu sei! Quer dizer, eu sabia ontem.", "Passo a vez pra doutora antes que eu passe vergonha."])}` }, { w: D, k: "say", t: k.b ? `${w(D)}, a resposta é: ${k.b}` : `${w(D)}, boa pergunta pra gente aprofundar juntos.` }, { w: H, k: "say", t: R(RX) }];
}
function debate(ch, n) {
  const c = (r) => ch.cast.find((x) => x.role === r), hs = ch.cast.filter((a) => a.role === "host" || a.role === "cohost"), H = hs[ch.lead || 0], C = hs[1 - (ch.lead || 0)], D = c("doctor"), P = c("platform"), w = (a) => R(REG[a.reg] || REG.sp), d = ch.deb[n % ch.deb.length];
  return [{ w: H, k: "say", t: `Debate do dia: ${d.f}. ${C.name} defende e ${D.name} questiona. Valendo!` }, { w: C, k: "say", t: `${w(C)}! Eu defendo que sim. ${d.pro || "O assunto merece uma chance, e eu sou um otimista profissional."}` }, { w: D, k: "say", t: `${w(D)}, respeito, mas discordo. ${d.con || "Falta evidência, e entusiasmo não substitui dados."}` }, { w: C, k: "say", t: `${w(C)}, ${R(JK(d.f, ch.niche))}` }, { w: H, k: "say", t: `Pra aprofundar: onde os dois lados concordam? Nexus, como tá a enquete?` }, { w: P, k: "msg", to: H, t: `Enquete da plataforma: ${40 + Math.random() * 30 | 0}% a favor de “${d.f}”.` }, { w: H, k: "say", t: R(RX) }];
}
function route() {
  const m = location.hash.slice(1).match(/^(live|admin)-(.+)$/);
  if (!m) return home();
  const ch = chans.find((c) => c.id === m[2]);
  if (!ch) {
    home();
    alert("Canal não encontrado neste navegador.");
    return;
  }
  openStage(ch, m[1] === "admin" && can(ch));
}
addEventListener("hashchange", route);
try {
  speechSynthesis.getVoices();
  speechSynthesis.onvoiceschanged = () => {
  };
} catch (e) {
}
route();
loop();
