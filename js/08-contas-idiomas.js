/* contas, permissões, equipe, idiomas, painel da estação */
let U = null, users = [], LANG = "pt";
try {
  users = JSON.parse(localStorage.getItem("radia_users") || "[]");
  const s = localStorage.getItem("radia_sess");
  if (s) U = users.find((x) => x.u === s) || null;
  LANG = localStorage.getItem("radia_lang") || "pt";
} catch (e) {
}
const ROOT = { u: "root", salt: "radia.root", h: "99a8f1e11088d88ac27206cfffc97d5bfff3482bddb2fa8a1437c2d42beeabf3", role: "root" };
{
  const r = users.find((x) => x.u === "root");
  if (r) {
    r.salt = ROOT.salt;
    r.h = ROOT.h;
    r.role = "root";
  } else users.push({ ...ROOT });
}
try {
  const s = localStorage.getItem("radia_sess");
  if (s) U = users.find((x) => x.u === s) || null;
} catch (e) {
}
const can = (ch) => !!U && (U.role === "root" || U.role === "admin" || (!U.limits || !U.limits.noEdit) && (ch.owner === U.u || (ch.team || []).includes(U.u)));
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
function denied() {
  toast("Sem permissão para configurar esta estação");
}
const FL = { pt: ["🇧🇷", "Português (Brasil)"], es: ["🇪🇸", "Español"], en: ["🇺🇸", "English"], gn: ["🇵🇾", "Avañe’ẽ (Guaraní)"], zh: ["🇨🇳", "中文"] };
function buildTB() {
  let d = $("#tb");
  if (!d) {
    d = document.createElement("div");
    d.id = "tb";
    d.className = "card";
    document.body.appendChild(d);
    d.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.l) setLang(b.dataset.l);
      else if (b.dataset.u === "in") loginBox();
      else if (b.dataset.u === "reset") resetAll();
      else if (b.dataset.u === "usr") usersBox();
      else if (b.dataset.u === "pw") pwBox();
      else if (b.dataset.u === "out") {
        if (SRV()) DB.auth.logout().catch(() => {
        });
        else logAct("logout", "");
        unbeat();
        U = null;
        try {
          localStorage.removeItem("radia_sess");
        } catch (_) {
        }
        buildTB();
        route();
      }
    };
  }
  d.innerHTML = Object.entries(FL).map(([k, f]) => `<button class='g ${k === LANG ? "on" : ""}' data-l='${k}' title='${f[1]}' style='font-size:18px;padding:1px 6px'>${f[0]}</button>`).join("") + `<button class='g' data-u='reset' title='Restaurar layout' style='font-size:16px;padding:1px 7px'><svg class='ic3' style='width:22px;height:22px'><use href='#i-reset'/></svg></button>` + (U ? `<span style='font-size:12px'>👤 ${esc(U.u)}${U.role === "root" ? " ♛" : U.role === "admin" ? " ★" : ""}</span>${U.role === "root" ? `<button class='g' data-u='usr' title='Usuários'><svg class='ic3' style='width:22px;height:22px'><use href='#i-shield'/></svg></button>` : ""}${SRV() && U.role !== "root" ? `<button class='g' data-u='pw' title='Trocar senha' style='padding:1px 7px'>🔑</button>` : ""}<button class='g' data-u='out'>Sair</button>` : `<button data-u='in'>Entrar</button>`);
}
function loginBox(msg) {
  let m = $("#lgn");
  if (!m) {
    m = document.createElement("div");
    m.id = "lgn";
    m.className = "card";
    m.style.cssText = "left:50%;top:50%;transform:translate(-50%,-50%);width:min(320px,90vw);z-index:15";
    document.body.appendChild(m);
    m.innerHTML = `<div class='hd'><b>radIA.M3D</b><button class='g' data-x='1'>✕</button></div><p class='mu' id='lm' style='font-size:12px'></p><label>Usuário</label><input type='text' id='lu' autocomplete='username'><label>Senha</label><input type='password' id='lp' autocomplete='current-password'><div class='row'><button data-k='in'>Entrar</button><button class='g' data-k='up'>Criar conta</button></div>`;
    m.onclick = async (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.x) return m.remove();
      const u = $("#lu").value.trim().toLowerCase(), p = $("#lp").value;
      // Com servidor: login e cadastro validados lá (senha nunca é conferida no navegador).
      if (SRV() && (b.dataset.k === "up" || b.dataset.k === "in")) {
        if (b.dataset.k === "up" && (!/^[a-z0-9_]{3,20}$/.test(u) || p.length < 6)) return toast("Usuário: 3-20 letras minúsculas, números ou _; senha com 6+ caracteres");
        b.disabled = true;
        try {
          const r = b.dataset.k === "up" ? await DB.auth.signup(u, p) : await DB.auth.login(u, p);
          login(srvUser(r.user), true);
          if (b.dataset.k === "up") toast("Conta criada. Você já está dentro.");
          if (r.rootDefault) toast("Atenção: o root ainda usa a senha padrão. Troque com set-root-password.js");
        } catch (err) {
          toast(err.message || "Falha no login");
        } finally {
          b.disabled = false;
        }
        return;
      }
      if (b.dataset.k === "up") {
        if (!/^[a-z0-9_]{3,20}$/.test(u) || p.length < 6) return toast("Usuário: 3-20 letras minúsculas, números ou _; senha com 6+ caracteres");
        if (users.some((x2) => x2.u === u)) return toast("Usuário já existe");
        const salt = Math.random().toString(36).slice(2), x = { u, salt, h: await sha(salt + p), role: "user" };
        users.push(x);
        userSave(x);
        logAct("cadastro", "conta criada", u);
        login(x);
        toast("Conta criada. Você já está dentro.");
      } else if (b.dataset.k === "in") {
        const x = users.find((v) => v.u === u);
        if (!x || x.h !== await sha(x.salt + p)) {
          logAct("login falhou", 'tentativa com "' + u + '"', u || "anon");
          return toast("Usuário ou senha inválidos");
        }
        if (x.status === "suspended") {
          logAct("login bloqueado", "conta suspensa", x.u);
          return toast("Conta suspensa pelo root");
        }
        login(x);
      }
    };
  }
  $("#lm").textContent = msg || "";
}
// Troca da própria senha (só com servidor; o root troca pelo set-root-password.js).
function pwBox() {
  let m = $("#pwb");
  if (m) return;
  m = document.createElement("div");
  m.id = "pwb";
  m.className = "card";
  m.style.cssText = "left:50%;top:50%;transform:translate(-50%,-50%);width:min(320px,90vw);z-index:15";
  m.innerHTML = `<div class='hd'><b>Trocar senha</b><button class='g' data-x='1'>✕</button></div><label>Senha atual</label><input type='password' id='pwo' autocomplete='current-password'><label>Nova senha</label><input type='password' id='pwn' autocomplete='new-password'><div class='row'><button data-k='ok'>Salvar</button></div>`;
  document.body.appendChild(m);
  m.onclick = async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.x) return m.remove();
    const n = $("#pwn").value;
    if (n.length < 6) return toast("Senha com 6+ caracteres");
    try {
      await DB.auth.password($("#pwo").value, n);
      m.remove();
      toast("Senha trocada. Entre de novo com a nova senha.");
      U = null;
      buildTB();
      route();
      loginBox();
    } catch (err) {
      toast(err.message || "Falha ao trocar a senha");
    }
  };
}
function login(x) {
  U = x;
  logAct("login", "");
  beat();
  try {
    localStorage.setItem("radia_sess", x.u);
  } catch (_) {
  }
  const m = $("#lgn");
  if (m) m.remove();
  buildTB();
  route();
}
const DICT = {
  "Descreva sua estação: nicho, dias e horários. Depois você personaliza tudo.": ["Describe your station: niche, days and times. Then customize everything.", "Describe tu estación: nicho, días y horarios. Luego personalizas todo.", "", "描述你的电台：主题、日期和时间，之后可自定义一切。"],
  "Ex.: Rádio sobre saúde e bem-estar com médicos convidados, seg a sex às 8h": ["E.g.: Radio about health and wellness with guest doctors, Mon-Fri at 8am", "Ej.: Radio sobre salud y bienestar con médicos invitados, lun a vie a las 8h", "", "例如：关于健康的电台，邀请医生，周一至周五早8点"],
  "privado (só por link)": ["private (link only)", "privado (solo por enlace)", "", "私有（仅限链接）"],
  "Criar canal": ["Create channel", "Crear canal", "", "创建频道"],
  "Início": ["Home", "Inicio", "Ñepyũ", "首页"],
  "● AO VIVO": ["● LIVE", "● EN VIVO", "● KO’ÁGÃ", "● 直播"],
  "Copiar link": ["Copy link", "Copiar enlace", "", "复制链接"],
  "⚙ Config": ["⚙ Settings", "⚙ Ajustes", "", "⚙ 设置"],
  "🔊 Entrar no ar": ["🔊 Go on air", "🔊 Salir al aire", "", "🔊 开始收听"],
  "Admin 3D": ["3D Admin", "Admin 3D", "", "3D 管理"],
  "Ver estúdio": ["View studio", "Ver estudio", "", "查看演播室"],
  "Mesa ao vivo": ["Live table", "Mesa en vivo", "", "直播桌"],
  "Interagir": ["Interact", "Interactuar", "", "互动"],
  "Para": ["To", "Para", "", "发给"],
  "Todos": ["Everyone", "Todos", "Opavave", "所有人"],
  "Perguntar": ["Ask", "Preguntar", "Porandu", "提问"],
  "🎵 Pedir música": ["🎵 Request music", "🎵 Pedir música", "", "🎵 点歌"],
  "🎯 Mudar tema": ["🎯 Change topic", "🎯 Cambiar tema", "", "🎯 换话题"],
  "⚡ Ação do avatar": ["⚡ Avatar action", "⚡ Acción del avatar", "", "⚡ 角色动作"],
  "Anotações": ["Notes", "Notas", "", "笔记"],
  "Usar nas conversas": ["Use in conversations", "Usar en las conversaciones", "", "用于对话"],
  "Pergunta, pedido de música ou tema": ["Question, music request or topic", "Pregunta, pedido de música o tema", "", "问题、点歌或话题"],
  "Suas anotações da transmissão": ["Your broadcast notes", "Tus notas de la transmisión", "", "你的直播笔记"],
  "Toque em “Entrar no ar” para ouvir a mesa de radialistas.": ["Tap “Go on air” to hear the radio hosts.", "Toca “Salir al aire” para escuchar la mesa de locutores.", "", "点击“开始收听”收听主持人。"],
  "Entrar na estação": ["Enter station", "Entrar a la estación", "", "进入电台"],
  "← Voltar ao início": ["← Back to home", "← Volver al inicio", "← Ñepyũme jeho", "← 返回首页"],
  "Configurar": ["Configure", "Configurar", "", "配置"],
  "Solicitar integração": ["Request to join team", "Solicitar integración", "", "申请加入团队"],
  "Fechar": ["Close", "Cerrar", "Mboty", "关闭"],
  "Estação": ["Station", "Estación", "", "电台"],
  "Avatares": ["Avatars", "Avatares", "", "角色"],
  "Repertório": ["Repertoire", "Repertorio", "", "内容库"],
  "Anúncios": ["Ads", "Anuncios", "", "广告"],
  "Pacote": ["Package", "Paquete", "", "安装包"],
  "Importar": ["Import", "Importar", "", "导入"],
  "Equipe": ["Team", "Equipo", "", "团队"],
  "Instalar e ir ao ar": ["Install and go on air", "Instalar y salir al aire", "", "安装并开播"],
  "Salvar e ir ao ar": ["Save and go on air", "Guardar y salir al aire", "", "保存并开播"],
  "Instalar estação": ["Install station", "Instalar estación", "", "安装电台"],
  "Administração do canal": ["Channel administration", "Administración del canal", "", "频道管理"],
  "Entrar": ["Log in", "Entrar", "Eike", "登录"],
  "Criar conta": ["Sign up", "Crear cuenta", "", "注册"],
  "Usuário": ["Username", "Usuario", "Puruhára", "用户名"],
  "Senha": ["Password", "Contraseña", "Ñe’ẽñemi", "密码"],
  "Sair": ["Log out", "Salir", "Esẽ", "退出"],
  "🎙️ radIA · podcast": ["🎙️ radIA · podcast", "🎙️ radIA · pódcast", "", "🎙️ radIA · 播客"],
  "💼 dAIly · reunião de analistas": ["💼 dAIly · analysts' meeting", "💼 dAIly · reunión de analistas", "", "💼 dAIly · 分析师会议"],
  "Criar sala": ["Create room", "Crear sala", "", "创建会议室"],
  "✋ Levantar a mão": ["✋ Raise hand", "✋ Levantar la mano", "", "✋ 举手"],
  "Convidados": ["Guests", "Invitados", "", "嘉宾"],
  "✨ Sugerir convidados": ["✨ Suggest guests", "✨ Sugerir invitados", "", "✨ 推荐嘉宾"],
  "Quem você quer convidar": ["Who do you want to invite", "A quién quieres invitar", "", "你想邀请谁"],
  "Na mesa agora": ["At the table now", "En la mesa ahora", "", "当前在座"],
  "+ Adicionar à mesa": ["+ Add to the table", "+ Añadir a la mesa", "", "+ 加入会议"],
  "Remover da mesa": ["Remove from the table", "Quitar de la mesa", "", "移出会议"],
  "Reunião ao vivo": ["Live meeting", "Reunión en vivo", "", "会议直播"],
  "● EM REUNIÃO": ["● IN MEETING", "● EN REUNIÓN", "", "● 会议中"],
  "🔊 Abrir reunião": ["🔊 Open meeting", "🔊 Abrir reunión", "", "🔊 开始会议"],
  "🎯 Focar um ponto do tema": ["🎯 Focus on a point", "🎯 Enfocar un punto", "", "🎯 聚焦要点"],
  "Usar somente o repertório (nenhum argumento ou conceito de fora)": ["Use only the repertoire (no outside arguments or concepts)", "Usar solo el repertorio (ningún argumento o concepto externo)", "", "只使用资料库（不引入外部论点或概念）"],
  "Tom das falas (IA)": ["Speech tone (AI)", "Tono de las voces (IA)", "", "语气（AI）"],
  "Sério e aprofundado": ["Serious and in-depth", "Serio y profundo", "", "严肃深入"],
  "Descontraído, com humor": ["Relaxed, with humor", "Relajado, con humor", "", "轻松幽默"],
  "Trocar senha": ["Change password", "Cambiar contraseña", "", "修改密码"],
  "Senha atual": ["Current password", "Contraseña actual", "", "当前密码"],
  "Nova senha": ["New password", "Nueva contraseña", "", "新密码"],
  "Salvar": ["Save", "Guardar", "", "保存"],
  "Entre para criar estações": ["Log in to create stations", "Inicia sesión para crear estaciones", "", "登录后可创建电台"],
  "Sem permissão para configurar esta estação": ["No permission to configure this station", "Sin permiso para configurar esta estación", "", "无权配置此电台"],
  "Conta criada. Você já está dentro.": ["Account created. You are in.", "Cuenta creada. Ya estás dentro.", "", "账号已创建，已登录。"],
  "Usuário ou senha inválidos": ["Invalid username or password", "Usuario o contraseña inválidos", "", "用户名或密码无效"],
  "Pedido de integração enviado": ["Join request sent", "Solicitud de integración enviada", "", "已发送加入申请"]
};
const LI = { en: 0, es: 1, gn: 2, zh: 3 }, NS = /* @__PURE__ */ new WeakMap(), SK = (t) => t === "SCRIPT" || t === "STYLE";
const trs = (s) => {
  if (LANG === "pt") return s;
  const k = s.trim(), d = DICT[k], c = TC[LANG + "|" + k];
  const v = d && d[LI[LANG]] || c || (d && LANG === "gn" ? d[1] : "");
  return v ? s.replace(k, () => v) : s;
};
function trNode(n) {
  if (n.nodeType === 3) {
    if (n.parentNode && SK(n.parentNode.tagName)) return;
    const r = NS.get(n);
    if (r && n.nodeValue === r.t) return;
    const o = n.nodeValue, t = trs(o);
    NS.set(n, { o, t });
    if (t !== o) n.nodeValue = t;
    if (LANG !== "pt") needTr(n, o);
  } else if (n.nodeType === 1) {
    if (SK(n.tagName)) return;
    const ph = n.getAttribute("placeholder");
    if (ph !== null) {
      const x = n._po;
      if (!x || ph !== x.t) {
        const t = trs(ph);
        n._po = { o: ph, t };
        if (t !== ph) n.setAttribute("placeholder", t);
        else if (LANG !== "pt" && ph.trim().length > 2) enqueue(ph.trim());
      }
    }
    n.childNodes.forEach(trNode);
  }
}
function relang() {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), L = [];
  while (w.nextNode()) L.push(w.currentNode);
  L.forEach((n) => {
    if (n.parentNode && SK(n.parentNode.tagName)) return;
    const r = NS.get(n);
    if (r && n.nodeValue === r.t) {
      const t = trs(r.o);
      if (t !== n.nodeValue) {
        n.nodeValue = t;
        NS.set(n, { o: r.o, t });
      }
      if (t === r.o && LANG !== "pt") needTr(n, r.o);
    } else trNode(n);
  });
  document.querySelectorAll("[placeholder]").forEach((e) => {
    const x = e._po;
    if (x && e.getAttribute("placeholder") === x.t) {
      const t = trs(x.o);
      e.setAttribute("placeholder", t);
      e._po = { o: x.o, t };
    } else trNode(e);
  });
}
function setLang(l) {
  LANG = l;
  try {
    localStorage.setItem("radia_lang", l);
  } catch (_) {
  }
  document.documentElement.lang = { pt: "pt-BR", es: "es", en: "en", gn: "gn", zh: "zh" }[l];
  relang();
  buildTB();
  renderTray();
}
new MutationObserver((ms) => ms.forEach((m) => {
  if (m.type === "characterData") trNode(m.target);
  m.addedNodes.forEach(trNode);
})).observe(document.body, { childList: true, subtree: true, characterData: true });
buildTB();
trNode(document.body);
document.documentElement.lang = { pt: "pt-BR", es: "es", en: "en", gn: "gn", zh: "zh" }[LANG];
