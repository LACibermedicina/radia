/* convidados por prompt (com sugestão da IA) e interação: mão levantada e perguntas direcionadas */

// ---------- convidados ----------
const GSUG = {}; // sugestões da IA por estação (só nesta sessão)
const NOMES_G = ["Marina Alencar", "Paulo Ventura", "Lívia Campos", "Diego Tavares", "Sofia Rangel", "André Lacerda", "Júlia Brandão", "Caio Fontes"];
const ICONES_G = ["🧑‍💼", "👩‍🔬", "🧑‍⚕️", "👨‍🏫", "👩‍💻", "🧑‍🌾", "👩‍⚖️", "🧑‍🔧"];
const membros = (c) => c.cast.filter((a) => a.role === "guest" || a.role === "analyst");

function guestUI() {
  const c = ed, d = isDaily(c), sug = GSUG[c.id] || [];
  return `<p class="mu">${d ? "Monte a banca da reunião" : "Convide especialistas para o podcast"}: descreva quem você quer, ou deixe em branco para a IA sugerir perfis conforme o tema central (“${esc(c.central || c.niche)}”). Depois escolha quais sugestões entram como avatares.</p>
<label>Quem você quer convidar</label><textarea id="gdesc" placeholder="Ex.: uma economista especialista em varejo; um investidor-anjo cético; uma médica sanitarista">${esc(c.convDesc || "")}</textarea>
<div class="row"><button data-a="gsug">✨ Sugerir convidados</button></div>
<div id="gsugs">${sug.map((g, i) => `<div class="ag"><i>${esc(g.icone)}</i><div><b>${esc(g.nome)}</b> <span class="mu">${esc(g.area)}</span><br><span class="mu" style="font-size:12px">${esc(g.perfil)}${g.contribuicao ? " " + esc(g.contribuicao) : ""}</span><br>${c.cast.some((a) => a.sug === g.nome) ? `<span class="mu">✓ na mesa</span>` : `<button class="g" data-a="gadd" data-i="${i}">+ Adicionar à mesa</button>`}</div></div>`).join("")}</div>
<label>Na mesa agora</label>${membros(c).map((a) => `<div class="ag"><i>${esc(a.icon)}</i><div><b>${esc(a.name)}</b> <span class="mu">${esc(a.area || (a.owner ? "equipe de " + a.owner : a.role))}</span><br><button class="g" data-a="grm" data-id="${esc(a.id)}">Remover da mesa</button></div></div>`).join("") || `<p class="mu">Nenhum convidado ainda.</p>`}`;
}

// Quantas pessoas o texto descreve (separadas por ; , e quebras de linha).
const partesDesc = (t) => t.split(/\s*(?:;|\n|,\s*(?=(?:um|uma|o|a|dois|duas)\s)|\s+e\s+(?=(?:um|uma)\s))\s*/i).map((x) => x.trim()).filter((x) => x.length > 2);

function sugPrompt(c, desc, n) {
  const d = isDaily(c), rp = repertorioTexto(c, 1500);
  return `Sugira ${n} convidados para participar como avatares de IA ${d ? "de uma reunião dAIly de analistas-investidores (estilo Shark Tank)" : "de um podcast sério e aprofundado"} cujo TEMA CENTRAL é "${c.central || c.niche}".
Pedido do organizador: ${desc || "(sem pedido específico: escolha os perfis mais úteis para analisar o tema central com profundidade, com pontos de vista complementares)"}
${rp ? `Repertório disponível (os convidados vão argumentar só com ele):
${rp}
` : ""}Já estão na mesa: ${c.cast.map((a) => a.name + (a.area ? " (" + a.area + ")" : "")).join(", ")}. Não repita essas áreas.
Para cada convidado:
- "nome": fictício e brasileiro (nunca de pessoa real);
- "icone": um emoji;
- "area": a especialidade, curta;
- "lente": o que essa pessoa avalia no tema central, em uma frase;
- "perfil": 2 frases com formação, experiência e postura na discussão;
- "contribuicao": por que esse perfil é útil para este tema, em uma frase.
Responda SOMENTE com JSON: [{"nome":"...","icone":"...","area":"...","lente":"...","perfil":"...","contribuicao":"..."}]`;
}

// Sem IA: cada pessoa descrita vira um convidado (nada inventado além da descrição).
function sugLocal(c, desc) {
  return partesDesc(desc).slice(0, 6).map((t, i) => ({ nome: NOMES_G[(i + c.cast.length) % NOMES_G.length], icone: ICONES_G[i % ICONES_G.length], area: t.replace(/^(um|uma|o|a)\s+/i, "").slice(0, 60), lente: t, perfil: `Convidado(a) descrito(a) pelo organizador: ${t}.`, contribuicao: "" }));
}

async function sugerir(c) {
  const desc = ($("#gdesc") ? $("#gdesc").value : c.convDesc || "").trim();
  c.convDesc = desc;
  const n = Math.min(6, Math.max(3, partesDesc(desc).length || 4));
  let lista = null;
  if (SMP && Date.now() >= smpBad) {
    toast("Pedindo sugestões à IA...");
    try {
      const r = await Promise.race([SMP.json(sugPrompt(c, desc, n)), sleep(45e3).then(() => null)]);
      if (Array.isArray(r)) lista = r.filter((g) => g && g.nome && g.area).slice(0, 6).map((g) => ({ nome: String(g.nome).slice(0, 40), icone: String(g.icone || "👤").slice(0, 4), area: String(g.area).slice(0, 60), lente: String(g.lente || g.area).slice(0, 200), perfil: String(g.perfil || "").slice(0, 400), contribuicao: String(g.contribuicao || "").slice(0, 200) }));
    } catch (e) {
    }
  }
  if (!lista || !lista.length) {
    if (!desc) return toast("Descreva os convidados: sem IA, as sugestões vêm da sua descrição");
    lista = sugLocal(c, desc);
  }
  GSUG[c.id] = lista;
  save();
  if (ed === c && tab === 8) rEd();
}

function addConvidado(c, g) {
  if (c.cast.length >= 10) return toast("A mesa já tem 10 avatares");
  const d = isDaily(c), central = c.central || c.niche;
  const a = { id: "c" + Date.now().toString(36) + c.cast.length, role: d ? "analyst" : "guest", sug: g.nome, name: g.nome, icon: g.icone, area: g.area, lente: g.lente, trait: g.perfil || `Convidado(a): ${g.area}.`, psy: "Lente: " + g.lente, pitch: +(0.85 + hash(g.nome) % 35 / 100).toFixed(2), rate: 1, vi: c.cast.length, k: +(1.5 + hash(g.nome) % 30 / 10).toFixed(1), color: COL[c.cast.length % 6], reg: "sp", v: "", style: "nurbs", size: 1, act: "" };
  a.prompt = d ? `Você é ${a.name}, convidado(a) da reunião dAIly sobre "${central}", com a lente de ${a.area}: ${a.lente}. ${g.perfil} Usa somente os dados do repertório da reunião e, ao fim de cada rodada, dá um parecer (dentro, fora ou preciso de mais dados) com o motivo.` : `Você é ${a.name}, convidado(a) especialista em ${a.area} do podcast ${c.name}, sobre "${central}". ${g.perfil} Contribui com a lente de ${a.lente}, usando somente o repertório do programa.`;
  c.cast.push(a);
  save();
  logAct("convidado na mesa", a.name + " · " + c.name);
  if (mode === "stage" && cur === c) {
    buildStage(c);
    setupAsk(c);
  }
}

M.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]");
  if (!b || !ed || !["gsug", "gadd", "grm"].includes(b.dataset.a)) return;
  if (!can(ed)) return denied();
  const c = ed, a = b.dataset.a;
  if (a === "gsug") return sugerir(c);
  if (a === "gadd") {
    const g = (GSUG[c.id] || [])[+b.dataset.i];
    if (g) addConvidado(c, g);
  } else if (a === "grm") {
    const x = c.cast.find((q) => q.id === b.dataset.id);
    if (!x) return;
    if (c.cast.filter((q) => q.role !== "host").length <= 1) return toast("A mesa precisa de pelo menos um participante além da mediação");
    c.cast = c.cast.filter((q) => q !== x);
    if (x.owner) c.team = c.team.filter((u) => u !== x.owner);
    c.cast.forEach((q, i) => q.vi = i);
    save();
    if (mode === "stage" && cur === c) {
      buildStage(c);
      setupAsk(c);
    }
  }
  rEd();
});

// ---------- interação: mão levantada e perguntas ----------
const mediador = (ch) => {
  const hs = ch.cast.filter((a) => a.role === "host" || a.role === "cohost");
  return hs[ch.lead || 0] || hs[0] || ch.cast[0];
};
const respondentes = (ch) => {
  const med = mediador(ch), pref = isDaily(ch) ? ["analyst", "guest"] : ["doctor", "guest", "analyst", "platform", "cohost"];
  return ch.cast.filter((a) => a !== med && pref.includes(a.role)).sort((a, b) => pref.indexOf(a.role) - pref.indexOf(b.role));
};

// Dado trazido com a mão levantada: entra no repertório. Quem edita a sala grava nas anotações;
// os demais ficam com o dado valendo nesta sessão.
function registrarDado(ch, it) {
  const quem = it.u || "participante";
  if (can(ch)) {
    ch.src.notes = ((ch.src.notes || "") + `\nDado trazido na reunião por ${quem}: ${it.text}`).trim();
    save();
    return true;
  }
  mem(ch).dados.push({ u: quem, t: it.text, ts: Date.now() });
  return false;
}

// Trecho do repertório que mais se aproxima da pergunta (por palavras em comum, nunca ao acaso).
function trechoParecido(ch, q) {
  const W = (s) => new Set(norm(s).split(/[^a-z0-9]+/).filter((w) => w.length > 3));
  const qw = W(q);
  let best = null, bs = 0;
  repertorioLinhas(ch).forEach((l) => {
    const s = [...W(l)].filter((w) => qw.has(w)).length;
    if (s > bs) {
      bs = s;
      best = l;
    }
  });
  return best;
}

function respostaModelo(ch, it, gravou) {
  const med = mediador(ch), quem = it.u || "participante", d = isDaily(ch), q = it.text;
  const alvo = it.to && it.to !== "all" ? ch.cast.find((a) => a.id === it.to) : null;
  const resp = alvo ? [alvo] : respondentes(ch).slice(0, 3);
  if (it.type === "hand") {
    return [{ w: med, k: "say", t: `Mão levantada: ${quem} traz ${d ? "para a reunião" : "para a conversa"}: “${q}”. ${gravou ? "Registrado no repertório." : "Fica valendo nesta sessão."}${alvo ? ` ${alvo.name}, isso é com você.` : " Vamos ouvir."}` }, ...resp.map((a) => ({ w: a, k: "say", to: med, t: `Considerando o dado trazido, isso entra na minha análise de ${lenteDe(a)}. Vou ponderar junto com o restante do repertório.` }))];
  }
  const tr0 = trechoParecido(ch, q);
  return [{ w: med, k: "say", t: alvo ? `Pergunta de ${quem} para ${alvo.name}: “${q}”.` : `Pergunta de ${quem} para ${d ? "a banca" : "a mesa"}: “${q}”.` }, ...resp.map((a) => ({ w: a, k: "say", to: med, t: tr0 ? `Pela minha lente de ${areaDe(a)}, o repertório registra: ${tr0}.` : `O repertório ainda não traz dados sobre isso. Se alguém tiver, levante a mão.` }))];
}

function respostaPrompt(ch, it) {
  const d = isDaily(ch), st = estrito(ch), med = mediador(ch), quem = it.u || "participante", m = mem(ch);
  const alvo = it.to && it.to !== "all" ? ch.cast.find((a) => a.id === it.to) : null;
  const rp = repertorioTexto(ch, 4000);
  return `Você escreve a resposta ${d ? "da banca de uma reunião dAIly (analistas-investidores de IA, estilo Shark Tank)" : "dos apresentadores de um podcast de IA"} a uma intervenção do público, em português do Brasil.
TEMA CENTRAL: ${topicNow(ch)}
Elenco:
${ch.cast.map((a) => perfil(a, ch)).join("\n")}
${rp ? `
REPERTÓRIO${st ? " (a ÚNICA base permitida)" : ""}:
${rp}
` : "\nREPERTÓRIO: vazio.\n"}${m.hist.length ? `
Últimas falas:
${m.hist.slice(-10).join("\n")}
` : ""}
INTERVENÇÃO: ${it.type === "hand" ? `${quem} levantou a mão e trouxe este dado ou argumento: "${it.text}". Ele passa a fazer parte do repertório.` : `${quem} perguntou${alvo ? `, diretamente para ${alvo.name}` : ", para todos"}: "${it.text}".`}
A mediação (${med.name}) já anunciou a intervenção: comece direto pelas respostas.
Regras:
- ${alvo ? `${alvo.name} responde primeiro, pela sua lente e com profundidade; no máximo mais uma pessoa complementa.` : "Respondem de 2 a 3 integrantes, cada um pela sua lente, sem repetir argumentos."}
- ${it.type === "hand" ? `Cada um diz como o dado muda (ou não) a sua análise e se ele precisa de fonte ou confirmação.${d ? ' Quando fizer sentido, diz se o dado o aproxima de "estou dentro" ou de "estou fora".' : ""}` : "Responda à pergunta objetivamente, sem fugir do tema central."}
- ${st ? "Use EXCLUSIVAMENTE o repertório e a intervenção. Não introduza conceitos, números, exemplos ou argumentos de fora. Se não houver base, diga que o repertório não cobre e peça o dado." : "Não invente números, estudos, nomes de pessoas reais nem notícias."}
- Tom sério, preciso e respeitoso. No máximo 4 frases por fala.
- A última fala é de ${med.name}: agradece em uma frase e retoma a pauta do tema central.
Responda SOMENTE com JSON: [{"quem":"nome exato de quem fala","texto":"..."}], de 2 a 5 itens.`;
}

async function respostaIA(ch, it) {
  try {
    const r = await SMP.json(respostaPrompt(ch, it));
    if (!Array.isArray(r)) return null;
    const med = mediador(ch), byName = (n) => ch.cast.find((a) => norm(a.name) === norm(String(n || ""))) || ch.cast.find((a) => norm(String(n || "")).includes(norm(a.name.split(" ")[0])));
    const ls = r.map((x) => x && byName(x.quem) && typeof x.texto === "string" && x.texto.trim() ? { w: byName(x.quem), k: "say", t: x.texto.trim().slice(0, 900) } : null).filter(Boolean).slice(0, 6);
    ls.forEach((L) => { if (L.w !== med) L.to = med; });
    return ls.length ? ls : null;
  } catch (e) {
    smpBad = Date.now() + (e && e.code === "rate_limited" ? 6e4 : 15e3);
    return null;
  }
}

// Chamado pelo laço de reprodução para cada item da fila do público.
// Perguntas e mãos levantadas: a mediação anuncia na hora e a IA responde em seguida
// (uma linha "wait" segura a fila até a resposta chegar; se demorar, entra a resposta-modelo).
function replyLines(ch, it) {
  const d = isDaily(ch);
  if (it.type === "topic" && (d || ch.central)) {
    St.T = ch.central ? `${ch.central} — foco: ${it.text}` : it.text;
    St.tc = 2;
    return [{ w: mediador(ch), k: "say", t: `${it.u || "Participante"} pede foco em “${it.text}”, dentro do tema central${ch.central ? ` (${ch.central})` : ""}. Vamos aprofundar esse ponto.` }];
  }
  if (it.type !== "ask" && it.type !== "hand") return d ? [] : reply(ch, it);
  const gravou = it.type === "hand" ? registrarDado(ch, it) : false;
  const fb = respostaModelo(ch, it, gravou);
  if (!SMP || Date.now() < smpBad) return !d && it.type === "ask" && !estrito(ch) ? reply(ch, it) : fb;
  return [fb[0], { k: "wait", w: fb[0].w, p: respostaIA(ch, it), fb: fb.slice(1) }];
}
