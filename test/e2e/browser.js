// Teste de ponta a ponta no navegador (rodado por run.js): login pelo servidor, criação de estação, sessão após recarregar, permissões e IA.
const { chromium } = require('./pw');
const STUB = `(function(){const h={get(t,k){if(k===Symbol.toPrimitive)return()=>0;if(k==='then')return undefined;if(k==='length')return 0;if(k===Symbol.iterator)return function*(){};if(!(k in t))t[k]=mk();return t[k]},set(t,k,v){t[k]=v;return true},apply(){return mk()},construct(){return mk()}};
function mk(){const f=function(){};return new Proxy(f,h)}window.THREE=mk();})();`;
const BASE = process.argv[2], AI = process.argv[3];
let fails = 0;
const check = (ok, msg) => { console.log((ok ? 'OK   ' : 'FALHA ') + msg); if (!ok) fails++; };

(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
  const errs = [];
  async function page(ctx) {
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|three/.test(m.text())) errs.push('console: ' + m.text()); });
    await p.addInitScript(() => { const iv = setInterval(() => { if (window.claude && !window.__w) { window.__w = 1; clearInterval(iv); const ou = window.claude.use; window.claude.use = async (n) => { const d = await ou(n); if (n !== 'db') return d; const oc = d.collection; d.collection = (c) => { const q = oc(c), os = q.onSnapshot; q.onSnapshot = (cb, er) => os((s) => { try { cb(s); } catch (e) { console.error('CB THROW ' + c + ' ' + e.message + ' ' + e.stack.slice(0, 300)); } }, er); return q; }; return d; }; } }, 1); });
    await p.route('**/three.min.js', (r) => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await p.goto(BASE, { waitUntil: 'load' });
    await p.waitForTimeout(2000);
    return p;
  }
  async function uiLogin(p, u, pw, signup) {
    await p.click('#tb [data-u=in]');
    await p.fill('#lu', u);
    await p.fill('#lp', pw);
    await p.click(signup ? '#lgn [data-k=up]' : '#lgn [data-k=in]');
    await p.waitForTimeout(800);
  }

  // 1) root entra pela interface e cria uma estação
  const ctxA = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  const a = await page(ctxA);
  check(await a.evaluate(() => SRV()), 'app detectou o servidor com login');
  await uiLogin(a, 'root', 'errada');
  check(await a.evaluate(() => U === null), 'senha errada não entra');
  await uiLogin(a, 'root', 'arcano');
  check(await a.evaluate(() => U && U.role === 'root'), 'root entrou pelo servidor');
  check((await ctxA.cookies()).some((c) => c.name === 'radia_sid' && c.httpOnly), 'cookie de sessão HttpOnly');
  await a.fill('#pi', 'Rádio sobre astronomia amadora, sab e dom às 20h');
  await a.click('#go');
  await a.waitForTimeout(3500);
  const chans = await (await ctxA.request.get(BASE + 'api/db/radia_channels')).json();
  const astro = chans.find((x) => JSON.parse(x.data.json).niche.includes('astronomia'));
  check(!!astro && astro.data.owner === 'root', 'estação criada e gravada no servidor com dono root');

  // 2) sessão continua após recarregar (vem do cookie, não do localStorage)
  await a.evaluate(() => localStorage.setItem('radia_sess', 'qualquer'));
  await a.reload({ waitUntil: 'load' });
  await a.waitForTimeout(2500);
  check(await a.evaluate(() => U && U.u === 'root'), 'sessão restaurada pelo servidor após recarregar');

  // 3) outro navegador: cadastro de usuário comum, sem poder editar a estação do root
  const ctxB = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  const bp = await page(ctxB);
  await uiLogin(bp, 'bia', '123456', true);
  check(await bp.evaluate(() => U && U.u === 'bia' && U.role === 'user'), 'cadastro pelo servidor');
  check(await bp.evaluate(() => users.every((x) => !x.h || x.u === 'root')), 'lista de usuários no navegador sem hashes de senha');
  const forged = await bp.evaluate(async (id) => {
    const c = chans.find((x) => x.id === id);
    c.name = 'invadida';
    try { await DB.doc('radia_channels/' + id).set({ json: JSON.stringify(c), owner: c.owner, ts: 1 }); return 'gravou'; } catch (e) { return e.status; }
  }, astro.id);
  check(forged === 403, 'usuário comum não consegue alterar a estação de outro (resposta ' + forged + ')');
  const forgedRole = await bp.evaluate(async () => { try { await DB.doc('radia_users/bia').set({ u: 'bia', role: 'admin' }); return 'gravou'; } catch (e) { return e.status; } });
  check(forgedRole === 403, 'usuário comum não se promove a admin');
  check((await bp.evaluate(async () => (await DB.collection('radia_log').get()).size)) === 0, 'usuário comum não lê o histórico');

  // 4) root vê bia, suspende; sessão de bia cai
  await a.bringToFront();
  await a.waitForTimeout(3000);
  check(await a.evaluate(() => users.some((x) => x.u === 'bia')), 'root vê a nova conta no painel');
  await a.evaluate(() => { const x = users.find((v) => v.u === 'bia'); x.status = 'suspended'; userSave(x); });
  await a.waitForTimeout(800);
  const me = await (await ctxB.request.get(BASE + 'api/auth/me')).json();
  check(me.user === null, 'suspensão encerra a sessão de bia no servidor');

  // 5) IA: reescrita de falas e tradução (com IA falsa)
  if (AI) {
    const st = await a.evaluate(async () => { await sleep(300); return !!SMP; });
    check(st, 'recurso de IA disponível no navegador');
    const r = await a.evaluate(async (id) => {
      const ch = chans.find((x) => x.id === id), ls = seg(ch, 1), before = ls.filter((L) => L.k === 'say').length;
      await aiLines(ch, ls);
      return { before, ia: ls.filter((L) => L.k === 'say' && /^IA fala/.test(L.t)).length, ad: ls.filter((L) => L.k === 'ad' && /^IA/.test(L.t)).length };
    }, astro.id);
    check(r.before > 0 && r.ia === r.before && r.ad === 0, `falas reescritas pela IA (${r.ia}/${r.before}), comerciais intactos`);
    const tr = await a.evaluate(async () => { LANG = 'en'; const o = await trBatch(['Olá ouvintes', 'Bom dia']); LANG = 'pt'; return o; });
    check(tr[0] === '[EN] item 0', 'tradução pela IA do servidor');
    // laço de reprodução: 1º bloco sem esperar a IA, 2º pré-gerado
    const t0 = Date.now();
    const first = await a.evaluate((id) => new Promise((res) => { const ch = chans.find((x) => x.id === id); Bus.l.push((e) => res(e.t)); start(ch, false); }), astro.id);
    check(Date.now() - t0 < 3000 && !/^IA fala/.test(first), '1º bloco começa na hora, com o roteiro-modelo');
    await a.waitForTimeout(1500);
    const calls = await (await fetch(AI + '/calls')).json();
    check(calls.filter((c) => c.kind === 'falas').length >= 2, 'próximo bloco pré-gerado pela IA durante a reprodução');
    await a.evaluate(() => stop());

    // pauta do tema, partes diferentes por avatar e memória da conversa
    await a.evaluate(async (id) => {
      const ch = chans.find((x) => x.id === id);
      ch.src.notes = 'Telescópios pequenos já mostram crateras da Lua. Nunca aponte para o Sol sem filtro certificado. A poluição luminosa atrapalha a observação.';
      ch.cast.find((x) => x.role === 'doctor').prompt = 'INSTRUCAO-CUSTOM-XYZ: fale sempre de segurança ocular.';
      lembrarOuvinte(ch, { type: 'ask', text: 'PERGUNTA-OUVINTE-123' });
      const b1 = seg(ch, 7); b1.T = 'TEMA-DEBATE-ABC';
      await aiLines(ch, b1);
      const b2 = seg(ch, 8); b2.T = 'TEMA-DEBATE-ABC';
      await aiLines(ch, b2, b1);
    }, astro.id);
    const calls2 = await (await fetch(AI + '/calls')).json();
    const pautas = calls2.filter((c) => c.kind === 'pauta' && c.prompt.includes('TEMA-DEBATE-ABC'));
    check(pautas.length === 1, 'pauta do tema gerada uma vez e reaproveitada no bloco seguinte');
    check(pautas.length && pautas[0].prompt.includes('Telescópios pequenos'), 'pauta montada a partir das anotações da estação');
    check(pautas.length && /"pergunta"/.test(pautas[0].prompt) && /"sintese"/.test(pautas[0].prompt) && /mecanismo/.test(pautas[0].prompt), 'pauta aprofundada: pergunta central, mecanismos, evidências e síntese');
    const leve = await a.evaluate(async (id) => {
      const ch = chans.find((x) => x.id === id);
      ch.tom = 'leve';
      const b = seg(ch, 9); b.T = 'TEMA-LEVE';
      await aiLines(ch, b);
      ch.tom = undefined;
      return true;
    }, astro.id);
    const fl3 = (await (await fetch(AI + '/calls')).json()).filter((c) => c.kind === 'falas' && c.prompt.includes('TEMA EM DEBATE NESTE BLOCO: TEMA-LEVE'));
    check(leve && fl3.length === 1 && fl3[0].prompt.includes('Tom descontraído'), 'estação no tom descontraído pede humor à IA');
    const fl = calls2.filter((c) => c.kind === 'falas' && c.prompt.includes('TEMA EM DEBATE NESTE BLOCO: TEMA-DEBATE-ABC'));
    check(fl.length === 2, 'dois blocos reescritos sobre o tema em debate');
    if (fl.length === 2) {
      const partes = (p) => [...p.matchAll(/^- (.+?) desenvolve "Parte (\d+)/gm)].map((m) => [m[1], +m[2]]);
      const p1 = partes(fl[0].prompt), p2 = partes(fl[1].prompt);
      check(p1.length >= 3 && new Set(p1.map((x) => x[1])).size === p1.length, `cada avatar desenvolve uma parte diferente (${p1.map((x) => x[0] + '→' + x[1]).join(', ')})`);
      check(p2.length && p2[0][1] === (p1.length % 6) + 1, `o bloco seguinte avança para as próximas partes (${p2.map((x) => x[1]).join(', ')})`);
      check(fl[1].prompt.includes('Partes já desenvolvidas'), 'o bloco seguinte sabe quais partes já foram feitas');
      check(fl[1].prompt.includes('IA fala 15'), 'o bloco seguinte recebe as falas do bloco anterior');
      if (process.env.DEBUG) console.log(fl[1].prompt);
      check(fl[0].prompt.includes('INSTRUCAO-CUSTOM-XYZ'), 'o prompt de perfil editado do avatar vai para a IA');
      check(fl[0].prompt.includes('PERGUNTA-OUVINTE-123'), 'perguntas recentes dos ouvintes vão para a IA');
      check(fl[0].prompt.includes('Tom sério') && !fl[0].prompt.includes('Tom descontraído'), 'tom sério e aprofundado por padrão');
      check(/síntese do que foi estabelecido/.test(fl[0].prompt), 'o apresentador fecha o bloco com uma síntese');
    }
  }

  // sem IA: cada avatar usa um trecho diferente das anotações
  const loc = await a.evaluate((id) => {
    const ch = chans.find((x) => x.id === id), keep = SMP;
    ch.src.notes = 'Primeiro ponto da pauta aqui. Segundo ponto da pauta aqui. Terceiro ponto da pauta aqui.';
    SMP = null;
    const ls = seg(ch, 0);
    SMP = keep;
    const has = (role, txt) => ls.some((L) => L.w.role === role && L.t.includes(txt));
    return { h: has('host', 'Primeiro'), d: has('doctor', 'Segundo'), p: has('platform', 'Terceiro') };
  }, astro.id);
  check(loc.h && loc.d && loc.p, 'sem IA, apresentador, especialista e plataforma usam trechos diferentes das anotações');
  const tom = await a.evaluate((id) => {
    const ch = chans.find((x) => x.id === id), txt = (l) => l.filter((L) => L.k === 'say').map((L) => L.t);
    const serio = txt(seg(ch, 2));
    ch.tom = 'leve';
    const leve = txt(seg(ch, 2));
    ch.tom = undefined;
    return { semPiada: !serio.some((t) => /Alguém falou de mim|^[,!]/.test(t)), critica: serio.some((t) => /o que ainda não se sabe/.test(t)), leveTemPiada: leve.some((t) => /Alguém falou de mim/.test(t)) };
  }, astro.id);
  check(tom.semPiada && tom.critica && tom.leveTemPiada, 'roteiro-modelo sério troca piadas por perguntas críticas (e o descontraído mantém o humor)');

  // 5b) troca de senha pela interface
  const ctxC = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  const cp = await page(ctxC);
  await uiLogin(cp, 'davi', '123456', true);
  await cp.click('#tb [data-u=pw]');
  await cp.fill('#pwo', '123456');
  await cp.fill('#pwn', 'nova-senha-1');
  await cp.click('#pwb [data-k=ok]');
  await cp.waitForTimeout(800);
  await uiLogin(cp, 'davi', 'nova-senha-1');
  check(await cp.evaluate(() => U && U.u === 'davi'), 'troca de senha pela interface e novo login');

  // 6) logout
  await a.click('#tb [data-u=out]');
  await a.waitForTimeout(800);
  const me2 = await (await ctxA.request.get(BASE + 'api/auth/me')).json();
  check(me2.user === null && (await a.evaluate(() => U === null)), 'logout encerra a sessão no servidor');

  check(errs.length === 0, 'sem erros de JavaScript' + (errs.length ? ':\n  ' + errs.join('\n  ') : ''));
  await b.close();
  console.log(fails ? fails + ' falha(s)' : 'TUDO OK');
  process.exit(fails ? 1 : 0);
})();
