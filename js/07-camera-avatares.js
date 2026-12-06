/* câmera orbital, estilos de avatar, ações, importação */
const STY = { nurbs: "Orgânico NURBS", lowpoly: "Aventura low-poly", cartoon: "Cartoon", manga: "Mangá P&B", abstract: "Abstrato", pixel: "Pixel / voxel" };
let edAv = 0, ob = false, pdist = 0, ct = 0;
const orb = { az: 0, pl: 1, d: 9.5, t: null }, ptr = /* @__PURE__ */ new Map(), cl = (v, a, b) => Math.max(a, Math.min(b, v));
function applyOrb() {
  camT.set(Math.sin(orb.az) * Math.sin(orb.pl) * orb.d, Math.cos(orb.pl) * orb.d, Math.cos(orb.az) * Math.sin(orb.pl) * orb.d);
}
cv.addEventListener("pointerdown", (e) => {
  if (mode !== "stage") return;
  ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (!pd) {
    ob = true;
    cv.setPointerCapture(e.pointerId);
  }
  if (ptr.size == 2) {
    const [a, b] = [...ptr.values()];
    pdist = Math.hypot(a[0] - b[0], a[1] - b[1]);
  }
});
cv.addEventListener("pointermove", (e) => {
  if (!ptr.has(e.pointerId)) return;
  const o = ptr.get(e.pointerId);
  ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (pd || !ob) return;
  nf = Date.now();
  if (ptr.size == 2) {
    const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    orb.d = cl(orb.d * pdist / (d || 1), 4, 16);
    pdist = d;
  } else {
    orb.az -= (e.clientX - o[0]) * 8e-3;
    orb.pl = cl(orb.pl - (e.clientY - o[1]) * 6e-3, 0.2, 1.45);
  }
});
const upp = (e) => {
  ptr.delete(e.pointerId);
  if (!ptr.size) ob = false;
};
cv.addEventListener("pointerup", upp);
cv.addEventListener("pointercancel", upp);
cv.addEventListener("wheel", (e) => {
  if (mode !== "stage") return;
  e.preventDefault();
  nf = Date.now();
  orb.d = cl(orb.d * (1 + e.deltaY * 12e-4), 4, 16);
}, { passive: false });
cv.addEventListener("click", (e) => {
  if (mode !== "stage" || !cur) return;
  setP(e);
  const L = Object.values(A), h = ray.intersectObjects(L.map((a2) => a2.m), true)[0];
  if (!h) return;
  let o = h.object;
  while (o && !L.some((a2) => a2.m === o)) o = o.parent;
  const a = L.find((x) => x.m === o);
  if (!a) return;
  if (e.detail === 1 && Date.now() - dragT > 300 && Date.now() - nf > 300) openMsg(a.a.id);
  if (e.detail === 2) ct = setTimeout(() => {
    Q.push({ type: "act", to: a.a.id, text: a.a.act });
    a.m.userData.e = 1.6;
    toast("Ação de " + a.a.name + ": " + a.a.act);
  }, 380);
  if (e.detail >= 3) {
    clearTimeout(ct);
    openAv(cur.cast.indexOf(a.a));
  }
});
let tblM = null, rec = null;
cv.addEventListener("click", (e) => {
  if (mode !== "stage" || e.detail !== 1 || !tblM || Date.now() - nf < 300) return;
  setP(e);
  if (ray.intersectObjects(Object.values(A).map((a) => a.m), true)[0]) return;
  if (askSp && ray.intersectObject(askSp)[0]) {
    toggleAsk();
    return;
  }
  if (ray.intersectObject(tblM)[0]) openMsg("all");
});
function openMsg(to) {
  if (!cur) return;
  let m = $("#msg");
  if (!m) {
    m = document.createElement("div");
    m.id = "msg";
    m.className = "card";
    m.style.cssText = "left:50%;top:120px;transform:translateX(-50%);width:min(340px,92vw);z-index:12";
    document.body.appendChild(m);
    m.innerHTML = `<div class='hd'><b id='mtt'></b><span><button class='g' data-m>–</button> <button class='g' id='mx'>✕</button></span></div><textarea id='mt' placeholder='Digite ou fale sua mensagem'></textarea><label><input type='checkbox' id='mauto' checked> enviar ao terminar de falar</label><div class='row'><button id='mmic'>🎤 Falar</button><button data-s='ask'>Enviar</button><button class='g' data-s='music'>🎵 Música</button><button class='g' data-s='topic'>🎯 Tema</button><button class='g' data-s='act'>⚡ Ação</button></div>`;
    m.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.id === "mx") {
        stopRec();
        m.remove();
        return;
      }
      if (b.id === "mmic") return rec ? stopRec() : startRec();
      if (b.dataset.s) sendMsg(b.dataset.s);
    };
  }
  m.dataset.to = to;
  $("#mtt").textContent = "💬 " + (to === "all" ? "Mesa toda" : (cur.cast.find((a) => a.id === to) || {}).name);
  $("#mt").value = "";
  $("#mt").focus();
}
function sendMsg(k) {
  const m = $("#msg");
  if (!m || !cur) return;
  const t = $("#mt").value.trim();
  if (!t && k !== "act") return toast("Escreva ou fale algo");
  $("#to").value = m.dataset.to;
  $("#qt").value = t;
  document.querySelector(`#ask [data-q=${k}]`).click();
  $("#mt").value = "";
}
function startRec() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return toast("Reconhecimento de voz indisponível neste navegador. Digite a mensagem.");
  try {
    speechSynthesis.pause();
  } catch (e) {
  }
  let fin = "";
  rec = new SR();
  rec.lang = { pt: "pt-BR", es: "es-ES", en: "en-US", zh: "zh-CN", gn: "es-PY" }[LANG] || "pt-BR";
  rec.interimResults = true;
  rec.continuous = false;
  rec.onresult = (e) => {
    let s = "";
    for (const r of e.results) s += r[0].transcript;
    const mt = $("#mt");
    if (mt) mt.value = s;
    fin = s;
  };
  rec.onerror = (e) => toast("Voz: " + (e.error === "not-allowed" ? "permita o microfone ou digite" : e.error));
  rec.onend = () => {
    rec = null;
    const mc = $("#mmic");
    if (mc) mc.textContent = "🎤 Falar";
    try {
      speechSynthesis.resume();
    } catch (e) {
    }
    const ma = $("#mauto");
    if (fin.trim() && ma && ma.checked) sendMsg("ask");
  };
  try {
    rec.start();
    $("#mmic").textContent = "⏹ Parar";
  } catch (e) {
    rec = null;
    toast("Não foi possível iniciar o microfone");
  }
}
function stopRec() {
  if (rec) try {
    rec.stop();
  } catch (e) {
  }
}
const STI = { nurbs: "🌀", lowpoly: "🗡️", cartoon: "🎨", manga: "📖", abstract: "🔷", pixel: "🟦" };
function renderDock(ch) {
  renderTray();
  beat();
  let d = $("#dock");
  if (!d) {
    d = document.createElement("div");
    d.id = "dock";
    d.className = "card";
    d.style.cssText = "left:10px;top:84px;padding:6px;display:flex;flex-direction:column;gap:4px;z-index:6";
    document.body.appendChild(d);
    d.onclick = (e) => {
      const b = e.target.closest("button");
      if (b && cur) openAv(+b.dataset.i);
    };
  }
  d.style.display = "none";
  d.innerHTML = ch.cast.map((a, i) => `<button class='g' title='Editar ${esc(a.name)}' data-i='${i}' style='font-size:22px;padding:2px 8px'>${esc(a.icon)}</button>`).join("");
}
function editAv(ch, id) {
  if (!can(ch)) return denied();
  ed = ch;
  tab = 1;
  edAv = Math.max(0, ch.cast.findIndex((a) => a.id === id));
  const m = $("#modal");
  m.style.display = "block";
  m._ch = ch;
  rEd();
}
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-ai],.lb[data-i]");
  if (!t) return;
  if (t.dataset.ai) {
    const ch = chans.find((c) => c.id === t.dataset.ch) || cur || $("#modal")._ch;
    if (ch) editAv(ch, t.dataset.ai);
  } else if (cur) openAv(+t.dataset.i);
});
function applyPrompt(a, t) {
  const L = [], s = t.toLowerCase();
  const m = t.match(/(?:[Vv]oc[eê] [eé]|[Cc]hama(?:d[oa])?(?:-se)?|[Nn]ome[:\s])\s+([A-ZÀ-Ú][\wÀ-ú.\-]*(?:\s+[A-ZÀ-Ú][\wÀ-ú.\-]*){0,2})/);
  if (m) {
    a.name = m[1].trim();
    L.push("nome");
  }
  const em = t.match(/\p{Extended_Pictographic}/u);
  if (em) {
    a.icon = em[0];
    L.push("ícone");
  }
  const rg = [[/paulist|são paulo|sampa/, "sp"], [/nordest|baian|pernambuc|cearens|arretad/, "ne"], [/ga[uú]ch|sulist|tchê/, "rs"], [/mineir|minas/, "mg"], [/carioc|rio de janeiro/, "rj"]].find((x) => x[0].test(s));
  if (rg) {
    a.reg = rg[1];
    L.push("sotaque");
  }
  const st = [[/zelda|aventura|low.?poly|medieval|fantasia/, "lowpoly"], [/cartoon|desenho animado|animad/, "cartoon"], [/mang[aá]|anime/, "manga"], [/abstrat/, "abstract"], [/pixel|voxel|8.?bit|retr[oô]/, "pixel"], [/org[aâ]nic|nurbs/, "nurbs"]].find((x) => x[0].test(s));
  if (st) {
    a.style = st[1];
    L.push("estilo");
  }
  if (/grave/.test(s)) {
    a.pitch = 0.75;
    L.push("voz grave");
  } else if (/aguda|fina/.test(s)) {
    a.pitch = 1.25;
    L.push("voz aguda");
  }
  if (/r[aá]pid|agitad|empolgad|el[eé]tric/.test(s)) {
    a.rate = 1.2;
    L.push("ritmo rápido");
  } else if (/calm|lent|pausad|sereno/.test(s)) {
    a.rate = 0.88;
    L.push("ritmo calmo");
  }
  const ac = t.match(/a[cç][aã]o\s*[:\-]\s*([^.\n]+)/i);
  if (ac) {
    a.act = ac[1].trim();
    L.push("ação");
  }
  a.trait = t.split(/[.!?]\s/)[0].slice(0, 160);
  a.prompt = t;
  return L;
}
function avUI() {
  const c = ed, a = c.cast[edAv], V = voices(), k = `cast.${edAv}`;
  return `<div class='row' style='margin:0 0 8px'>${c.cast.map((x, j) => `<button class='g ${j == edAv ? "on" : ""}' style='font-size:22px;padding:2px 8px' title='${esc(x.name)}' data-a='av' data-i='${j}'>${esc(x.icon)}</button>`).join("")}</div><b>${esc(a.icon)} ${esc(a.name)}</b> <span class='mu'>${a.role} · ${RN[a.reg]}</span>
 <label>Prompt: descreva quem é o avatar (nome, personalidade, sotaque, humor, voz, estilo visual, “ação: ...”)</label><textarea id='avp' style='height:130px' data-k='${k}.prompt'>${esc(a.prompt)}</textarea>
 <div class='row'><button data-a='apl'>✨ Aplicar prompt</button><button class='g' data-a='gp' data-i='${edAv}'>↻ Modelo do tema</button><button class='g' data-a='ou' data-i='${edAv}'>▶ Ouvir</button></div>
 <label>Estilo visual</label><div class='row' style='margin:0 0 6px'>${Object.entries(STY).map(([s, v]) => `<button class='g ${a.style == s ? "on" : ""}' style='font-size:20px;padding:2px 8px' title='${v}' data-a='sty' data-v='${s}'>${STI[s]}</button>`).join("")}</div>
 <label>Voz</label><select data-k='${k}.v'><option value=''>Automática</option>${V.map((v) => `<option ${a.v == v.name ? "selected" : ""}>${esc(v.name)}</option>`).join("")}</select>${F(`${k}.act`, a.act, "Ação (duplo clique no avatar abre a mensagem; use ⚡ para executar)")}
 <details><summary class='mu'>Ajustes finos</summary>${F(`${k}.name`, a.name, "Nome")}${F(`${k}.icon`, a.icon, "Ícone (emoji)")}<label>Sotaque</label><select data-k='${k}.reg'>${Object.keys(RN).map((r) => `<option value='${r}' ${a.reg == r ? "selected" : ""}>${RN[r]}</option>`).join("")}</select><label>Tom</label><input type='range' min='.6' max='1.5' step='.05' value='${a.pitch}' data-k='${k}.pitch'><label>Ritmo</label><input type='range' min='.7' max='1.4' step='.05' value='${a.rate}' data-k='${k}.rate'><label>Tamanho</label><input type='range' min='.6' max='1.4' step='.05' value='${a.size}' data-k='${k}.size'><label>Cor</label> <input type='color' value='${a.color}' data-k='${k}.color'></details>`;
}
M.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]");
  if (!b || !ed) return;
  const a = b.dataset.a;
  if (a === "av") {
    edAv = +b.dataset.i;
    rEd();
  } else if (a === "sty") {
    ed.cast[edAv].style = b.dataset.v;
    save();
    if (mode === "stage" && cur === ed) buildStage(cur);
    rEd();
  } else if (a === "apl") {
    const L = applyPrompt(ed.cast[edAv], $("#avp").value);
    save();
    if (mode === "stage" && cur === ed) buildStage(cur);
    rEd();
    toast(L.length ? "Aplicado: " + L.join(", ") : "Prompt salvo");
  }
});
function shade(h, f) {
  const n = parseInt(h.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255, m = (x) => Math.max(0, Math.min(255, Math.round(f > 0 ? x + (255 - x) * f : x * (1 + f))));
  return "#" + [m(r), m(g), m(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
function vox(a, c) {
  const s = a.color;
  return `<span class='vxc' data-ai='${a.id}' data-ch='${esc(c.id)}' title='Editar ${esc(a.name)}'><svg viewBox='0 0 40 44'><path d='M20 2 38 12 20 22 2 12Z' fill='${shade(s, 0.35)}'/><path d='M2 12 20 22 20 42 2 32Z' fill='${s}'/><path d='M38 12 20 22 20 42 38 32Z' fill='${shade(s, -0.35)}'/></svg><i>${a.icon}</i></span>`;
}
function buildHome() {
  const L = chans.filter((c) => c.pub || can(c)), n = L.length, Rr = Math.max(310, n * 40);
  $("#ring").innerHTML = L.map((c, i) => nb(i, n, c, L) + `<div class='cd' data-id='${esc(c.id)}' style='--a:${i * 360 / n}deg;--R:${Rr}px;--cc:${c.color}'><b>${c.pub ? "▣" : "🔒"} ${esc(c.name)}</b><span class='mu'>${esc(c.niche)}</span><div class='vg'>${c.cast.map((a) => vox(a, c)).join("")}</div><div class='eq'>${[0, 1, 2, 3, 4].map((k) => `<span style='animation-delay:${k * 0.15}s'></span>`).join("")}<small>${c.cast.length} agentes</small></div></div>`).join("");
}
function nb(i, n, c, L) {
  const R = Math.max(310, n * 40);
  if (i === 0) $("#ring").style.setProperty("--R", R + "px");
  return (i === 0 ? lines(R, n) : "") + `<i class='nb' style='--a:${(i + 0.5) * 360 / n}deg;--R:${R}px;--c1:${c.color};--c2:${L[(i + 1) % n].color}'></i>`;
}
const ROLE = { host: "Apresentador(a)", cohost: "Co-apresentador", composer: "Compositor", doctor: "Especialista em medicina", platform: "Plataforma parceira", musician: "Músico", guest: "Convidado da equipe" };
const tipHtml = (a) => `<div style='border-left:4px solid ${a.color};padding-left:8px'><b style='font-size:14px'>${esc(a.icon)} ${esc(a.name)}</b><br><span class='mu'>${esc(ROLE[a.role] || a.role)} · ${RN[a.reg]} · ${esc(STY[a.style] || a.style)}</span></div><p style='margin:6px 0'>${esc(a.trait)}</p><span class='mu'>Perfil:</span> ${esc(a.psy)}<br><span class='mu'>Ação:</span> ${esc(a.act)}<br><span class='mu'>Voz:</span> ${esc(a.v || "automática")} · tom ${(+a.pitch).toFixed(2)} · ritmo ${(+a.rate).toFixed(2)}<br><span class='mu' style='font-size:11px'>Clique para editar o perfil</span>`;
function placeTip(x, y) {
  const t = $("#tip");
  t.style.left = Math.min(x + 16, innerWidth - 285) + "px";
  t.style.top = Math.min(y + 16, innerHeight - 190) + "px";
}
function showTip(h, x, y) {
  let t = $("#tip");
  if (!t) {
    t = document.createElement("div");
    t.id = "tip";
    document.body.appendChild(t);
  }
  t.innerHTML = h;
  t.style.display = "block";
  placeTip(x, y);
}
function hideTip() {
  const t = $("#tip");
  if (t) t.style.display = "none";
}
const TS = "[data-ai],.lb[data-i],#dock button";
document.addEventListener("mouseover", (e) => {
  const t = e.target.closest(TS);
  if (!t) return;
  let a;
  if (t.dataset.ai) {
    const ch = chans.find((c) => c.id === t.dataset.ch) || cur || $("#modal")._ch;
    a = ch && ch.cast.find((x) => x.id === t.dataset.ai);
  } else if (cur) a = cur.cast[+t.dataset.i];
  if (a) showTip(tipHtml(a), e.clientX, e.clientY);
});
document.addEventListener("mousemove", (e) => {
  const t = $("#tip");
  if (t && t.style.display === "block") placeTip(e.clientX, e.clientY);
});
document.addEventListener("mouseout", (e) => {
  if (e.target.closest(TS)) hideTip();
});
cv.addEventListener("pointermove", (e) => {
  if (mode !== "stage" || pd || e.buttons) return;
  setP(e);
  const L = Object.values(A), h = ray.intersectObjects(L.map((a2) => a2.m), true)[0];
  let o = h && h.object;
  while (o && !L.some((a2) => a2.m === o)) o = o.parent;
  const a = o && L.find((x) => x.m === o);
  if (a) {
    showTip(tipHtml(a.a), e.clientX, e.clientY);
    cv.style.cursor = "pointer";
    a.m.userData.e = Math.max(a.m.userData.e, 0.45);
  } else if (askSp && ray.intersectObject(askSp)[0]) {
    showTip("<b>💬 Interagir</b><br>Perguntas, pedidos de música e temas", e.clientX, e.clientY);
    cv.style.cursor = "pointer";
  } else {
    hideTip();
    cv.style.cursor = "grab";
  }
});
cv.addEventListener("pointerleave", hideTip);
