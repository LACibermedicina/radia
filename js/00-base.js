const $ = (s) => document.querySelector(s), R = (a) => a[Math.random() * a.length | 0], sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const COL = ["#ff5a36", "#2dd4bf", "#a78bfa", "#facc15", "#60a5fa", "#f472b6"], DAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"], DN = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const REG = { sp: ["Mano", "Meu", "Bora", "Tá ligado"], ne: ["Oxente", "Visse", "Arretado", "Eita, bicho"], rs: ["Bah", "Tchê", "Barbaridade", "Tri legal"], mg: ["Uai", "Sô", "Trem bão", "Nossa senhora"], rj: ["Mermão", "Caraca", "Maneiro", "Fala sério"] };
const RN = { sp: "São Paulo", ne: "Nordeste", rs: "Gaúcho", mg: "Mineiro", rj: "Carioca" };
const defAds = (n) => [{ n: "Café do Zé", t: "o cafezinho que acorda até ouvinte dormindo no ônibus. Peça o seu!" }, { n: "Mercado Bom Preço", t: `tudo pra quem curte ${n}: ofertas toda semana, vem pra cá!` }];
let chans = [];
try {
  chans = JSON.parse(localStorage.getItem("radia") || "[]");
} catch (e) {
}
const save = () => {
  try {
    localStorage.setItem("radia", JSON.stringify(chans));
  } catch (e) {
  }
  try {
    dbPush();
  } catch (e) {
  }
  try {
    logChanges();
  } catch (e) {
  }
};
const RG0 = { host: "sp", cohost: "ne", composer: "rs", doctor: "mg", platform: "rj", musician: "ne" };
const ACT = { host: "Resumir o bloco e passar a palavra com energia", cohost: "Soltar um stand-up relâmpago no tema", composer: "Improvisar uma vinheta com o clima da conversa", doctor: "Dar a dica educativa do dia", platform: "Mostrar o ranking de dados da plataforma", musician: "Mandar um solo de beat" };
const TH = [[/jog|game|e-?sport|gamer/i, ["Pixel", "Glitch", "Maestro Chiptune", "Dra. Health-Bar", "Server-01", "Joystick"], ["🎮", "🕹️", "🎼", "🩺", "🛰️", "🥁"], "pixel"], [/futebol|esporte|copa|torcida/i, ["Narradora Bia", "Resenha Theo", "Maestro Torcida", "Dra. Fisio", "Placar Hub", "Bateria Samba"], ["⚽", "📣", "🎺", "🩺", "📊", "🥁"], "cartoon"], [/cozinh|gastron|receita|culin|comida/i, ["Chef Luna", "Theo Tempero", "Maestro Sabor", "Dra. Nutri", "Mercado Hub", "Beat Panela"], ["👩‍🍳", "🧑‍🍳", "🎻", "🥗", "🛒", "🥁"], "cartoon"], [/tecnolog|intelig|program|ciber|rob[oô]|(^| )ia( |$)/i, ["Luna Bot", "Theo Byte", "Maestro Algoritmo", "Dra. Neural", "Nexus API", "Beat-Loop"], ["🤖", "👾", "🎹", "🧠", "🔌", "🥁"], "abstract"], [/mang[aá]|anime|otaku/i, ["Luna-sensei", "Theo-kun", "Maestro Sakura", "Dra. Hana", "Nexus-san", "Beat Taiko"], ["🌸", "😆", "🎼", "🩺", "🔗", "🥁"], "manga"], [/aventura|fantasia|rpg|lenda|medieval/i, ["Narradora Aurora", "Theo Bardo", "Maestro Menestrel", "Dra. Herbalista", "Nexus Oráculo", "Beat Tambor"], ["🗡️", "📜", "🪕", "🌿", "🔮", "🥁"], "lowpoly"], [/m[uú]sica|banda|rock|samba|sertanej|funk/i, ["Luna FM", "Theo Riff", "Maestro Fusa", "Dra. Voz", "Nexus Stream", "Beat-9"], ["🎤", "🎸", "🎼", "🩺", "📡", "🥁"], "cartoon"]];
function themeCast(cast, niche) {
  const t = TH.find((x) => x[0].test(niche));
  if (!t) return;
  cast.slice(0, 6).forEach((a, i) => {
    a.name = t[1][i];
    a.icon = t[2][i];
    a.style = t[3];
  });
}
function gen(a, c) {
  return `Você é ${a.name}, ${a.role} da ${c.name} (tema: ${c.niche}). ${a.trait} Perfil psicológico: ${a.psy}. Fale em português do Brasil com sotaque ${RN[a.reg] || ""}, com reações humanas e humor. Estilo visual: ${a.style || "nurbs"}.`;
}
function fix(c) {
  c.src = c.src || { links: "", themes: "", notes: "" };
  c.ads = c.ads || defAds(c.niche);
  c.cards = c.cards || [];
  c.deb = c.deb || [];
  c.owner = c.owner || "";
  c.team = c.team || [];
  c.req = c.req || [];
  delete c.mynotes; // anotações pessoais não pertencem à estação
  c.cast.forEach((a) => {
    a.reg = a.reg || RG0[a.role] || "sp";
    a.v = a.v || "";
    a.style = a.style || "nurbs";
    a.size = a.size || 1;
    a.act = a.act || ACT[a.role];
    a.prompt = a.prompt || gen(a, c);
  });
  return c;
}
function mk(p, pub) {
  if (typeof KIND !== "undefined" && KIND === "daily") return mkDaily(p, pub); // sala de reunião dAIly
  const m = p.match(/sobre\s+(.+?)(?:[,.]|\s+(?:com|seg|toda|ter|qua|qui|sex|aos)\b|$)/i);
  const niche = (m ? m[1] : p.split(/[,.]/)[0]).trim().slice(0, 42) || "cultura digital";
  let id = norm(niche.split(" ").find((w) => w.length > 3) || "live") || "live", b = id, i = 1;
  while (chans.some((c) => c.id === id)) id = b + ++i;
  if (!pub) id += "-" + Math.random().toString(36).slice(2, 8);
  const low = norm(p);
  let days = [1, 2, 3, 4, 5];
  const rg = low.match(/(dom|seg|ter|qua|qui|sex|sab)a(dom|seg|ter|qua|qui|sex|sab)/);
  if (rg) {
    days = [];
    for (let k = DAYS.indexOf(rg[1]); ; k = (k + 1) % 7) {
      days.push(k);
      if (DAYS[k] === rg[2]) break;
    }
  } else {
    const f = DAYS.map((d, k) => low.includes(d) ? k : -1).filter((k) => k >= 0);
    if (f.length) days = f;
  }
  const h = +((p.match(/(\d{1,2})\s*h/) || [])[1] || 9), tp = ["Abertura e notícias", "Entrevista especial", "Laboratório musical", "Bate-papo aberto", "Fronteiras: o que vem aí"];
  const A = (role, name, icon, trait, psy, pitch, rate, k, color, x) => ({ id: "a" + k, role, name, icon, trait, psy, pitch, rate, vi: 0, k, color, reg: RG0[role], v: "", ...x });
  const cast = [
    A("host", "Luna", "🎙️", "Apresentadora carismática, curiosa e rápida; abre espaço e costura o roteiro.", "Extroversão alta, empatia alta", 1.08, 1.02, 2.1, COL[0]),
    A("cohost", "Theo", "😎", "Co-apresentador piadista e provocador; faz a pergunta que o ouvinte faria.", "Abertura alta, humor afiliativo", 0.9, 1.05, 3.3, COL[1]),
    A("composer", "Maestro Íris", "🎼", "Agente compositor; transforma o tema em vinhetas.", "Introvertido criativo, perfeccionista", 0.75, 0.95, 1.6, COL[2]),
    A("doctor", "Dra. Vega", "🩺", "Especialista em medicina; didática, cautelosa, cita limites.", "Consciência alta, calma", 1, 0.97, 2.6, COL[3]),
    A("platform", "Nexus", "🔗", "Representante de plataforma parceira e locutor dos comerciais.", "Analítico, entusiasmo contido", 0.95, 1.1, 4, COL[4], { plat: R(["Nexus Hub", "OpenÁgora", "MedLink AI"]) }),
    A("musician", "Beat-9", "🥁", "Músico agente; ritmo, loops e improviso.", "Impulsivo lúdico, busca de novidade", 1.2, 1.15, 5, COL[5])
  ];
  cast.forEach((a, i2) => a.vi = i2);
  themeCast(cast, niche);
  return fix({ id, kind: "radia", central: niche, name: "radIA " + niche.split(" ").slice(0, 2).join(" "), niche, pub, prompt: p, color: COL[chans.length % 6], sched: days.map((d, k) => ({ d, h, t: tp[k % 5] + " · " + niche })), cast, lead: 0 });
}
// Com tema central definido, todos discutem só ele; sem tema central, segue o quadro do dia.
const topicNow = (c) => c.central || (c.sched.find((x) => x.d === (/* @__PURE__ */ new Date()).getDay()) || c.sched[0]).t.split(" · ")[0];
chans.forEach(fix);
if (!chans.length) {
  chans.push(mk("Rádio sobre saúde e bem-estar com médicos convidados, seg a sex às 8h", true));
  save();
}
