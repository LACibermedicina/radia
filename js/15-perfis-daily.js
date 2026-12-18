/* perfis do sistema: radIA (podcast) e dAIly (reunião de analistas-investidores) */
// radIA: podcast com apresentadores de IA, no estúdio.
// dAIly: reunião estilo Shark Tank entre analistas-investidores de IA, numa sala de reunião,
// avaliando um tema central só com o repertório da sala.
let KIND = (() => {
  try {
    return localStorage.getItem("radia_kind") === "daily" ? "daily" : "radia";
  } catch (_) {
    return "radia";
  }
})();
const isDaily = (ch) => !!ch && ch.kind === "daily";
// Repertório estrito (padrão): a IA só usa anotações, fontes e dados trazidos na sala.
const estrito = (ch) => ch.strict !== false;

const HOME_TXT = {
  radia: { p: "Descreva sua estação: o tema central, dias e horários. Depois você personaliza tudo.", ph: "Ex.: Podcast sobre saúde mental no trabalho, seg a sex às 8h, convidados: uma psiquiatra e um gestor de RH", go: "Criar canal" },
  daily: { p: "Descreva a reunião: o tema central que os analistas-investidores vão avaliar e, se quiser, os convidados. Depois inclua o repertório (dados, números, documentos).", ph: "Ex.: Análise da viabilidade de uma rede de clínicas populares no Nordeste, convidados: um médico gestor e uma investidora-anjo", go: "Criar sala" }
};
function setKind(k) {
  KIND = k === "daily" ? "daily" : "radia";
  try {
    localStorage.setItem("radia_kind", KIND);
  } catch (_) {
  }
  document.querySelectorAll("[data-kind]").forEach((b) => b.classList.toggle("on", b.dataset.kind === KIND));
  const t = HOME_TXT[KIND], p = document.querySelector("#prompt > p");
  if (p) p.textContent = t.p;
  $("#pi").placeholder = t.ph;
  $("#go").textContent = t.go;
  document.body.dataset.home = KIND;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-kind]");
  if (b) setKind(b.dataset.kind);
});
setKind(KIND);

// ---------- tema central e convidados a partir do prompt de criação ----------
function centralDe(p) {
  const s = p.split(/,?\s*(?:com\s+)?convidad[oa]s?\s*:/i)[0];
  const m = s.match(/(?:sobre|análise d[aeo]s?|analisar|avaliar|avaliação d[aeo]s?|discutir|debater)\s+(.+)/i);
  return ((m ? m[1] : s).replace(/,?\s+(?:toda|todas|tod[ao]s?\s+as|seg|ter|qua|qui|sex|sáb|sab|dom)\b.*$/i, "").replace(/\s+às?\s+\d{1,2}\s*h.*$/i, "").replace(/[,.;:\s]+$/, "").trim().slice(0, 160)) || "tema da reunião";
}
const convidadosDe = (p) => {
  const m = p.match(/convidad[oa]s?\s*:\s*(.+)$/i);
  return m ? m[1].trim() : "";
};

// ---------- sala dAIly ----------
const D_CAST = [
  ["host", "Helena Prado", "🧭", "Mediadora da reunião dAIly. Conduz a pauta, dá a palavra, cobra objetividade e faz a síntese de cada rodada.", "Assertiva, imparcial, consciência alta", 1.02, 1, {}],
  ["analyst", "Rafael Monteiro", "💰", "Analista-investidor de finanças.", "Cético, orientado a números", 0.86, 1, { area: "Finanças", lente: "retorno sobre o investimento, receitas, custos, margens, fluxo de caixa e prazo de retorno" }],
  ["analyst", "Bianca Sato", "📈", "Analista-investidora de mercado.", "Curiosa, orientada ao cliente", 1.12, 1.03, { area: "Mercado", lente: "tamanho e crescimento do mercado, clientes, concorrência e diferenciação" }],
  ["analyst", "Otávio Reis", "⚙️", "Analista-investidor de operações.", "Pragmático, detalhista", 0.95, 0.98, { area: "Operações", lente: "execução, equipe, processos, fornecedores e capacidade de escalar" }],
  ["analyst", "Carla Nunes", "⚖️", "Analista-investidora de risco.", "Prudente, analítica", 1, 0.97, { area: "Risco e regulação", lente: "riscos, exigências regulatórias e jurídicas, cenários adversos e mitigação" }]
];
function perfilAnalista(a, central) {
  return a.role === "host" ? `Você é ${a.name}, mediadora da reunião dAIly sobre "${central}". Conduz a pauta, dá a palavra aos analistas, recebe as mãos levantadas, cobra objetividade e fecha cada rodada com uma síntese. Imparcial: não opina sobre investir.` : `Você é ${a.name}, analista-investidor(a) da reunião dAIly sobre "${central}", responsável pela lente de ${a.area}: ${a.lente}. Avalia com rigor e usa somente os dados do repertório da reunião. Ao fim de cada rodada dá um parecer (dentro, fora ou preciso de mais dados), sempre com a condição ou o motivo.`;
}
function mkDaily(p, pub) {
  const k0 = KIND;
  KIND = "radia";
  const c = mk(p, pub); // reaproveita id, agenda e estrutura da estação
  KIND = k0;
  const central = centralDe(p);
  c.kind = "daily";
  c.central = central;
  c.niche = central.slice(0, 60);
  c.name = "dAIly " + central.split(" ").slice(0, 3).join(" ");
  c.tom = "serio";
  c.strict = true;
  c.sched = c.sched.map((s, i) => ({ ...s, t: ["Rodada de análise", "Pitch e perguntas", "Números e riscos", "Rodada de análise", "Decisão de investimento"][i % 5] + " · " + central.slice(0, 40) }));
  c.cast = D_CAST.map(([role, name, icon, trait, psy, pitch, rate, x], i) => {
    const a = { id: "d" + i, role, name, icon, trait, psy, pitch, rate, vi: i, k: 1.6 + i * 0.6, color: COL[i % 6], reg: "sp", v: "", style: "nurbs", size: 1, act: "", ...x };
    a.prompt = perfilAnalista(a, central);
    return a;
  });
  c.ads = [];
  c.convDesc = convidadosDe(p);
  return c;
}

// ---------- cenário: sala de reunião ----------
function telao(ch) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 1024, 256);
  g.addColorStop(0, "#0b1d33");
  g.addColorStop(1, "#13324f");
  x.fillStyle = g;
  x.fillRect(0, 0, 1024, 256);
  x.fillStyle = "#7dd3fc";
  x.font = "bold 46px system-ui, sans-serif";
  x.fillText("dAIly · reunião de análise", 40, 78);
  x.fillStyle = "#e5edf5";
  x.font = "34px system-ui, sans-serif";
  const t = ch.central || ch.niche, words = t.split(" ");
  let line = "", y = 140;
  for (const w of words) {
    if (x.measureText(line + w).width > 940 && line) {
      x.fillText(line.trim(), 40, y);
      line = "";
      y += 44;
      if (y > 230) break;
    }
    line += w + " ";
  }
  if (y <= 230) x.fillText(line.trim(), 40, y);
  return new THREE.CanvasTexture(c);
}
// Chamado por buildStage quando a sala é dAIly. Banca de analistas atrás da mesa,
// mediadora na lateral e a posição do participante (pitch) à frente.
function buildDaily(ch) {
  const S = THREE.MeshStandardMaterial;
  const tb = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.16, 1.6), new S({ color: 3816776, roughness: 0.5 }));
  tb.position.set(0, -0.5, -0.9);
  stg.add(tb);
  tblM = tb;
  const pe = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.9, 0.08), new S({ color: 2368548 }));
  pe.position.set(0, -0.95, -0.12);
  stg.add(pe);
  const tv = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.6), new THREE.MeshBasicMaterial({ map: telao(ch) }));
  tv.position.set(0, 2.1, -4.2);
  stg.add(tv);
  const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.04, 40), new S({ color: 1402304, emissive: 1402304, emissiveIntensity: 0.35 }));
  spot.position.set(0, -0.98, 2.6);
  stg.add(spot);
  {
    const sp = iconSprite("chat");
    sp.position.set(0, 0.6, 2.6);
    sp.scale.set(0.95, 0.95, 1);
    stg.add(sp);
    askSp = sp;
  }
  const med = ch.cast.find((a) => a.role === "host") || ch.cast[0], banca = ch.cast.filter((a) => a !== med), m = banca.length;
  ch.cast.forEach((a, i) => {
    let x, z;
    if (a === med) {
      x = -4.3;
      z = 0.6;
    } else {
      const j = banca.indexOf(a), f = m > 1 ? j / (m - 1) : 0.5;
      x = -2.9 + 5.8 * f;
      z = -2 - 0.35 * Math.sin(Math.PI * f);
    }
    const o = blob2(a);
    o.position.set(a.px ?? x, 0.3, a.pz ?? z);
    o.scale.setScalar(0.72 * (a.size || 1));
    o.userData.by = 0.3;
    const ic = sprite(a.icon);
    ic.scale.set(1.1, 1.1, 1);
    o.add(ic);
    stg.add(o);
    const cad = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.9), new S({ color: 1710618 }));
    cad.position.set(o.position.x, -0.8, o.position.z);
    stg.add(cad);
    A[a.id] = { m: o, a, c: cad, l: mkLabel(o, a.icon + " " + a.name + (a.area ? " · " + a.area : ""), i) };
  });
  beam = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 16777215, transparent: true, opacity: 0 }));
  stg.add(beam);
  applyGfx(ch);
  tblM.material.color.setHex(3816776);
}

// ---------- textos de tela conforme o perfil ----------
function stageKind(ch) {
  const d = isDaily(ch);
  document.body.dataset.kind = d ? "daily" : "radia";
  const live = document.querySelector("#top .live");
  if (live) live.textContent = d ? "● EM REUNIÃO" : "● AO VIVO";
  $("#snd").textContent = d ? "🔊 Abrir reunião" : "🔊 Entrar no ar";
  const hd = document.querySelector("#panel .hd b");
  if (hd) hd.textContent = d ? "Reunião ao vivo" : "Mesa ao vivo";
  const cap = $("#cap");
  if (cap && d) cap.innerHTML = `<span class="mu">${esc("Toque em “Abrir reunião” para acompanhar a banca de analistas. Levante a mão para trazer dados ou direcione a pergunta a um analista.")}</span>`;
  $("#qt").placeholder = d ? "Pergunta para a banca ou dado para incluir (levante a mão)" : "Pergunta, pedido de música ou tema";
  document.querySelectorAll('#ab [data-q="music"], #ab [data-q="act"]').forEach((b) => b.style.display = d ? "none" : "");
  const tp = document.querySelector('#ab [data-q="topic"]');
  if (tp) tp.textContent = d ? "🎯 Focar um ponto do tema" : "🎯 Mudar tema";
}

// ---------- roteiro da rodada (sem IA, ou base para a IA reescrever) ----------
// Nada aleatório: cada analista fala pela sua lente e só cita registros do repertório.
const areaDe = (a) => a.area || (a.role === "guest" ? "convidado(a)" : "análise geral");
const lenteDe = (a) => a.lente || a.area || "o tema em análise";
function repertorioLinhas(ch) {
  const nt = (ch.src.notes || "").split(/[.!?\n]+/).map((s) => s.trim()).filter((s) => s.length > 8);
  return nt.concat(typeof mem === "function" ? mem(ch).dados.map((d) => d.t) : []);
}
function segDaily(ch, n) {
  const T = St.tc > 0 ? (St.tc--, St.T) : topicNow(ch);
  const med = ch.cast.find((a) => a.role === "host") || ch.cast[0];
  const an = ch.cast.filter((a) => a !== med).slice(0, 6), nt = repertorioLinhas(ch);
  const pt = (k) => nt.length ? nt[(n * (an.length + 1) + k) % nt.length] : null;
  const out = [];
  out.push({ w: med, k: "say", t: n ? `Retomando a reunião dAIly. Rodada ${n + 1}, tema central: ${T}.` : `Bom dia a todos. Abrimos a reunião dAIly. O tema central em análise é ${T}. Cada analista avalia pela sua lente e só com dados do repertório da reunião.` });
  out.push({ w: med, k: "say", t: nt.length ? `O repertório da reunião tem ${nt.length} registros. Vamos aos fatos, lente por lente.` : `O repertório da reunião ainda está vazio. Quem tiver números ou documentos sobre ${T}, levante a mão para incluir.` });
  an.forEach((a, i) => {
    const q = pt(i);
    out.push({ w: med, k: "say", to: a, t: `${a.name}, pela ótica de ${areaDe(a)}: como você lê ${T}?` });
    out.push({ w: a, k: "calc", t: `Analisando ${lenteDe(a)}.` });
    out.push({ w: a, k: "say", to: med, t: q ? `Pela ótica de ${areaDe(a)}, o repertório registra: ${q}. Isso entra na minha análise de ${lenteDe(a)}.` : `Pela ótica de ${areaDe(a)}, o repertório ainda não traz dados sobre ${lenteDe(a)}. Sem isso, não consigo avaliar com segurança.` });
  });
  if (an.length > 1) {
    const a = an[n % an.length], b = an[(n + 1) % an.length], q = pt(an.length);
    out.push({ w: a, k: "say", to: b, t: `${b.name}, pergunta direta: na sua lente de ${areaDe(b)}, o que poderia invalidar a minha leitura?` });
    out.push({ w: b, k: "say", to: a, t: q ? `O ponto de atenção que o repertório levanta é: ${q}.` : `Só consigo responder com dados de ${areaDe(b)} no repertório.` });
  }
  out.push({ w: med, k: "say", t: "Antes dos pareceres: alguém quer trazer um dado novo? Levante a mão." });
  an.forEach((a) => out.push({ w: a, k: "say", to: med, t: nt.length ? `Meu parecer nesta rodada: preciso de mais dados de ${areaDe(a)} antes de entrar.` : `Meu parecer: fora, por enquanto, até termos dados de ${areaDe(a)} no repertório.` }));
  out.push({ w: med, k: "say", t: `Síntese da rodada ${n + 1}: avaliamos ${T} pelas lentes de ${an.map(areaDe).join(", ")}. ${nt.length ? "Seguimos com os pontos em aberto na próxima rodada." : "Precisamos de dados no repertório para avançar."}` });
  out.T = T;
  out.n = n;
  return out;
}
