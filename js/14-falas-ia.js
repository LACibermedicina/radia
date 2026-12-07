/* falas geradas por IA: pauta do tema, partes por avatar e memória da conversa */
// Fluxo por bloco (em segundo plano, enquanto o bloco anterior toca):
//   1) pauta do tema em debate: resumo + partes com ângulos diferentes (uma vez por tema, com cache);
//   2) cada avatar que fala no bloco recebe UMA parte diferente, avançando entre blocos sem repetir;
//   3) a IA reescreve as falas com o perfil de cada avatar, o que já foi dito e as perguntas dos ouvintes.
// Sem IA, ou se ela demorar/falhar, fica o roteiro-modelo.
const AI_TIMEOUT = 20e3;
const ROLE_PT = { host: "apresentador(a) principal, conduz e costura as partes", cohost: "co-apresentador(a) humorista, traz a dúvida do ouvinte", composer: "compositor(a) de vinhetas", doctor: "especialista em saúde, explica com cuidado e base", platform: "representante da plataforma parceira, traz dados, fontes e exemplos", musician: "músico(a)", guest: "convidado(a) da equipe" };
// Ângulos usados quando não há IA para montar a pauta, ou como reserva.
const ANG = ["Contexto: o que é e por que importa agora", "Como funciona e o que dizem as evidências", "Na prática: o que o ouvinte pode fazer", "Mitos e erros comuns", "Debate: onde há divergência ou limites", "O que vem pela frente"];

// ---------- memória da conversa por estação ----------
const MEM = {};
const mem = (ch) => MEM[ch.id] = MEM[ch.id] || { hist: [], ouv: [], ptr: {}, feitas: {} };
// chamado pelo laço de reprodução a cada fala que vai ao ar
function lembrar(ch, L) {
  if (!L || !L.w || !L.t || !(L.k === "say" || L.k === "ad")) return;
  const m = mem(ch);
  m.hist.push(`${L.w.name}: ${L.t}`);
  if (m.hist.length > 30) m.hist.splice(0, m.hist.length - 30);
}
// chamado quando um ouvinte pergunta, pede tema ou música
function lembrarOuvinte(ch, it) {
  if (!it || !it.text) return;
  const m = mem(ch);
  m.ouv.push(`${{ ask: "pergunta", music: "pedido de música", topic: "pediu o tema", act: "pediu ação" }[it.type] || it.type}: ${it.text}`);
  if (m.ouv.length > 6) m.ouv.shift();
}

// ---------- pauta do tema ----------
const PAUTA = {};
const pautaKey = (ch, T) => ch.id + "|" + T + "|" + hash((ch.src.notes || "") + (ch.src.links || "") + (ch.src.themes || ""));
const fontes = (ch) => (ch.src.links || "").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 8);

// Pauta sem IA: as anotações viram partes; sem anotações, só os ângulos.
function pautaLocal(ch, T) {
  const nt = (ch.src.notes || "").split(/[.!?\n]+/).map((s) => s.trim()).filter((s) => s.length > 8);
  const partes = ANG.map((titulo, i) => ({ titulo, pontos: nt.filter((_, k) => k % ANG.length === i).slice(0, 3) }));
  return { resumo: `Conversa sobre ${T}, dentro do tema da estação: ${ch.niche}.`, partes, local: true };
}

function pautaPrompt(ch, T) {
  const notes = (ch.src.notes || "").slice(0, 4000), fs = fontes(ch);
  return `Monte a pauta de um bloco de rádio sobre o tema "${T}", na estação ${ch.name} (assunto geral: ${ch.niche}).
${ch.prompt ? `Descrição da estação feita pelo dono: ${ch.prompt}
` : ""}${notes ? `Anotações da produção (base principal da pauta):
${notes}
` : ""}${fs.length ? `Fontes da casa: ${fs.join(", ")}
` : ""}
Use as anotações como base principal e complete só com conhecimento geral consolidado. Não invente números, estudos, nomes de pessoas reais nem notícias.
Divida o tema em ${ANG.length} partes com ângulos diferentes, que não se repitam entre si, nesta linha: ${ANG.join("; ")}.
Cada parte tem um título curto e de 2 a 4 pontos concretos (frases curtas com conteúdo, não títulos genéricos).
Responda SOMENTE com JSON no formato {"resumo": "3 frases sobre o tema", "partes": [{"titulo": "...", "pontos": ["...", "..."]}]}.`;
}

function pautaOk(p) {
  return p && typeof p.resumo === "string" && Array.isArray(p.partes) && p.partes.length >= 3 &&
    p.partes.every((x) => x && typeof x.titulo === "string" && Array.isArray(x.pontos));
}

// Devolve a pauta do tema (da IA quando possível). Fica em cache por estação + tema + anotações.
function pauta(ch, T) {
  const k = pautaKey(ch, T);
  if (PAUTA[k]) return PAUTA[k];
  if (!SMP || Date.now() < smpBad) return Promise.resolve(pautaLocal(ch, T)); // sem cache: tenta a IA de novo depois
  PAUTA[k] = Promise.race([SMP.json(pautaPrompt(ch, T)), sleep(AI_TIMEOUT).then(() => null)])
    .then((p) => {
      if (pautaOk(p)) {
        p.partes = p.partes.slice(0, 8).map((x) => ({ titulo: String(x.titulo).slice(0, 120), pontos: x.pontos.slice(0, 5).map((s) => String(s).slice(0, 300)) }));
        return p;
      }
      delete PAUTA[k];
      return pautaLocal(ch, T);
    })
    .catch((e) => {
      delete PAUTA[k];
      smpBad = Date.now() + (e && e.code === "rate_limited" ? 6e4 : 15e3);
      return pautaLocal(ch, T);
    });
  return PAUTA[k];
}

// ---------- distribuição das partes ----------
// Cada avatar que fala no bloco recebe uma parte diferente. O ponteiro avança por tema,
// então o bloco seguinte desenvolve as partes que ainda não foram ao ar.
function distribuir(ch, T, P, lines) {
  const m = mem(ch), quem = [];
  lines.forEach((L) => {
    if (L.k === "say" && L.w && !quem.includes(L.w) && L.w.role !== "composer" && L.w.role !== "musician") quem.push(L.w);
  });
  // a especialista e a plataforma pegam primeiro as partes de conteúdo; quem conduz fica por último
  const ordem = ["doctor", "platform", "guest", "cohost", "host"];
  quem.sort((a, b) => ordem.indexOf(a.role) - ordem.indexOf(b.role));
  const n = P.partes.length, ini = m.ptr[T] || 0, mapa = new Map();
  quem.forEach((a, i) => mapa.set(a, P.partes[(ini + i) % n]));
  const feitas = m.feitas[T] = m.feitas[T] || [];
  // só avança quando as falas foram mesmo reescritas (senão a parte ficaria pulada)
  const marcar = () => {
    m.ptr[T] = (ini + quem.length) % n;
    mapa.forEach((p) => { if (!feitas.includes(p.titulo)) feitas.push(p.titulo); });
  };
  return { mapa, antes: feitas.slice(), marcar };
}

// ---------- prompt das falas ----------
function perfil(a, ch) {
  const custom = a.prompt && a.prompt !== gen(a, ch) ? ` Instruções do dono para este avatar: ${a.prompt.slice(0, 500)}` : "";
  return `- ${a.name} (${ROLE_PT[a.role] || a.role}; sotaque ${RN[a.reg] || "neutro"}): ${a.trait} Perfil: ${a.psy}.${custom}`;
}

function ordens(ch) {
  return [...new Set(ch.cast.flatMap((a) => {
    const o = a.owner || ch.owner, x = o && users.find((v) => v.u === o);
    return x && x.orders ? x.orders : [];
  }))];
}

function aiPrompt(ch, lines, idx, T, P, D, prev) {
  const m = mem(ch), ord = ordens(ch);
  // falas já no ar + o bloco que está tocando agora (ainda não está na memória)
  const agora = (prev || []).filter((L) => (L.k === "say" || L.k === "ad") && L.w && L.t).map((L) => `${L.w.name}: ${L.t}`);
  const hist = m.hist.slice(-Math.max(4, 20 - agora.length)).concat(agora.slice(-20));
  const sched = ch.sched && ch.sched.find((x) => x.d === new Date().getDay());
  const partes = [...D.mapa].map(([a, p]) => `- ${a.name} desenvolve "${p.titulo}":${p.pontos.length ? " " + p.pontos.join(" | ") : " (use conhecimento geral consolidado)"}`).join("\n");
  const script = idx.map((i, k) => {
    const L = lines[i], p = D.mapa.get(L.w);
    return { n: k, fala: L.w.name, para: L.to ? L.to.name : null, parte: p ? p.titulo : null, roteiro: L.t };
  });
  return `Você escreve as falas de um programa de rádio ao vivo em português do Brasil, apresentado por personagens de IA.
Estação: ${ch.name}. Assunto geral: ${ch.niche}.${sched ? ` Quadro de hoje: ${sched.t}.` : ""}
${ch.prompt ? `Descrição da estação: ${ch.prompt}
` : ""}
TEMA EM DEBATE NESTE BLOCO: ${T}
Resumo da pauta: ${P.resumo}

Elenco:
${ch.cast.map((a) => perfil(a, ch)).join("\n")}

Divisão das partes neste bloco (cada personagem aprofunda SÓ a sua parte, com os pontos indicados):
${partes}
${D.antes.length ? `
Partes já desenvolvidas em blocos anteriores (não repita; pode citar de passagem para dar continuidade): ${D.antes.join("; ")}
` : ""}${hist.length ? `
Últimas falas no ar, da mais antiga para a mais recente (o bloco novo vem logo depois delas; continue a conversa daqui, sem repetir frases nem ideias):
${hist.join("\n")}
` : ""}${m.ouv.length ? `
Participação recente dos ouvintes (retome quando fizer sentido): ${m.ouv.join("; ")}
` : ""}${ord.length ? `
Ordens de conduta que TODAS as falas devem respeitar:
${ord.join("\n")}
` : ""}
Abaixo está o roteiro do bloco, em ordem. Reescreva cada fala mantendo quem fala, para quem fala, a intenção e a ordem. Regras:
- Tudo gira em torno do tema em debate. Cada fala acrescenta conteúdo novo e concreto da parte de quem fala; nada de frases genéricas que serviriam para qualquer assunto.
- Partes diferentes para personagens diferentes: ninguém repete o argumento do outro. Quem fala depois reage ao que acabou de ser dito (concorda, questiona, completa) e então traz a sua parte.
- ${D.mapa.size ? "Quem conduz o programa abre retomando em uma frase onde a conversa parou e, no fim, amarra as partes do bloco." : "Mantenha o fio da conversa."}
- O humorista faz humor sobre o próprio tema, sem fugir dele.
- No máximo 3 frases curtas por fala (até 55 palavras), para ser lida em voz alta.
- Mantenha a personalidade e o sotaque de cada um, sem exagerar nas gírias.
- Use só o que está na pauta, nas anotações ou é conhecimento geral consolidado. Não invente números, estudos, nomes de pessoas reais nem notícias. Nada de conselho médico individual; a especialista lembra de procurar um profissional quando fizer sentido.
- Sem emojis, sem marcações, sem aspas em volta da fala.
Responda SOMENTE com um array JSON de ${idx.length} strings, na mesma ordem.
Roteiro:
${JSON.stringify(script)}`;
}

// Reescreve as falas ("say") de um bloco. Devolve sempre o bloco (reescrito ou como veio).
async function aiLines(ch, lines, prev) {
  if (!SMP || Date.now() < smpBad) return lines;
  const idx = lines.map((L, i) => L.k === "say" && L.t && L.w ? i : -1).filter((i) => i >= 0);
  if (!idx.length) return lines;
  const T = lines.T || topicNow(ch);
  try {
    const P = await pauta(ch, T), D = distribuir(ch, T, P, lines);
    const out = await Promise.race([SMP.json(aiPrompt(ch, lines, idx, T, P, D, prev)), sleep(AI_TIMEOUT).then(() => null)]);
    if (Array.isArray(out) && out.length === idx.length && out.every((s) => typeof s === "string" && s.trim() && s.length < 600)) {
      idx.forEach((i, k) => {
        lines[i].t = out[k].trim();
      });
      D.marcar();
    }
  } catch (e) {
    smpBad = Date.now() + (e && e.code === "rate_limited" ? 6e4 : 15e3);
  }
  return lines;
}
