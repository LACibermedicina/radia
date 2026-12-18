/* falas geradas por IA: pauta do tema, partes por avatar e memória da conversa */
// Fluxo por bloco (em segundo plano, enquanto o bloco anterior toca):
//   1) pauta do tema em debate: resumo + partes com ângulos diferentes (uma vez por tema, com cache);
//   2) cada avatar que fala no bloco recebe UMA parte diferente, avançando entre blocos sem repetir;
//   3) a IA reescreve as falas com o perfil de cada avatar, o que já foi dito e as perguntas dos ouvintes.
// Sem IA, ou se ela demorar/falhar, fica o roteiro-modelo.
const AI_TIMEOUT = 45e3; // o servidor pode tentar mais de um provedor (Gemini → Pollinations → ...)
const serio = (ch) => ch.tom !== "leve"; // padrão: sério e aprofundado
const ROLE_PT = { host: "apresentador(a) principal, conduz, costura as partes e faz a síntese", cohost: "co-apresentador(a), traz a dúvida do ouvinte", composer: "compositor(a) de vinhetas", doctor: "especialista em saúde, explica com cuidado e base", platform: "representante da plataforma parceira, traz dados, fontes e exemplos", musician: "músico(a)", guest: "convidado(a) da equipe" };
const papel = (a, ch) => {
  if (isDaily(ch) && a.role === "host") return "mediadora da reunião: conduz, dá a palavra, recebe as mãos levantadas e faz a síntese; não opina sobre investir";
  if (a.role === "analyst") return `analista-investidor(a), lente de ${a.area}: ${a.lente}`;
  if (a.role === "guest" && a.area) return `convidado(a), ${a.area}: ${a.lente || a.area}`;
  if (a.role === "cohost") return serio(ch) ? "co-apresentador(a), faz as perguntas críticas e os contrapontos que o ouvinte faria" : "co-apresentador(a) humorista, traz a dúvida do ouvinte";
  return ROLE_PT[a.role] || a.role;
};
// Ângulos usados quando não há IA para montar a pauta, ou como reserva.
const ANG = ["Contexto: o que é e por que importa agora", "Como funciona e o que dizem as evidências", "Na prática: o que o ouvinte pode fazer", "Mitos e erros comuns", "Debate: onde há divergência ou limites", "O que vem pela frente"];
// Reunião dAIly: ângulos de uma banca de investimento.
const ANG_D = ["Tese e proposta de valor", "Mercado e clientes", "Números: receitas, custos e retorno", "Operação e capacidade de execução", "Riscos e regulação", "Condições para investir"];
const angs = (ch) => isDaily(ch) ? ANG_D : ANG;
// Repertório completo da sala/estação: a única base permitida no modo estrito.
function repertorioTexto(ch, max) {
  const m = mem(ch), fs = fontes(ch), th = (ch.src.themes || "").trim();
  return [(ch.src.notes || "").trim() && "Anotações:\n" + (ch.src.notes || "").trim().slice(0, max || 5000), m.dados.length && "Dados trazidos durante a reunião:\n" + m.dados.map((d) => `- ${d.u}: ${d.t}`).join("\n"), fs.length && "Fontes: " + fs.join(", "), th && "Temas: " + th].filter(Boolean).join("\n\n");
}

// ---------- memória da conversa por estação ----------
const MEM = {};
const mem = (ch) => MEM[ch.id] = MEM[ch.id] || { hist: [], ouv: [], ptr: {}, feitas: {}, dados: [] };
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
  m.ouv.push(`${it.u ? it.u + " " : ""}${{ ask: "perguntou", hand: "levantou a mão e trouxe", music: "pediu música", topic: "pediu foco em", act: "pediu ação" }[it.type] || it.type}: ${it.text}`);
  if (m.ouv.length > 6) m.ouv.shift();
}

// ---------- pauta do tema ----------
const PAUTA = {};
const pautaKey = (ch, T) => ch.id + "|" + T + "|" + (ch.kind || "") + (estrito(ch) ? "e" : "") + hash((ch.src.notes || "") + (ch.src.links || "") + (ch.src.themes || "") + mem(ch).dados.map((d) => d.t).join("|"));
const fontes = (ch) => (ch.src.links || "").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 8);

// Pauta sem IA: as anotações viram partes; sem anotações, só os ângulos.
function pautaLocal(ch, T) {
  const nt = (ch.src.notes || "").split(/[.!?\n]+/).map((s) => s.trim()).filter((s) => s.length > 8);
  const G = angs(ch), partes = G.map((titulo, i) => ({ titulo, pontos: nt.filter((_, k) => k % G.length === i).slice(0, 3) }));
  return { resumo: `${isDaily(ch) ? "Análise" : "Conversa"} sobre ${T}.`, partes, sintese: "", local: true };
}

function pautaPrompt(ch, T) {
  const d = isDaily(ch), st = estrito(ch), G = angs(ch), rp = repertorioTexto(ch);
  const quem = d ? `uma reunião dAIly de analistas-investidores (estilo Shark Tank), na sala ${ch.name}` : `um bloco de podcast de jornalismo e divulgação científica, no canal ${ch.name}`;
  return `Monte a pauta APROFUNDADA de ${quem}, sobre o TEMA CENTRAL "${T}".
${ch.prompt ? `Pedido original do organizador: ${ch.prompt}
` : ""}${rp ? `
REPERTÓRIO:
${rp}
` : `
REPERTÓRIO: vazio.
`}
Objetivo: aprofundar o tema central com seriedade, explicando causas, mecanismos, evidências e implicações${d ? " para uma decisão de investimento" : ""}.
${st ? `Use EXCLUSIVAMENTE o repertório acima. Não acrescente nenhum conceito, teoria, autor, número, exemplo, analogia ou argumento que não esteja nele: cada ponto precisa ser rastreável a um trecho do repertório. O que o repertório não cobrir vai para "lacunas", como pergunta a ser respondida, e nunca é preenchido por conta própria.` : "Use o repertório como base principal e complete só com conhecimento consolidado. Não invente números, estudos, datas, nomes de pessoas reais nem notícias; quando não houver base segura, diga qual é o limite do conhecimento."}
Organize em partes com ângulos diferentes, que não se repitam, seguindo esta linha: ${G.join("; ")}.${st ? " Inclua só as partes que o repertório sustenta (pelo menos uma)." : ""}
Para cada parte:
- "titulo": curto;
- "pergunta": a pergunta central que a parte responde;
- "pontos": de 1 a 5 frases completas e substantivas, que encadeiem afirmação, explicação (mecanismo ou causa), evidência e implicação${d ? " para o investimento" : ""}. Nada de frases genéricas que serviriam para qualquer tema.
Inclua também:
- "resumo": de 3 a 6 frases encadeadas sobre o tema central${st ? ", só com o que o repertório diz" : ""};
- "lacunas": lista de perguntas que o repertório ainda não responde (pode ser vazia);
- "sintese": 2 frases de fechamento: o que fica estabelecido e o que segue em aberto.
Responda SOMENTE com JSON no formato {"resumo": "...", "partes": [{"titulo": "...", "pergunta": "...", "pontos": ["..."]}], "lacunas": ["..."], "sintese": "..."}.`;
}

function pautaOk(p) {
  return p && typeof p.resumo === "string" && Array.isArray(p.partes) && p.partes.length >= 1 &&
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
        p.partes = p.partes.slice(0, 8).map((x) => ({ titulo: String(x.titulo).slice(0, 120), pergunta: x.pergunta ? String(x.pergunta).slice(0, 200) : "", pontos: x.pontos.slice(0, 5).map((s) => String(s).slice(0, 400)) }));
        p.resumo = String(p.resumo).slice(0, 1500);
        p.sintese = p.sintese ? String(p.sintese).slice(0, 500) : "";
        p.lacunas = Array.isArray(p.lacunas) ? p.lacunas.slice(0, 6).map((x) => String(x).slice(0, 200)) : [];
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
    if (L.k === "say" && L.w && !quem.includes(L.w) && L.w.role !== "composer" && L.w.role !== "musician" && !(isDaily(ch) && L.w.role === "host")) quem.push(L.w);
  });
  // a especialista e a plataforma pegam primeiro as partes de conteúdo; quem conduz fica por último
  const ordem = ["doctor", "platform", "analyst", "guest", "cohost", "host"];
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
  return `- ${a.name} (${papel(a, ch)}; sotaque ${RN[a.reg] || "neutro"}): ${a.trait} Perfil: ${a.psy}.${custom}`;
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
  const partes = [...D.mapa].map(([a, p]) => `- ${a.name} desenvolve "${p.titulo}"${p.pergunta ? ` (pergunta central: ${p.pergunta})` : ""}:${p.pontos.length ? " " + p.pontos.join(" | ") : " (use conhecimento geral consolidado)"}`).join("\n");
  const sr = serio(ch);
  const script = idx.map((i, k) => {
    const L = lines[i], p = D.mapa.get(L.w);
    return { n: k, fala: L.w.name, para: L.to ? L.to.name : null, parte: p ? p.titulo : null, roteiro: L.t };
  });
  const dl = isDaily(ch), st = estrito(ch), rp = st ? repertorioTexto(ch, 4000) : "";
  return `${dl ? `Você escreve as falas de uma reunião dAIly ao vivo, em português do Brasil: uma banca de analistas-investidores feitos de IA (estilo Shark Tank) avalia um tema central, conduzida por uma mediadora.
Sala: ${ch.name}.` : `Você escreve as falas de um podcast ao vivo em português do Brasil, apresentado por personagens de IA.
Canal: ${ch.name}. Assunto geral: ${ch.niche}.${sched ? ` Quadro de hoje: ${sched.t}.` : ""}`}
${ch.prompt ? `Pedido original do organizador: ${ch.prompt}
` : ""}
TEMA CENTRAL EM DEBATE: ${T}
Resumo da pauta: ${P.resumo}${P.sintese ? `
Síntese a que o tema deve chegar: ${P.sintese}` : ""}${P.lacunas && P.lacunas.length ? `
Lacunas do repertório (perguntas sem resposta nos dados; aponte-as em vez de responder): ${P.lacunas.join("; ")}` : ""}
${rp ? `
REPERTÓRIO (a ÚNICA base permitida para argumentos e conceitos):
${rp}
` : ""}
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
Participação recente do público (retome quando fizer sentido): ${m.ouv.join("; ")}
` : ""}${ord.length ? `
Ordens de conduta que TODAS as falas devem respeitar:
${ord.join("\n")}
` : ""}
Abaixo está o roteiro do bloco, em ordem. Reescreva cada fala mantendo quem fala, para quem fala e a ordem. Regras:
- Tudo gira em torno do TEMA CENTRAL. Ninguém muda de assunto nem traz temas paralelos. Cada fala acrescenta conteúdo novo e concreto da parte de quem fala; nada de frases genéricas que serviriam para qualquer assunto.
- Aprofunde: encadeie afirmação, explicação (como e por quê), evidência ou exemplo concreto e o que isso significa para o ouvinte. Diga com clareza o que é consenso e o que é incerto.
- Partes diferentes para personagens diferentes: ninguém repete o argumento do outro. Quem fala depois reage ao que acabou de ser dito (concorda, questiona, completa) e então traz a sua parte.
- ${D.mapa.size ? `Quem conduz ${dl ? "a reunião" : "o programa"} abre retomando em uma frase onde a conversa parou e, na última fala do bloco, faz uma síntese do que foi estabelecido e do que segue em aberto.` : "Mantenha o fio da conversa."}${dl ? `
- Cada analista fala só pela sua lente e cita o dado do repertório em que se apoia. Nos pareceres, cada um diz "estou dentro", "estou fora" ou "preciso de mais dados", sempre com o motivo ou a condição tirada do repertório. A mediadora não opina sobre investir.` : ""}
${sr ? `- Tom sério, de programa jornalístico e de divulgação científica: linguagem precisa, frases completas, vocabulário correto e acessível. Sem piadas, trocadilhos, gírias, bordões ou interjeições regionais.
- Falas do roteiro que eram brincadeira, bordão ou piada viram perguntas críticas, contrapontos ou transições objetivas sobre o tema.
- ${dl ? "Os analistas fazem perguntas difíceis uns aos outros e apontam limites e contrapontos." : "O co-apresentador faz as perguntas difíceis que o ouvinte faria e aponta limites e contrapontos."}
- O sotaque aparece só de leve, na escolha de palavras, nunca em gírias.
- No máximo 4 frases por fala (até 75 palavras), escritas para serem lidas em voz alta com clareza.` : `- Tom descontraído, mas com conteúdo: o humorista faz humor sobre o próprio tema, sem fugir dele.
- Mantenha a personalidade e o sotaque de cada um, sem exagerar nas gírias.
- No máximo 3 frases curtas por fala (até 55 palavras), para ser lida em voz alta.`}
${st ? `- Use EXCLUSIVAMENTE o REPERTÓRIO e a pauta acima. Não introduza nenhum conceito, argumento, número, exemplo, autor, analogia ou caso que não esteja ali, nem como ilustração. Se uma fala do roteiro pedir algo que o repertório não cobre, a personagem diz que o repertório não traz esse dado e pede que alguém o traga (levantando a mão).` : "- Use só o que está na pauta, nas anotações ou é conhecimento geral consolidado. Não invente números, estudos, nomes de pessoas reais nem notícias."}
- Nada de conselho médico, jurídico ou financeiro individual.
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
    if (Array.isArray(out) && out.length === idx.length && out.every((s) => typeof s === "string" && s.trim() && s.length < 900)) {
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
