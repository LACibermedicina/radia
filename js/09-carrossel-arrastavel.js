/* carrossel arrastável e prompt móvel */
let rot = 0, rvel = 0, rdrag = null, dragMoved = false, tiltA = -14, rlast = performance.now();
(function rl(t) {
  requestAnimationFrame(rl);
  const dt = Math.min(0.05, (t - rlast) / 1e3);
  rlast = t;
  if (mode !== "home") return;
  const ring = $("#ring");
  if (!rdrag) {
    const idle = ring.matches(":hover") ? 0 : -7.8;
    rvel += (idle - rvel) * Math.min(1, dt * 2.5);
    rot += rvel * dt;
  }
  ring.style.transform = `rotateY(${rot}deg)`;
  $("#tilt").style.transform = `rotateX(${tiltA}deg)`;
})(performance.now());
addEventListener("pointerdown", (e) => {
  if (mode !== "home") return;
  dragMoved = false;
  if (e.target.closest("#prompt,#modal,#lgn,#tb,#tip,button,input,textarea,select")) return;
  rdrag = { x: e.clientX, y: e.clientY, t: performance.now(), mv: 0, free: !!e.target.closest(".rl") };
});
addEventListener("pointermove", (e) => {
  if (!rdrag) return;
  const dx = e.clientX - rdrag.x, now = performance.now(), dt = Math.max(1, now - rdrag.t) / 1e3;
  rdrag.mv += Math.abs(dx);
  if (rdrag.mv > 6) dragMoved = true;
  rot += dx * 0.35;
  rvel = cl(dx * 0.35 / dt, -500, 500);
  if (rdrag.free) {
    const dy = e.clientY - rdrag.y;
    tiltA = cl(tiltA - dy * 0.3, -85, 85);
  }
  rdrag.x = e.clientX;
  rdrag.y = e.clientY;
  rdrag.t = now;
});
const endRd = () => {
  rdrag = null;
};
addEventListener("pointerup", endRd);
addEventListener("pointercancel", endRd);
document.addEventListener("click", (e) => {
  if (dragMoved && mode === "home") {
    e.stopPropagation();
    e.preventDefault();
    dragMoved = false;
  }
}, true);
function followPrompt() {
  const r = $("#prompt").getBoundingClientRect(), c = $("#car");
  c.style.left = r.left + r.width / 2 + "px";
  c.style.top = r.top + r.height / 2 + "px";
}
$("#prompt").addEventListener("pointerdown", (e) => {
  if (e.target.closest("textarea,input,button,label")) return;
  const el = $("#prompt"), r = el.getBoundingClientRect();
  el.style.transform = "none";
  el.style.left = r.left + "px";
  el.style.top = r.top + "px";
  dg = { el, dx: e.clientX - r.left, dy: e.clientY - r.top };
  e.stopPropagation();
});
$("#prompt").addEventListener("dblclick", (e) => {
  if (e.target.closest("textarea,input,button,label")) return;
  const el = $("#prompt");
  el.style.left = "50%";
  el.style.top = "50%";
  el.style.transform = "translate(-50%,-50%)";
});
document.addEventListener("dblclick", (e) => {
  if (mode === "home" && e.target.closest(".rl")) tiltA = -14;
});
function lines(R, n) {
  const S = 2 * R + 40, h = S / 2, g = (id) => `<linearGradient id='rg${id}' gradientUnits='userSpaceOnUse' x1='0' y1='0' x2='${S}' y2='${S}'><stop offset='0' stop-color='#ff5a36'/><stop offset='.25' stop-color='#facc15'/><stop offset='.5' stop-color='#2dd4bf'/><stop offset='.75' stop-color='#60a5fa'/><stop offset='1' stop-color='#f472b6'/><animateTransform attributeName='gradientTransform' type='rotate' from='0 ${h} ${h}' to='360 ${h} ${h}' dur='${6 + id * 2}s' repeatCount='indefinite'/></linearGradient>`;
  const circ = (id, dur) => `<circle cx='${h}' cy='${h}' r='${R}' fill='none' stroke='transparent' stroke-width='22' pointer-events='stroke'/><circle cx='${h}' cy='${h}' r='${R}' fill='none' stroke='url(#rg${id})' stroke-width='6' stroke-linecap='round' stroke-dasharray='70 26' pointer-events='none'><animate attributeName='stroke-dashoffset' from='0' to='${dur > 0 ? -96 : 96}' dur='${Math.abs(dur)}s' repeatCount='indefinite'/><animate attributeName='stroke-width' values='4;11;4' dur='2.4s' repeatCount='indefinite'/><animate attributeName='opacity' values='.45;.95;.45' dur='2.4s' repeatCount='indefinite'/></circle>`;
  const sv = (id, dy, body) => `<svg class='rl' width='${S}' height='${S}' viewBox='0 0 ${S} ${S}' style='left:-${h}px;top:-${h}px;transform:rotateX(90deg) translateZ(${dy}px)'><defs>${g(id)}</defs>${body}</svg>`;
  let sp = "";
  for (let i = 0; i < n; i++) {
    const a = i * Math.PI * 2 / n, x = h + R * Math.sin(a), y = h + R * Math.cos(a);
    sp += `<line x1='${h}' y1='${h}' x2='${x}' y2='${y}' stroke='transparent' stroke-width='22' pointer-events='stroke'/><line x1='${h}' y1='${h}' x2='${x}' y2='${y}' stroke='url(#rg3)' stroke-width='3' stroke-dasharray='16 22' pointer-events='none'><animate attributeName='stroke-dashoffset' from='76' to='0' dur='1.6s' repeatCount='indefinite'/><animate attributeName='opacity' values='.3;1;.3' dur='1.8s' begin='${(i * 0.25).toFixed(2)}s' repeatCount='indefinite'/></line>`;
  }
  return sv(1, 34, circ(1, 3)) + sv(2, -34, circ(2, -3.4)) + sv(3, 0, sp);
}
const qa = (s) => esc(s).replace(/'/g, "&#39;");
function showAvInfo(ch, id) {
  const a = ch.cast.find((x) => x.id === id), pe = $("#pe");
  if (!a || !pe) return;
  if (can(ch)) pe.innerHTML = `<label>Nome</label><input type='text' data-f='name' value='${qa(a.name)}'><label>Característica</label><textarea data-f='trait' style='height:60px'>${esc(a.trait)}</textarea><label>Perfil psicológico</label><input type='text' data-f='psy' value='${qa(a.psy)}'><label>Sotaque</label><select data-f='reg'>${Object.keys(RN).map((k) => `<option value='${k}' ${a.reg == k ? "selected" : ""}>${RN[k]}</option>`).join("")}</select><label>Ação personalizada</label><input type='text' data-f='act' value='${qa(a.act)}'><label>Prompt do perfil (se alterado, ✨ extrai estilo, voz e ação)</label><textarea data-f='prompt' style='height:80px'>${esc(a.prompt)}</textarea><div class='row'><button data-a='pcs' data-id='${a.id}'>✨ Salvar</button><button class='g' data-a='pno'>Cancelar</button></div>`;
  else pe.innerHTML = `<div style='border-left:4px solid ${a.color};padding-left:8px'><b style='font-size:14px'>${esc(a.icon)} ${esc(a.name)}</b><br><span class='mu'>${esc(ROLE[a.role] || a.role)} · ${RN[a.reg]} · ${esc(STY[a.style] || a.style)}${a.owner ? " · equipe de " + esc(a.owner) : ""}</span></div><p style='margin:6px 0'>${esc(a.trait)}</p><span class='mu'>Perfil:</span> ${esc(a.psy)}<br><span class='mu'>Ação:</span> ${esc(a.act)}<br><span class='mu'>Voz:</span> ${esc(a.v || "automática")} · tom ${(+a.pitch).toFixed(2)} · ritmo ${(+a.rate).toFixed(2)}<div class='row'><button class='g' data-a='pno'>Fechar detalhes</button></div>`;
  if (pe.scrollIntoView) pe.scrollIntoView({ block: "nearest" });
}
M.addEventListener("click", (e) => {
  const t = e.target.closest("[data-t]");
  if (!t || ed || !M._ch) return;
  e.stopPropagation();
  showAvInfo(M._ch, t.dataset.t);
}, true);
M.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a=pcs]");
  if (!b) return;
  const ch = M._ch;
  if (!ch || ed) return;
  if (!can(ch)) return denied();
  const x = ch.cast.find((q) => q.id === b.dataset.id);
  if (!x) return;
  const g = (k) => $("#pe").querySelector("[data-f=" + k + "]").value, old = x.prompt, pr = g("prompt");
  x.name = g("name").trim() || x.name;
  x.trait = g("trait");
  x.psy = g("psy");
  x.reg = g("reg");
  x.act = g("act");
  let L = [];
  if (pr !== old) L = applyPrompt(x, pr);
  else x.prompt = pr;
  save();
  openModal(ch);
  toast(L.length ? "Aplicado: " + L.join(", ") : "Características salvas");
});
function resetAll() {
  ["#prompt", "#panel", "#ask", "#modal"].forEach((s) => {
    const e = $(s);
    if (e) {
      ["left", "top", "right", "bottom", "transform"].forEach((p) => e.style[p] = "");
      e.classList.remove("min");
    }
  });
  const tr_ = $("#tray");
  if (tr_) {
    ["left", "top", "right", "bottom", "transform"].forEach((p) => tr_.style[p] = "");
  }
  TR.mini = false;
  TR.pos = null;
  saveTR();
  Object.keys(TR.wins).forEach(restoreWin);
  const c = $("#car");
  c.style.left = "";
  c.style.top = "";
  rot = 0;
  rvel = 0;
  tiltA = -14;
  orb.az = 0;
  orb.pl = 1;
  orb.d = 9.5;
  orb.t = null;
  if (cur) {
    cur.cast.forEach((a) => {
      delete a.px;
      delete a.pz;
    });
    save();
    if (mode === "stage") buildStage(cur);
  }
  toast("Layout restaurado");
}
