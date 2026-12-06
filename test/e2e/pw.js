// Carrega o Playwright instalado no projeto ou globalmente (npm i -D playwright).
try { module.exports = require('playwright'); } catch (e) {
  try { module.exports = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } catch (e2) {
    console.error('Playwright não encontrado. Instale com: npm i -D playwright && npx playwright install chromium');
    process.exit(1);
  }
}
