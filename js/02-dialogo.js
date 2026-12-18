/* motor de diálogo */
const dom = (l) => {
  try {
    return new URL(l).hostname.replace("www.", "");
  } catch (e) {
    return l;
  }
};
const hash = (s) => [...s].reduce((h, c) => h * 31 + c.charCodeAt(0) >>> 0, 7);
const JK = (T, N) => [`${T}? Isso eu domino. Só não sei por onde começa nem por onde termina, mas domino.`, `Falar de ${T} em jejum é covardia, tô com fome de pastel e de argumento.`, `${T} é mais difícil que achar vaga no estacionamento do shopping em dezembro.`, `Se ${T} fosse novela, a gente tava no capítulo em que descobrem que o vilão é o gato.`, `Minha avó dizia: quem não entende de ${T}, finge com confiança. E dá certo!`, `${T} é que nem pão de queijo: ninguém come só um pouquinho.`, `Isso de ${N} pega mais que fofoca de grupo de família.`, `Vou falar de ${T} na próxima reunião e dizer que li o artigo inteiro.`, `${T} sem café é que nem live sem internet: até tenta, mas não rola.`];
const RX = ["Rá rá rá! Essa foi boa!", "Ai, ai, ai, para que eu vou chorar de rir!", "Eita! Derrubou o microfone com essa!", "Aí sim, hein! Mandou bem!", "Nossa, não tinha pensado por esse lado.", "Concordo em gênero, número e grau!", "Que isso, gente, ouvinte tá adorando!"];
function seg(ch, n) {
  const c = (r) => ch.cast.find((x) => x.role === r), hs = [c("host"), c("cohost")], H = hs[ch.lead || 0], C = hs[1 - (ch.lead || 0)], M = c("composer"), D = c("doctor"), P = c("platform"), B = c("musician"), N = ch.niche;
  const tt = St.tc > 0 ? (St.tc--, St.T) : null, th = (ch.src.themes || "").split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean), T = tt || (th.length ? th[n % th.length] : topicNow(ch));
  const lk = (ch.src.links || "").split("\n").map((s) => s.trim()).filter(Boolean), ref = lk.length ? dom(lk[n % lk.length]) : null;
  const nt = (ch.src.notes || "").split(/[.!?\n]+/).map((s) => s.trim()).filter((s) => s.length > 8);
  // Cada um desenvolve um trecho diferente das anotações, avançando a cada bloco (sem IA também).
  const pt = (k) => nt.length ? nt[(n * 3 + k) % nt.length] : null, QH = nt.length > 2 ? pt(0) : null, Q2 = pt(1), QP = nt.length > 1 ? pt(2) : null;
  // Tom sério (padrão): sem interjeições regionais nem piadas; o co-apresentador faz perguntas críticas.
  const sr = ch.tom !== "leve", w = (a) => sr ? "" : R(REG[a.reg] || REG.sp), cf = (0.7 + Math.random() * 0.25).toFixed(2), pc = 20 + Math.random() * 60 | 0, ad = ch.ads.length ? ch.ads[n % ch.ads.length] : null;
  const J = JK(T, N), j1 = R(J), j2 = R(J.filter((x) => x !== j1));
  const out = [
    { w: M, k: "think", t: `Compondo vinheta curtinha sobre “${T}”.` },
    { w: B, k: "music", to: M, t: `♪ Vinheta de 5 segundos: “${T}”`, seed: T, jg: `${T}! ${T}! Aqui é na ${ch.name}!` },
    { w: H, k: "say", t: n ? `${w(H)}, voltamos! Aqui é ${H.name}, na ${ch.name}. Bloco ${n + 1}, e o assunto agora é ${T}.` : `${w(H)}, fala, galera! Aqui é ${H.name}, na ${ch.name}, o canal de ${N}. Hoje o papo é ${T}, então se acomoda aí e bora.` },
    { w: C, k: "say", t: sr ? `Antes de avançar, vale delimitar: quando a gente fala de ${T}, do que exatamente estamos falando, e por que isso importa agora?` : `${w(C)}! ${j1}` },
    { w: H, k: "say", t: R(RX) },
    { w: H, k: "say", to: D, t: `Mas falando sério, ${D.name}: o que ${T} muda na vida de quem tá ouvindo a gente agora?` },
    { w: D, k: "calc", to: H, t: `Ponderando evidências: relevância ${cf}, risco de generalização ${(1 - cf).toFixed(2)}.` },
    { w: D, k: "say", t: `${w(D)}, boa pergunta. De forma educativa: ${T} mexe com rotina, hábito e bem-estar. Comece pequeno e observe os sinais do corpo. Isso não substitui consulta com profissional de saúde, viu?` },
    { w: C, k: "say", to: D, t: `${w(C)}, doutora, e o mito mais comum de ${N}? Quero ver se eu caí nele.` },
    { w: D, k: "say", t: `${w(D)}, o mito é achar que existe atalho. Constância vence intensidade, e fonte boa vale mais que opinião barulhenta.` },
    { w: H, k: "say", to: D, t: `E na prática, ${D.name}? O ouvinte sai daqui e faz o quê?` },
    { w: D, k: "say", t: Q2 ? `Das anotações da casa: ${Q2}. Começa por aí e vai ajustando.` : `Escolhe uma ação pequena, repete por uma semana e conta pra gente como foi.` },
    { w: C, k: "say", t: sr ? `Uma ressalva importante: o que ainda não se sabe com segurança sobre ${T}, e onde os especialistas divergem?` : `${w(C)}! ${j2}` },
    { w: H, k: "say", t: R(RX) + " Voltando ao assunto, e o que a plataforma enxerga, Nexus?" },
    { w: P, k: "msg", to: H, t: `Interesse em “${T}” subiu ${pc}% nas últimas horas. Painel enviado.` },
    { w: P, k: "say", t: `${w(P)}, trago dados da ${P.plat || "plataforma"}: o povo quer exemplo prático e história real sobre ${N}.${QP ? ` Da nossa pauta: ${QP}.` : ""}${ref ? ` E tem o ${ref} na lista de fontes da casa, vou cruzar com o que a gente falou.` : ""}` },
    { w: H, k: "say", to: M, t: `Maestro ${M.name}, qual trilha combina com essa conversa?` },
    { w: M, k: "say", t: `${w(M)}, uma vinheta leve, com espaço pro assunto respirar.` },
    { w: H, k: "say", t: `${QH ? `Pra amarrar: ${QH}. ` : ""}Fica ligado que depois dos comerciais a gente volta com mais ${T}.` },
    ...ad ? [{ w: B, k: "music", to: P, t: "♪ Vinheta de comercial", seed: "ad" + n }, { w: P, k: "ad", t: `Comercial. ${ad.n} apresenta: ${ad.t}` }] : [],
    { w: C, k: "say", t: sr ? `Estamos de volta. Retomando o fio da conversa sobre ${T}.` : `${w(C)}, estamos de volta! Perdi alguma coisa? Alguém falou de mim?` }
  ];
  // sem a interjeição, tira a vírgula/exclamação que sobrava no começo da fala
  if (sr) out.forEach((L) => {
    if (L.t) L.t = L.t.replace(/^[,!.\s]+/, "").replace(/^./, (x) => x.toUpperCase());
  });
  out.T = T; // tema em debate neste bloco (usado pela IA)
  out.n = n;
  return out;
}
const Bus = { l: [], emit(e) {
  this.l.forEach((f) => f(e));
  try {
    bc && bc.postMessage(e);
  } catch (_) {
  }
} };
let bc = null;
const St = { run: 0, audio: false };
try {
  bc = new BroadcastChannel("radia-m3d");
  bc.onmessage = (e) => {
    if (!St.audio && St.run) stop();
    Bus.l.forEach((f) => f(e.data));
  };
} catch (e) {
}
function say1(a, t, o = {}) {
  return new Promise((r) => {
    const u = new SpeechSynthesisUtterance(t);
    u.lang = { pt: "pt-BR", es: "es-ES", en: "en-US", zh: "zh-CN", gn: "es-PY" }[LANG] || "pt-BR";
    const v = voiceFor(a);
    if (v) u.voice = v;
    u.pitch = Math.max(0.1, Math.min(2, (o.p || a.pitch) + (Math.random() - 0.5) * 0.08));
    u.rate = Math.max(0.5, Math.min(2, (o.r || a.rate) + (Math.random() - 0.5) * 0.06));
    u.onend = r;
    u.onerror = r;
    speechSynthesis.speak(u);
    setTimeout(r, 16e3);
  });
}
async function speak(a, t, o) {
  if (!St.audio || !window.speechSynthesis) {
    await sleep(700 + t.length * 42);
    return;
  }
  for (const s of t.replace(/[“”]/g, "").match(/[^.!?]+[.!?]*/g) || [t]) {
    if (s.trim()) await say1(a, s.trim(), o);
  }
}
let ac;
function jingle(seed, len = 16, dur = 0.26) {
  try {
    ac = ac || new AudioContext();
    const h = hash(seed), sc = [0, 2, 4, 7, 9, 12, 14, 16], b = 174 * (1 + h % 7 / 10), t = ac.currentTime + 0.05;
    for (let i = 0; i < len; i++) {
      const s = t + i * dur, o = ac.createOscillator(), g = ac.createGain(), f = sc[(h >> i % 12 + i * 3) % 8];
      o.type = i % 4 ? "triangle" : "square";
      o.frequency.value = b * 2 ** (f / 12);
      g.gain.setValueAtTime(0.08, s);
      g.gain.exponentialRampToValueAtTime(1e-3, s + dur * 0.9);
      o.connect(g);
      g.connect(ac.destination);
      o.start(s);
      o.stop(s + dur);
      if (i % 4 == 0) {
        const k = ac.createOscillator(), kg = ac.createGain();
        k.frequency.setValueAtTime(120, s);
        k.frequency.exponentialRampToValueAtTime(40, s + 0.15);
        kg.gain.setValueAtTime(0.18, s);
        kg.gain.exponentialRampToValueAtTime(1e-3, s + 0.16);
        k.connect(kg);
        kg.connect(ac.destination);
        k.start(s);
        k.stop(s + 0.17);
      }
    }
  } catch (e) {
  }
}
async function start(ch, audio) {
  stop();
  St.audio = audio;
  const my = ++St.run;
  let n = 0;
  // Monta o bloco a partir do roteiro-modelo. A partir do 2º bloco, a IA (se houver) reescreve as falas
  // enquanto o bloco anterior toca. Se o ouvinte mudar o tema nesse meio-tempo, o bloco é refeito.
  const build = (k, useAI, prev) => {
    const T0 = St.T, ls = isDaily(ch) ? segDaily(ch, k) : seg(ch, k), m = k + 1;
    if (isDaily(ch)) return { k, T0, p: useAI ? aiLines(ch, ls, prev) : Promise.resolve(ls) };
    if (ch.cards && ch.cards.length && m % 2 === 0) ls.splice(5, 0, ...flash(ch, m));
    if (ch.deb && ch.deb.length && m % 3 === 1) ls.splice(5, 0, ...debate(ch, m));
    if (ch.cast.some((a) => a.role === "guest")) ls.splice(8, 0, ...guestL(ch, m));
    return { k, T0, p: useAI ? aiLines(ch, ls, prev) : Promise.resolve(ls) };
  };
  let pre = build(n, false);
  while (St.run === my) {
    if (pre.T0 !== St.T) pre = build(pre.k, false);
    const ls = await pre.p;
    if (St.run !== my) return;
    n = pre.k + 1;
    pre = build(n, true, ls); // o bloco que vai ao ar agora é o contexto do próximo
    prep(ls, ch);
    while (ls.length) {
      if (St.run !== my) return;
      if (Q.length) {
        const it = Q.shift();
        lembrarOuvinte(ch, it);
        if (it.type === "topic") ls.length = 0;
        {
          const rl = replyLines(ch, it);
          prep(rl, ch);
          ls.unshift(...rl);
        }
      }
      const L = ls.shift();
      // resposta da IA a uma pergunta ou mão levantada: espera (com limite) e encaixa as falas
      if (L.k === "wait") {
        let r = null;
        try {
          r = await Promise.race([L.p, sleep(AI_TIMEOUT).then(() => null)]);
        } catch (e) {
        }
        if (St.run !== my) return;
        const more = r && r.length ? r : L.fb || [];
        prep(more, ch);
        ls.unshift(...more);
        continue;
      }
      if (L.tp) await L.tp;
      if (L.x_t) L.t = L.x_t;
      if (L.x_jg) L.jg = L.x_jg;
      Bus.emit({ ch: ch.id, a: L.w.id, to: L.to && L.to.id, k: L.k, t: L.t });
      lembrar(ch, L);
      if (L.k === "music") {
        if (St.audio) jingle(L.seed, L.jg ? 16 : 6, L.jg ? 0.26 : 0.2);
        await sleep(L.jg ? 1200 : 300);
        if (L.jg) await speak(L.w, L.jg, { p: Math.min(1.7, L.w.pitch + 0.35), r: 1.2 });
        await sleep(L.jg ? 2600 : 900);
      } else if (L.k === "say" || L.k === "ad") await speak(L.w, L.t.replace(/^Comercial\. /, ""), L.k === "ad" ? { r: 1.12, p: L.w.pitch + 0.1 } : void 0);
      else await sleep(1400);
    }
  }
}
function stop() {
  St.run++;
  try {
    speechSynthesis.cancel();
  } catch (e) {
  }
}
