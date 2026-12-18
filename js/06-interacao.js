/* interação: painéis, avatares, perguntas, pedidos, soltar conteúdo */
const Q = [];
let nf = 0, dg = null, pd = null;
function toast(t) {
  const d = document.createElement("div");
  d.className = "card";
  d.style.cssText = "left:50%;top:80px;transform:translateX(-50%);padding:6px 12px;z-index:20";
  d.textContent = t;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 2400);
}
function setupAsk(ch) {
  $("#ask").style.display = "none";
  $("#to").innerHTML = '<option value="all">Todos</option>' + ch.cast.map((a) => `<option value="${a.id}">${esc(a.icon + " " + a.name)}</option>`).join("");
  // Anotações pessoais ficam só neste navegador (antes iam para a estação e eram vistas por todos).
  const nk = "radia_notes_" + ch.id;
  let mine = null;
  try {
    mine = localStorage.getItem(nk);
  } catch (_) {
  }
  $("#nt").value = mine ?? "";
  $("#nt").oninput = (e) => {
    try {
      localStorage.setItem(nk, e.target.value);
    } catch (_) {
    }
  };
}
document.addEventListener("pointerdown", (e) => {
  const h = e.target.closest(".hd");
  if (!h || e.target.closest("button")) return;
  const el = h.parentElement, r = el.getBoundingClientRect();
  el.style.transform = "none";
  el.style.left = r.left + "px";
  el.style.top = r.top + "px";
  el.style.right = el.style.bottom = "auto";
  dg = { el, dx: e.clientX - r.left, dy: e.clientY - r.top };
});
addEventListener("pointermove", (e) => {
  if (dg) {
    dg.el.style.left = Math.max(0, Math.min(innerWidth - 60, e.clientX - dg.dx)) + "px";
    dg.el.style.top = Math.max(0, Math.min(innerHeight - 40, e.clientY - dg.dy)) + "px";
  }
});
addEventListener("pointerup", () => dg = null);
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-m]");
  if (b) minimizeWin(b.closest(".card"));
});
const ray = new THREE.Raycaster(), pm = new THREE.Vector2(), setP = (e) => {
  pm.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1);
  ray.setFromCamera(pm, cam);
};
cv.style.touchAction = "none";
cv.addEventListener("pointerdown", (e) => {
  if (mode !== "stage") return;
  setP(e);
  const L = Object.values(A), h = ray.intersectObjects(L.map((a2) => a2.m), true)[0];
  if (!h) return;
  let o = h.object;
  while (o && !L.some((a2) => a2.m === o)) o = o.parent;
  const a = L.find((x) => x.m === o);
  if (a) {
    pd = { a, mv: 0 };
    cv.setPointerCapture(e.pointerId);
  }
});
cv.addEventListener("pointermove", (e) => {
  if (!pd) return;
  setP(e);
  const p = new THREE.Vector3();
  if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -pd.a.m.position.y), p)) {
    const r = Math.hypot(p.x, p.z), k = r > 5.5 ? 5.5 / r : 1;
    pd.a.m.position.x = pd.a.c.position.x = p.x * k;
    pd.a.m.position.z = pd.a.c.position.z = p.z * k;
    pd.mv = 1;
    nf = Date.now();
    dragT = nf;
  }
});
cv.addEventListener("pointerup", () => {
  if (!pd) return;
  const a = pd.a.a;
  if (pd.mv) {
    a.px = pd.a.m.position.x;
    a.pz = pd.a.m.position.z;
    save();
  } else {
    $("#to").value = a.id;
  }
  pd = null;
});
function reply(ch, it) {
  const c = (r) => ch.cast.find((x) => x.role === r), M = c("composer"), D = c("doctor"), P = c("platform"), B = c("musician"), C = c("cohost"), N = ch.niche, q = it.text, w = (a) => R(REG[a.reg] || REG.sp), hs = ch.cast.filter((a) => a.role === "host" || a.role === "cohost"), HH = hs[ch.lead || 0] || c("host");
  if (it.type === "act") return actL(ch, it);
  if (it.type === "music") return [{ w: HH, k: "say", t: `Pedido musical do ouvinte: “${q}”. Maestro ${M.name}, dá pra atender?` }, { w: M, k: "think", t: `Compondo vinheta inspirada em “${q}”.` }, { w: M, k: "say", t: `${w(M)}, dá sim. Vou de uma melodia curtinha, com o clima de ${q}.` }, { w: B, k: "music", to: M, t: `♪ Pedido: “${q}”`, seed: q, jg: `${q}! ${q}! Pedido do ouvinte!` }, { w: C, k: "say", t: `${w(C)}! ${R(RX)}` }];
  if (it.type === "topic") {
    St.T = q;
    St.tc = 2;
    return [{ w: HH, k: "say", t: `Mudança de rota! O ouvinte quer falar de ${q}. ${w(HH)}, bora aprofundar!` }, { w: C, k: "say", t: `${w(C)}! ${R(JK(q, N))}` }];
  }
  const ans = (a) => a.role === "doctor" ? [{ w: a, k: "calc", to: HH, t: `Ponderando evidências sobre “${q}”: confiança ${(0.7 + Math.random() * 0.2).toFixed(2)}.` }, { w: a, k: "say", t: `${w(a)}, de forma educativa: sobre “${q}”, procure fontes confiáveis e, se for algo pessoal de saúde, converse com um profissional.` }] : a.role === "platform" ? [{ w: a, k: "msg", to: HH, t: `Pergunta registrada: “${q}”. ${20 + Math.random() * 60 | 0}% dos ouvintes têm dúvida parecida.` }, { w: a, k: "say", t: `${w(a)}, pelos dados da plataforma, esse assunto tá em alta. Vale aprofundar.` }] : a.role === "cohost" ? [{ w: a, k: "say", t: `${w(a)}! Sobre “${q}”, eu opino com a maior convicção e a menor base científica. ${R(JK(q, N))}` }] : a.role === "composer" ? [{ w: a, k: "think", t: `Procurando um clima musical para “${q}”.` }, { w: a, k: "say", t: `${w(a)}, pra essa pergunta eu botaria uma trilha de pulso suave, pra ideia pousar.` }] : [{ w: a, k: "say", t: `${w(a)}! Respondo no ritmo: “${q}” combina com compasso quebrado e muito groove.` }];
  if (it.to && it.to !== "all") {
    const a = ch.cast.find((x) => x.id === it.to) || D;
    return [{ w: HH, k: "say", to: a, t: `Pergunta do ouvinte pra ${a.name}: “${q}”.` }, ...ans(a), { w: HH, k: "say", t: R(RX) }];
  }
  return [{ w: HH, k: "say", t: `Chegou pergunta do ouvinte pra mesa toda: “${q}”. Vamos passar a palavra!` }, ...[D, C, P, M].flatMap(ans), { w: HH, k: "say", t: `Valeu, pessoal! ${R(RX)}` }];
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-q]");
  if (!b || !cur) return;
  const k = b.dataset.q;
  if (k === "note") {
    if (!can(cur)) return denied();
    const v = $("#nt").value.trim();
    if (v) {
      cur.src.notes = ((cur.src.notes || "") + "\n" + v).trim();
      save();
    }
    return toast("Anotações adicionadas ao repertório");
  }
  const t = $("#qt").value.trim();
  if (!t && k !== "act") return $("#qt").focus();
  $("#qt").value = "";
  const to = $("#to").value;
  if (U && U.limits && U.limits.muted && !["root", "admin"].includes(U.role)) {
    logAct("interação bloqueada", k + ": " + t);
    return toast("Sua interação está limitada pelo root");
  }
  Q.push({ type: k, to, text: t, u: U ? U.u : "participante" });
  logAct("interação: " + k, t);
  const who = to === "all" ? "todos" : (cur.cast.find((a) => a.id === to) || {}).name, lab = { ask: "pergunta", hand: "✋ mão levantada", music: "pedido de música", topic: "novo tema", act: "ação do avatar" }[k];
  (isAdmin ? $("#evl") : $("#tr")).insertAdjacentHTML("afterbegin", `<p class="ev"><b>🙋 Você</b> <span class="mu">${lab} → ${esc(who)}</span><br>${esc(t)}</p>`);
  toast("Enviado: entra assim que o apresentador terminar a fala");
});
addEventListener("dragover", (e) => e.preventDefault());
addEventListener("drop", async (e) => {
  e.preventDefault();
  const c = cur || ed;
  if (!c) return toast("Abra uma estação para soltar conteúdo");
  if (!can(c)) return denied();
  const dt = e.dataTransfer;
  let n = 0;
  for (const f of [...dt.files]) {
    if (/^text|json|markdown/.test(f.type) || /\.(txt|md|csv)$/i.test(f.name)) {
      c.src.notes = ((c.src.notes || "") + "\n" + (await f.text()).slice(0, 4e3)).trim();
      n++;
    }
  }
  const t = (dt.getData("text/uri-list") || dt.getData("text/plain") || "").trim();
  if (t && !dt.files.length) {
    if (/^https?:\/\//i.test(t)) c.src.links = ((c.src.links || "") + "\n" + t).trim();
    else c.src.notes = ((c.src.notes || "") + "\n" + t.slice(0, 2e3)).trim();
    n++;
  }
  save();
  toast(n ? "Conteúdo adicionado ao repertório" : "Nada aproveitável foi solto");
});
