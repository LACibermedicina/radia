/* 3D: estúdio com mesa e microfone */
const cv = $("#cv"), rd = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true });
rd.setPixelRatio(Math.min(devicePixelRatio, 2));
const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 100), camT = new THREE.Vector3(0, 4.5, 9), look = new THREE.Vector3(), lookT = new THREE.Vector3();
const sc = new THREE.Scene();
sc.add(new THREE.AmbientLight(16777215, 0.7));
const pl = new THREE.PointLight(16777215, 1.3);
pl.position.set(3, 7, 5);
sc.add(pl);
function resize() {
  rd.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();
function blob(col, k) {
  const g = new THREE.IcosahedronGeometry(1, 3), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.25, roughness: 0.35, metalness: 0.2 }));
  m.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 16777215, wireframe: true, transparent: true, opacity: 0.16 })));
  m.userData = { o: g.attributes.position.array.slice(), k, e: 0 };
  return m;
}
function morph(m, t) {
  const p = m.geometry.attributes.position, { o, k, e } = m.userData;
  for (let i = 0; i < p.count; i++) {
    const x = o[i * 3], y = o[i * 3 + 1], z = o[i * 3 + 2], d = 1 + 0.1 * Math.sin(x * k + t * 1.3) * Math.cos(y * k - t) + 0.2 * e * Math.sin(z * k * 2 + t * 9);
    p.setXYZ(i, x * d, y * d, z * d);
  }
  p.needsUpdate = true;
  m.geometry.computeVertexNormals();
}
function sprite(txt) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d");
  x.font = "96px serif";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(txt, 64, 70);
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true }));
}
let mode = "home", stg = new THREE.Group(), labels = [], cur = null, A = {}, beam, isAdmin = false;
sc.add(stg);
const KI = { think: "💭 pensando", calc: "🧮 calculando", msg: "✉️ mensagem", say: "🗣️ falando", music: "🎵 vinheta", ad: "📢 comercial" }, KC = { think: 10980346, calc: 16436245, msg: 6333946, say: 3003583, music: 16020150, ad: 16752412 };
function clearLabels() {
  labels.forEach((l) => l.el.remove());
  labels = [];
}
function mkLabel(o, t, i) {
  const el = document.createElement("div");
  el.className = "lb";
  if (i != null) {
    el.dataset.i = i;
    el.style.pointerEvents = "auto";
    el.style.cursor = "pointer";
    el.title = "Clique para editar o avatar";
  }
  el.textContent = t;
  $("#lbs").appendChild(el);
  const l = { el, o };
  labels.push(l);
  return l;
}
function buildStage(ch) {
  renderDock(ch);
  clearLabels();
  stg.clear();
  A = {};
  if (isDaily(ch)) return buildDaily(ch); // sala de reunião dAIly
  const n = ch.cast.length;
  const tb = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.18, 48), new THREE.MeshStandardMaterial({ color: 7031343, roughness: 0.6 }));
  tb.position.y = -0.5;
  stg.add(tb);
  tblM = tb;
  const ms = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.7, 12), new THREE.MeshStandardMaterial({ color: 2236962 }));
  ms.position.y = -0.1;
  stg.add(ms);
  const mh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 16), new THREE.MeshStandardMaterial({ color: 13421772, metalness: 0.6 }));
  mh.position.y = 0.3;
  stg.add(mh);
  {
    const sp = iconSprite("chat");
    sp.position.set(0, 1.15, 0);
    sp.scale.set(0.95, 0.95, 1);
    stg.add(sp);
    askSp = sp;
  }
  ch.cast.forEach((a, i) => {
    const m = blob2(a), ang = i / n * Math.PI * 2;
    m.position.set(a.px ?? Math.cos(ang) * 3.3, 0.3, a.pz ?? Math.sin(ang) * 3.3);
    m.scale.setScalar(0.8 * (a.size || 1));
    m.userData.by = 0.3;
    const ic = sprite(a.icon);
    ic.scale.set(1.2, 1.2, 1);
    m.add(ic);
    stg.add(m);
    const ch2 = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.12, 8, 24), new THREE.MeshStandardMaterial({ color: 3355443 }));
    ch2.rotation.x = Math.PI / 2;
    ch2.position.set(m.position.x, -0.8, m.position.z);
    stg.add(ch2);
    A[a.id] = { m, a, c: ch2, l: mkLabel(m, a.icon + " " + a.name, i) };
  });
  beam = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 16777215, transparent: true, opacity: 0 }));
  stg.add(beam);
  applyGfx(ch);
}
const clk = new THREE.Clock(), V3 = new THREE.Vector3();
function loop() {
  requestAnimationFrame(loop);
  if (mode !== "stage") return;
  const t = clk.getElapsedTime();
  Object.values(A).forEach((a) => {
    const u = a.m.userData;
    u.e *= 0.985;
    a.m.material.emissiveIntensity = 0.25 + 0.9 * u.e;
    a.m.position.y = u.by + 0.12 * Math.sin(t * 1.6 + u.k) + 0.25 * u.e * Math.abs(Math.sin(t * 8));
    a.m.lookAt(0, a.m.position.y, 0);
    morph(a.m, t);
  });
  beam.material.opacity *= 0.97;
  if (orb.t != null && Date.now() - nf > 15e3) {
    let d = (orb.t - orb.az) % (2 * Math.PI);
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    orb.az += d * 0.02;
  }
  applyOrb();
  cam.position.lerp(camT, 0.07);
  look.lerp(lookT, 0.06);
  cam.lookAt(look);
  rd.render(sc, cam);
  labels.forEach((l) => {
    l.o.getWorldPosition(V3);
    V3.y += 1.4;
    V3.project(cam);
    l.el.style.display = V3.z > 1 ? "none" : "block";
    l.el.style.left = (V3.x * 0.5 + 0.5) * innerWidth + "px";
    l.el.style.top = (-V3.y * 0.5 + 0.5) * innerHeight + "px";
  });
}
function onEv(e) {
  if (mode !== "stage" || !cur || e.ch !== cur.id) return;
  const s = A[e.a];
  if (!s) return;
  s.m.userData.e = 1;
  s.m.material.emissive.setHex(KC[e.k]);
  s.l.el.textContent = s.a.icon + " " + s.a.name + " · " + KI[e.k];
  if (/Rá rá|rir|Eita|Ai, ai/.test(e.t)) Object.values(A).forEach((a) => a.m.userData.e = Math.max(a.m.userData.e, 0.7));
  if (e.to && A[e.to]) {
    beam.geometry.setFromPoints([s.m.position, A[e.to].m.position]);
    beam.material.color.setHex(KC[e.k]);
    beam.material.opacity = 1;
  }
  if (!isAdmin && Date.now() - nf > 15e3 && (e.k === "say" || e.k === "ad")) {
    orb.t = Math.atan2(s.m.position.x, s.m.position.z) + Math.PI;
  }
  if (isAdmin) {
    $("#evl").insertAdjacentHTML("afterbegin", `<div class="ev k-${e.k}"><b>${esc(s.a.name)}</b> <span class="mu">${KI[e.k]}${e.to && A[e.to] ? " → " + esc(A[e.to].a.name) : ""}</span><br>${esc(e.t)}</div>`);
    const c = document.getElementById("ag-" + e.a);
    if (c) c.querySelector(".s").textContent = KI[e.k] + ": " + e.t;
    if ($("#evl").children.length > 60) $("#evl").lastChild.remove();
  } else if (e.k === "say" || e.k === "ad") {
    $("#cap").innerHTML = `<b>${esc(s.a.icon + " " + s.a.name)}</b> ${esc(e.t)}`;
    $("#tr").insertAdjacentHTML("afterbegin", `<p><b style="color:${s.a.color}">${esc(s.a.name)}</b> ${esc(e.t)}</p>`);
  } else if (e.k === "music") $("#tr").insertAdjacentHTML("afterbegin", `<p class="mu">${esc(e.t)}</p>`);
}
Bus.l.push(onEv);
const shareUrl = (id) => location.href.split("#")[0] + "#live-" + id, copy = (u, b) => (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => b.textContent = "Copiado ✓", () => prompt("Copie:", u));
function openStage(ch, admin) {
  cur = ch;
  isAdmin = admin;
  mode = "stage";
  cv.style.display = "block";
  $("#car").style.display = "none";
  $("#prompt").style.display = "none";
  hide();
  buildStage(ch);
  $("#top").style.display = "flex";
  $("#tt").textContent = ch.name;
  $("#sw").textContent = admin ? "Ver estúdio" : "Admin 3D";
  $("#sw").onclick = () => location.hash = (admin ? "live-" : "admin-") + ch.id;
  $("#lnk").onclick = (e) => copy(shareUrl(ch.id), e.target);
  $("#cfg").onclick = () => openEditor(ch);
  $("#cfg").style.display = can(ch) ? "" : "none";
  $("#snd").style.display = admin ? "none" : "";
  $("#snd").onclick = () => {
    $("#snd").style.display = "none";
    start(ch, true);
  };
  orb.az = 0;
  orb.pl = 1;
  orb.d = 9.5;
  orb.t = null;
  lookT.set(0, 0, 0);
  $("#panel").style.display = "block";
  const p = $("#pb");
  setupAsk(ch);
  if (admin) {
    p.innerHTML = `<b>Admin canônico 3D</b> <span class="mu">pensamento, cálculo e mensagem em tempo real</span><div style="margin:8px 0">${ch.cast.map((a) => `<div class="ag" id="ag-${a.id}"><i data-ai="${a.id}" style="cursor:pointer" title="Editar avatar">${a.icon}</i><div><b>${esc(a.name)}</b> <span class="mu">${a.role} · ${RN[a.reg]}</span><div class="s mu">ocioso</div></div></div>`).join("")}</div><div id="evl"></div>`;
    start(ch, false);
  } else {
    const td = (/* @__PURE__ */ new Date()).getDay();
    p.innerHTML = `<div id="cap" style="font-size:16px;min-height:64px"><span class="mu">Toque em “Entrar no ar” para ouvir a mesa do podcast.</span></div><div>${ch.sched.map((s) => `<span class="chip ${s.d === td ? "on" : ""}">${DN[s.d]} ${s.h}h</span>`).join("")}</div><p class="mu">Agora: ${esc(topicNow(ch))}</p><div id="tr"></div>`;
    start(ch, false);
  }
  stageKind(ch); // textos e botões conforme o perfil (radIA ou dAIly)
}
function hide() {
  $("#modal").style.display = "none";
}
