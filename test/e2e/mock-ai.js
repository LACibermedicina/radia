// IA falsa compatível com /chat/completions: devolve um array JSON com o tamanho pedido no prompt.
const http = require('http');
let calls = [];
http.createServer((req, res) => {
  let b = '';
  req.on('data', (d) => (b += d));
  req.on('end', () => {
    if (req.url === '/calls') { res.end(JSON.stringify(calls)); return; }
    const j = JSON.parse(b), p = j.messages[0].content;
    const n = +((p.match(/exatamente (\d+) itens/) || p.match(/array JSON de (\d+) strings/) || [])[1] || 1);
    const tr = /^Traduza/.test(p);
    calls.push({ kind: tr ? 'traducao' : 'falas', n, model: j.model });
    const arr = Array.from({ length: n }, (_, i) => (tr ? '[EN] item ' + i : 'IA fala ' + i + ' sobre o tema.'));
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ choices: [{ message: { content: '```json\n' + JSON.stringify(arr) + '\n```' } }] }));
  });
}).listen(+process.argv[2] || 9555, '127.0.0.1');
