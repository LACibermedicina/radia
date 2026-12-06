/* Uso: node set-root-password.js NOVA_SENHA [--offline]
   Troca a senha do superusuário root.
   - No servidor: grava data/root-password.json (hash scrypt). Vale no próximo login, sem reiniciar.
   - --offline: atualiza também o hash do modo "arquivo aberto direto" (sem servidor), que fica em js/. */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { makeSecret } = require('./lib/auth');
const p = process.argv[2];
if (!p || p.length < 6) { console.log('Uso: node set-root-password.js NOVA_SENHA   (mínimo 6 caracteres)'); process.exit(1); }

const DATA = path.resolve(process.env.RADIA_DATA || path.join(__dirname, 'data'));
fs.mkdirSync(DATA, { recursive: true });
fs.writeFileSync(path.join(DATA, 'root-password.json'), JSON.stringify(makeSecret(p)), { mode: 0o600 });
console.log('Senha do root atualizada no servidor (data/root-password.json).');

// O hash do modo sem servidor fica num arquivo público (js/). Só o atualize se você usa o app sem servidor,
// e nunca com a mesma senha do servidor publicado: quem baixar o arquivo pode testar senhas offline.
if (process.argv.includes('--offline')) {
  const f = path.join(__dirname, 'js', '08-contas-idiomas.js'), s = fs.readFileSync(f, 'utf8');
  const h = crypto.createHash('sha256').update('radia.root' + p).digest('hex');
  const n = s.replace(/(const ROOT = \{ u: "root", salt: "radia\.root", h: ")[0-9a-f]{64}(")/, '$1' + h + '$2');
  if (n !== s) { fs.writeFileSync(f, n); console.log('Hash do modo sem servidor também atualizado. Recarregue a página (Ctrl+F5).'); }
}
if (process.env.RADIA_ROOT_PASSWORD) console.log('Aviso: RADIA_ROOT_PASSWORD está definida e tem prioridade sobre este arquivo.');
