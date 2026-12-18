/* editor / instalação / administração */
let ed = null, tab = 0;
const TABS = ["Estação", "Avatares", "Repertório", "Anúncios", "Pacote", "Importar", "Equipe", "Visual", "Convidados"];
function openEditor(ch, fresh) {
  if (!can(ch)) return denied();
  ed = ch;
  tab = 0;
  edAv = 0;
  $("#modal").style.display = "block";
  rEd(fresh);
}
const F = (k, v, l, ty) => `<label>${l}</label>${ty == "ta" ? `<textarea data-k="${k}">${esc(v)}</textarea>` : `<input type="text" data-k="${k}" value="${esc(v)}">`}`;
function rEd(fresh) {
  const c = ed, V = voices();
  let b = "";
  if (tab == 0) b = `<p class="mu">Perfil: <b>${isDaily(c) ? "💼 dAIly · reunião de analistas-investidores" : "🎙️ radIA · podcast"}</b></p>` + F("name", c.name, isDaily(c) ? "Nome da sala" : "Nome da estação") + F("central", c.central || "", "Tema central (todos discutem só isto; vazio = segue o quadro do dia)") + `<label><input type="checkbox" data-k="strict" ${c.strict !== false ? "checked" : ""}> Usar somente o repertório (nenhum argumento ou conceito de fora)</label>` + F("niche", c.niche, "Nicho") + `<label>Apresentador principal</label><select data-k="lead" data-n="1"><option value="0" ${c.lead ? "" : "selected"}>${esc(c.cast[0].name)}</option><option value="1" ${c.lead ? "selected" : ""}>${esc(c.cast[1].name)}</option></select><label><input type="checkbox" data-k="pub" ${c.pub ? "checked" : ""}> canal público</label><label>Tom das falas (IA)</label><select data-k="tom"><option value="serio" ${c.tom !== "leve" ? "selected" : ""}>Sério e aprofundado</option><option value="leve" ${c.tom === "leve" ? "selected" : ""}>Descontraído, com humor</option></select><p class="mu">Prompt original: ${esc(c.prompt)}</p><button class='g' data-a='th'>🎭 Adaptar elenco ao tema</button>`;
  if (tab == 1) b = `<p class="mu">${V.length ? `${V.length} vozes pt-BR no seu aparelho, as mais naturais primeiro.` : "Nenhuma voz pt-BR encontrada; o navegador usa a padrão."}</p>` + c.cast.map((a, i) => `<details ${i === edAv ? "open" : ""}><summary>${esc(a.icon)} ${esc(a.name)} <span class="mu">${a.role}</span></summary>${F(`cast.${i}.name`, a.name, "Nome")}${F(`cast.${i}.icon`, a.icon, "Ícone (emoji)")}${F(`cast.${i}.trait`, a.trait, "Característica", "ta")}${F(`cast.${i}.psy`, a.psy, "Perfil psicológico")}
   <label>Sotaque e gírias</label><select data-k="cast.${i}.reg">${Object.keys(RN).map((k) => `<option value="${k}" ${a.reg == k ? "selected" : ""}>${RN[k]}</option>`).join("")}</select>
   <label>Voz</label><select data-k="cast.${i}.v"><option value="">Automática</option>${V.map((v) => `<option ${a.v == v.name ? "selected" : ""}>${esc(v.name)}</option>`).join("")}</select>
   <label>Tom</label><input type="range" min=".6" max="1.5" step=".05" value="${a.pitch}" data-k="cast.${i}.pitch"><label>Velocidade</label><input type="range" min=".7" max="1.4" step=".05" value="${a.rate}" data-k="cast.${i}.rate">
   <label>Estilo visual</label><select data-k='cast.${i}.style'>${Object.entries(STY).map(([k, v]) => `<option value='${k}' ${a.style == k ? "selected" : ""}>${v}</option>`).join("")}</select><label>Tamanho / forma</label><input type='range' min='.6' max='1.4' step='.05' value='${a.size}' data-k='cast.${i}.size'>${F(`cast.${i}.act`, a.act, "Ação personalizada (duplo clique no avatar)")}${F(`cast.${i}.prompt`, a.prompt, "Prompt detalhado do perfil", "ta")}<label>Cor</label> <input type='color' value='${a.color}' data-k='cast.${i}.color'> <button class='g' data-a='ou' data-i='${i}'>▶ Ouvir</button> <button class='g' data-a='gp' data-i='${i}'>↻ Gerar perfil</button></details>`).join("");
  if (tab == 2) b = `<p class="mu">Os agentes usam estes temas, links e notas como repertório de conversa. Eles citam o nome do site e as suas notas, mas não leem o conteúdo das páginas.</p>${F("src.themes", c.src.themes, "Temas (um por linha ou separados por vírgula)", "ta")}${F("src.links", c.src.links, "Links de fontes (um por linha)", "ta")}${F("src.notes", c.src.notes, "Conteúdos e notas (frases que os agentes devem usar)", "ta")}`;
  if (tab == 3) b = `<p class="mu">Os comerciais entram após cada bloco, lidos por ${esc(c.cast[4].name)}.</p>` + c.ads.map((a, i) => `<div class="ag" style="display:block">${F(`ads.${i}.n`, a.n, "Anunciante")}${F(`ads.${i}.t`, a.t, "Texto do anúncio", "ta")}<button class="g" data-a="rmad" data-i="${i}">Remover</button></div>`).join("") + `<button class="g" data-a="addad">+ Novo anúncio</button>`;
  if (tab == 4) b = `<p class="mu">Pacote de instalação: copie para guardar ou levar a estação para outro navegador.</p><textarea readonly style="height:120px" id="pk">${esc(JSON.stringify(c))}</textarea><div class="row"><button class="g" data-a="cpk">Copiar pacote</button></div><label>Importar pacote</label><textarea id="imp"></textarea><button class="g" data-a="imp">Importar canal</button>`;
  if (tab == 5) b = impUI();
  if (tab == 1) b = avUI();
  if (tab == 6) b = teamUI();
  if (tab == 7) b = visUI();
  if (tab == 8) b = guestUI();
  $("#mb").innerHTML = `<h2>${fresh ? "Instalar estação" : "Administração do canal"}</h2><div class="row">${TABS.map((t, i) => `<button class="g ${i == tab ? "on" : ""}" data-a="tab" data-i="${i}">${t}</button>`).join("")}</div><div style="margin-top:10px">${b}</div><div class="row"><button data-a="go">${fresh ? "Instalar e ir ao ar" : "Salvar e ir ao ar"}</button><button class="g" data-a="close">Fechar</button></div>`;
}
const M = $("#modal");
M.addEventListener("input", (e) => {
  const t = e.target, k = t.dataset.k;
  if (!k || !ed) return;
  let v = t.type == "checkbox" ? t.checked : t.value;
  if (t.type == "range" || t.dataset.n) v = +v;
  const ks = k.split("."), l = ks.pop();
  let o = ed;
  ks.forEach((x) => o = o[x]);
  o[l] = v;
  save();
  if (mode === "stage" && cur === ed && /^cast\.\d+\.(style|color|icon|name|size)$/.test(k)) buildStage(cur);
});
M.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]");
  if (!b) return;
  const a = b.dataset.a, i = +b.dataset.i, c = ed || M._ch;
  if (a == "close") hide();
  else if (a == "tab") {
    tab = i;
    rEd();
  } else if (a == "enter") location.hash = "live-" + c.id;
  else if (a == "adm") location.hash = "admin-" + c.id;
  else if (a == "cfgm") openEditor(c);
  else if (a == "cp") copy(shareUrl(c.id), b);
  else if (a == "ou") {
    const x = ed.cast[i];
    St.audio = true;
    try {
      speechSynthesis.cancel();
    } catch (_) {
    }
    speak(x, `${REG[x.reg][0]}! Aqui é ${x.name}, e essa é a minha voz na ${ed.name}.`);
    St.audio = !!St.run && St.audio && false;
  } else if (a == "addad") {
    ed.ads.push({ n: "", t: "" });
    rEd();
    save();
  } else if (a == "rmad") {
    ed.ads.splice(i, 1);
    rEd();
    save();
  } else if (a == "cpk") copy($("#pk").value, b);
  else if (a == "imp") {
    try {
      const x = fix(JSON.parse($("#imp").value));
      x.id = x.id + "-" + Math.random().toString(36).slice(2, 5);
      chans.push(x);
      save();
      openModal(x);
      buildHome();
    } catch (_) {
      alert("Pacote inválido.");
    }
  } else if (a == "go") {
    save();
    const id = c.id;
    if (location.hash === "#live-" + id || location.hash === "#admin-" + id) {
      hide();
      openStage(c, isAdmin);
    } else location.hash = "live-" + id;
  }
});
$("#go").onclick = () => {
  const p = $("#pi").value.trim();
  if (!p) return $("#pi").focus();
  const c = mk(p, !$("#priv").checked);
  if (!U) return loginBox("Entre para criar estações");
  if (U.limits && U.limits.maxCh != null && !["root", "admin"].includes(U.role) && chans.filter((q) => q.owner === U.u).length >= U.limits.maxCh) {
    logAct("criação bloqueada", "limite de estações");
    return toast("Limite de estações atingido");
  }
  c.owner = U.u;
  chans.push(c);
  logAct("criou estação", c.name);
  save();
  $("#pi").value = "";
  buildHome();
  openEditor(c, true);
  // convidados descritos no prompt ("convidados: ..."): abre a aba e já pede as sugestões
  const cv = convidadosDe(p);
  if (cv) {
    c.convDesc = cv;
    tab = 8;
    rEd(true);
    sugerir(c);
  }
};
$("#back").onclick = () => {
  location.hash = "";
};
