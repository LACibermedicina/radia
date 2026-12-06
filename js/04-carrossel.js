/* carrossel de cartões e detalhe */
function buildHomeOld() {
  const n = chans.length, Rr = Math.max(300, n * 38);
  $("#ring").innerHTML = chans.map((c, i) => `<div class="cd" data-id="${esc(c.id)}" style="--a:${i * 360 / n}deg;--R:${Rr}px;border-color:${c.color}"><b>${c.pub ? "📻" : "🔒"} ${esc(c.name)}</b><span class="mu">${esc(c.niche)}</span><div class="ic">${c.cast.map((a) => `<span data-ai="${a.id}" data-ch="${esc(c.id)}" title="Editar ${esc(a.name)}">${a.icon}</span>`).join(" ")}</div><span class="mu">${c.cast.slice(0, 3).map((a) => esc(a.name)).join(", ")}…</span></div>`).join("");
}
$("#ring").onclick = (e) => {
  if (e.target.closest("[data-ai]")) return;
  const d = e.target.closest(".cd");
  if (d) openModal(chans.find((c) => c.id === d.dataset.id));
};
function home() {
  document.body.dataset.gfx = "";
  TR.wins = {};
  setTimeout(renderTray, 0);
  stop();
  mode = "home";
  cur = null;
  hide();
  clearLabels();
  cv.style.display = "none";
  $("#car").style.display = "block";
  $("#ask").style.display = "none";
  {
    const dk = $("#dock");
    if (dk) dk.style.display = "none";
  }
  $("#top").style.display = "none";
  $("#panel").style.display = "none";
  $("#prompt").style.display = "block";
  buildHome();
}
function openModalOld(ch) {
  const m = $("#modal");
  m.style.display = "block";
  ed = null;
  $("#mb").innerHTML = `<h2>${ch.pub ? "📻" : "🔒"} ${esc(ch.name)}</h2><p class="mu">${esc(ch.niche)} · ${ch.pub ? "público" : "privado: só por link"}</p><p>${ch.sched.map((s) => `<span class="chip">${DN[s.d]} ${s.h}h</span>`).join("")}</p>
  ${ch.cast.map((a) => `<div class="ag"><i data-ai="${a.id}" style="cursor:pointer" title="Editar avatar">${a.icon}</i><div><b>${esc(a.name)}</b> <span class="mu">${a.role} · ${RN[a.reg]}</span><br>${esc(a.trait)}<br><span class="mu">Perfil: ${esc(a.psy)}</span></div></div>`).join("")}
  <div class="row"><button data-a="enter">Entrar na estação</button><button class="g" data-a="adm">Admin 3D</button><button class="g" data-a="cfgm">Configurar</button><button class="g" data-a="cp">Copiar link</button><button class="g" data-a="close">Fechar</button></div>`;
  m._ch = ch;
}
