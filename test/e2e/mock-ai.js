// IA falsa compatível com /chat/completions, para os testes de navegador.
// - pauta ("Monte a pauta..."): devolve resumo + 6 partes;
// - tradução: devolve "[EN] item i";
// - falas: devolve "IA fala i ..." no tamanho pedido.
// GET /calls lista as chamadas recebidas (com o prompt), para os testes conferirem o contexto.
const http = require('http');
const calls = [];
http.createServer((req, res) => {
  let b = '';
  req.on('data', (d) => (b += d));
  req.on('end', () => {
    if (req.url === '/calls') { res.end(JSON.stringify(calls)); return; }
    const j = JSON.parse(b), p = j.messages[0].content;
    let kind, out;
    const elenco = [...p.matchAll(/^- (.+?) \(/gm)].map((m) => m[1]);
    if (/^Sugira \d+ convidados/.test(p)) {
      kind = 'convidados';
      out = [{ nome: 'Renata Quaresma', icone: '🧑‍⚕️', area: 'Gestão de clínicas', lente: 'custos e operação de clínicas', perfil: 'Médica gestora com experiência em redes de atendimento.', contribuicao: 'Traz a visão operacional.' }, { nome: 'Igor Penna', icone: '💼', area: 'Investimento-anjo', lente: 'tese de investimento e retorno', perfil: 'Investidor-anjo cético.', contribuicao: 'Questiona o retorno.' }];
    } else if (/INTERVENÇÃO:/.test(p)) {
      kind = 'resposta';
      const alvo = (p.match(/diretamente para (.+?): "/) || [])[1];
      const med = (p.match(/A mediação \((.+?)\)/) || [])[1];
      out = [{ quem: alvo || elenco[1], texto: 'IA responde pela sua lente.' }, { quem: med, texto: 'IA mediação retoma a pauta.' }];
    } else if (/^Monte a pauta/.test(p)) {
      kind = 'pauta';
      out = { resumo: 'Resumo de teste do tema.', partes: ['Contexto', 'Evidências', 'Na prática', 'Mitos', 'Debate', 'Futuro'].map((t, i) => ({ titulo: 'Parte ' + (i + 1) + ': ' + t, pontos: ['ponto ' + (i + 1) + 'a', 'ponto ' + (i + 1) + 'b'] })) };
    } else {
      const n = +((p.match(/exatamente (\d+) itens/) || p.match(/array JSON de (\d+) strings/) || [])[1] || 1);
      kind = /^Traduza/.test(p) ? 'traducao' : 'falas';
      out = Array.from({ length: n }, (_, i) => (kind === 'traducao' ? '[EN] item ' + i : 'IA fala ' + i + ' sobre o tema.'));
    }
    calls.push({ kind, model: j.model, prompt: p });
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ choices: [{ message: { content: '```json\n' + JSON.stringify(out) + '\n```' } }] }));
  });
}).listen(+process.argv[2] || 9555, '127.0.0.1');
