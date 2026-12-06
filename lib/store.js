/* Banco JSON em arquivo único. Coleções que começam com "_" são internas e nunca saem pela API. */
const fs = require('fs'), path = require('path');

function openStore(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  let db = {};
  try { db = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { /* banco novo */ }
  let timer = null, writing = false, again = false;

  // Grava num arquivo temporário e renomeia: um desligamento no meio da escrita não corrompe o banco.
  function writeNow(cb) {
    if (writing) { again = true; return cb && cb(); }
    writing = true;
    const tmp = file + '.tmp';
    fs.writeFile(tmp, JSON.stringify(db), (e) => {
      if (!e) fs.renameSync(tmp, file);
      writing = false;
      if (again) { again = false; writeNow(); }
      cb && cb(e);
    });
  }
  const flush = () => { clearTimeout(timer); timer = setTimeout(writeNow, 300); };
  const flushSync = () => { clearTimeout(timer); try { fs.writeFileSync(file, JSON.stringify(db)); } catch (e) { /* ignora */ } };

  return {
    col(name) { return (db[name] = db[name] || {}); },
    get(name, id) { return db[name] && db[name][id]; },
    set(name, id, v) { this.col(name)[id] = v; flush(); },
    del(name, id) { if (db[name]) delete db[name][id]; flush(); },
    flush, flushSync,
  };
}

module.exports = { openStore };
