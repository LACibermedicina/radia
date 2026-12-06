/* falas geradas por IA: reescreve as falas de cada bloco com o modelo, em segundo plano */
// Usa o mesmo recurso "sample" da tradução (SMP). Sem IA, ou se ela demorar/falhar, fica o texto-modelo.
const AI_TIMEOUT = 20e3;
const ROLE_PT = { host: "apresentador(a) principal", cohost: "co-apresentador(a) humorista", composer: "compositor(a) de vinhetas", doctor: "especialista em saúde", platform: "representante da plataforma parceira e locutor(a) de comerciais", musician: "músico(a)", guest: "convidado(a) da equipe" };

function aiPrompt(ch, lines, idx) {
  const cast = ch.cast.map((a) => `- ${a.name} (${ROLE_PT[a.role] || a.role}; sotaque ${RN[a.reg] || "neutro"}): ${a.trait} Perfil: ${a.psy}.`).join("\n");
  const ord = [...new Set(ch.cast.flatMap((a) => {
    const o = a.owner || ch.owner, x = o && users.find((v) => v.u === o);
    return x && x.orders ? x.orders : [];
  }))];
  const notes = (ch.src.notes || "").slice(0, 1500), links = (ch.src.links || "").split("\n").map(dom).filter(Boolean).slice(0, 6).join(", ");
  const script = idx.map((i, k) => {
    const L = lines[i];
    return { n: k, fala: L.w.name, para: L.to ? L.to.name : null, roteiro: L.t };
  });
  return `Você escreve as falas de um programa de rádio ao vivo em português do Brasil, apresentado por personagens de IA.
Estação: ${ch.name}. Tema da estação: ${ch.niche}.
Elenco:
${cast}
${notes ? `Anotações da produção (use como fonte, sem inventar além disso):
${notes}
` : ""}${links ? `Fontes da casa: ${links}
` : ""}${ord.length ? `Ordens de conduta que TODAS as falas devem respeitar:
${ord.join("\n")}
` : ""}
Abaixo está o roteiro de um bloco, em ordem. Reescreva cada fala para soar natural, espontânea e específica sobre o assunto, mantendo quem fala, para quem fala, a intenção e a ordem. Regras:
- Cada fala com no máximo 2 frases curtas (até 40 palavras), para ser lida em voz alta.
- Mantenha a personalidade e o sotaque regional de cada personagem, sem exagerar nas gírias.
- Não invente números, estudos, nomes de pessoas reais nem notícias. Nada de conselho médico individual.
- Falas da especialista em saúde são educativas e lembram de procurar um profissional quando fizer sentido.
- Sem emojis, sem marcações, sem aspas em volta da fala.
Responda SOMENTE com um array JSON de ${idx.length} strings, na mesma ordem.
Roteiro:
${JSON.stringify(script)}`;
}

// Reescreve as falas ("say") de um bloco. Devolve sempre o bloco (reescrito ou como veio).
async function aiLines(ch, lines) {
  if (!SMP || Date.now() < smpBad) return lines;
  const idx = lines.map((L, i) => L.k === "say" && L.t && L.w ? i : -1).filter((i) => i >= 0);
  if (!idx.length) return lines;
  try {
    const out = await Promise.race([SMP.json(aiPrompt(ch, lines, idx)), sleep(AI_TIMEOUT).then(() => null)]);
    if (Array.isArray(out) && out.length === idx.length && out.every((s) => typeof s === "string" && s.trim() && s.length < 500)) {
      idx.forEach((i, k) => {
        lines[i].t = out[k].trim();
      });
    }
  } catch (e) {
    smpBad = Date.now() + (e && e.code === "rate_limited" ? 6e4 : 15e3);
  }
  return lines;
}
