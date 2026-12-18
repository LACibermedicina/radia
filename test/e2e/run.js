/* Testes de navegador: npm run test:e2e
   Sobe uma IA falsa, o servidor com banco temporário e roda browser.js. Requer Playwright (ver pw.js). */
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'radia-e2e-')), PORT = 18099, AIPORT = 19555;
const procs = [];
const up = (args, env) => { const p = spawn(process.execPath, args, { env: { ...process.env, ...env }, stdio: 'ignore' }); procs.push(p); return p; };
const cleanup = () => { procs.forEach((p) => p.kill()); try { fs.rmSync(DATA, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (e) { /* pasta temporária: o sistema limpa depois */ } };
up([path.join(__dirname, 'mock-ai.js'), String(AIPORT)]);
up([path.join(__dirname, '..', '..', 'server.js')], { PORT: String(PORT), HOST: '127.0.0.1', RADIA_DATA: DATA, RADIA_NO_VENDOR: '1', POLLINATIONS_BASE_URL: 'http://127.0.0.1:' + AIPORT + '/v1', POLLINATIONS_API_KEY: 'teste', GEMINI_API_KEY: '', RADIA_AI_BASE_URL: '', OPENAI_API_KEY: '', ANTHROPIC_API_KEY: '', RADIA_ROOT_PASSWORD: '' });
setTimeout(() => {
  const t = spawn(process.execPath, [path.join(__dirname, 'browser.js'), `http://127.0.0.1:${PORT}/`, `http://127.0.0.1:${AIPORT}`], { stdio: 'inherit' });
  t.on('exit', (c) => { cleanup(); process.exit(c); });
}, 1200);
process.on('SIGINT', () => { cleanup(); process.exit(1); });
