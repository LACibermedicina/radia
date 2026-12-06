/* painel Interagir sob demanda e tradução por IA (sample) */
var askSp = null, dragT = 0, SMP = null, TC = {}, TQ = /* @__PURE__ */ new Set(), tqt = 0, smpBad = 0;
const LN = { en: "English", es: "español", gn: "guaraní paraguaio (avañe’ẽ)", zh: "chinês simplificado (中文)" };
try {
  TC = JSON.parse(localStorage.getItem("radia_tc") || "{}");
} catch (e) {
}
(async () => {
  try {
    if (window.claude && window.claude.use) SMP = await window.claude.use("sample");
  } catch (e) {
  }
})();
function toggleAsk() {
  const a = $("#ask");
  a.style.display = a.style.display === "block" ? "none" : "block";
}
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-cl]")) $("#ask").style.display = "none";
});
async function trBatch(arr) {
  const L = LANG;
  if (L === "pt" || !SMP || Date.now() < smpBad || !arr.length) return arr;
  const need = [...new Set(arr.map((s) => s.trim()).filter((s) => s && TC[L + "|" + s] === void 0))];
  if (need.length) {
    try {
      const out = await SMP.json(`Traduza cada item do array JSON abaixo do português do Brasil para ${LN[L]}. Mantenha o tom de rádio descontraído, o humor, os nomes próprios (como Luna, Theo, Nexus) e as aspas. Responda SOMENTE com um array JSON de strings, com exatamente ${need.length} itens, na mesma ordem.
${JSON.stringify(need)}`, { modelTier: "quick" });
      if (Array.isArray(out) && out.length === need.length) {
        need.forEach((s, i) => {
          TC[L + "|" + s] = String(out[i]);
        });
        try {
          const ks = Object.keys(TC);
          if (ks.length > 3e3) ks.slice(0, ks.length - 3e3).forEach((k) => delete TC[k]);
          localStorage.setItem("radia_tc", JSON.stringify(TC));
        } catch (e) {
        }
      } else smpBad = Date.now() + 15e3;
    } catch (e) {
      smpBad = Date.now() + (e && e.code === "rate_limited" ? 6e4 : 15e3);
    }
  }
  return arr.map((s) => TC[L + "|" + s.trim()] || s);
}
function enqueue(k) {
  if (!SMP || TQ.has(k) || Date.now() < smpBad) return;
  TQ.add(k);
  clearTimeout(tqt);
  tqt = setTimeout(flushTQ, 500);
}
async function flushTQ() {
  const arr = [...TQ].slice(0, 40);
  arr.forEach((k) => TQ.delete(k));
  await trBatch(arr);
  if (TQ.size) tqt = setTimeout(flushTQ, 300);
  relang();
  renderTray();
}
function needTr(n, o) {
  const k = o.trim(), d = DICT[k];
  if (!k || k.length < 3 || k.length > 300 || !/[A-Za-zÀ-ú]/.test(k) || TC[LANG + "|" + k] !== void 0 || d && d[LI[LANG]]) return;
  const p = n.parentElement;
  if (!p || p.closest("textarea,script,style,.lb,#tr,#cap,#evl,.ev,.s,#tip,.vxc,#tray,#tpop,.tclk")) return;
  enqueue(k);
}
function trSeg(ls) {
  if (LANG === "pt" || !SMP || Date.now() < smpBad) return;
  [ls.slice(0, 4), ls.slice(4)].forEach((p) => {
    const it = [];
    p.forEach((L) => {
      if (L.t) it.push({ L, f: "t", s: L.t });
      if (L.jg) it.push({ L, f: "jg", s: L.jg });
    });
    if (!it.length) return;
    const pr = trBatch(it.map((x) => x.s)).then((out) => {
      it.forEach((x, i) => {
        x.L["x_" + x.f] = out[i];
      });
    });
    p.forEach((L) => L.tp = pr);
  });
}
function prep(ls, ch) {
  for (let i = ls.length - 1; i >= 0; i--) {
    const L = ls[i];
    if (!L.t) continue;
    const c = conduct(L.w, ch, L.t);
    if (c === null) ls.splice(i, 1);
    else L.t = c;
  }
  trSeg(ls);
}
