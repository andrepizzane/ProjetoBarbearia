// Armazenamento. Com DB_NAME no .env usa MySQL; sem ele, o arquivo dados/dados.json.
// O resto do servidor trabalha com o objeto "db" em memória; save() grava o que mudou.
const fs = require('node:fs'), path = require('node:path');
const usarMysql = !!process.env.DB_NAME;
const FILE = process.env.DATA_FILE || path.join(__dirname, '..', 'dados', 'dados.json');
const db = { users: [], sessions: {}, docs: {} };

let ready, save, flush;
if (usarMysql) {
  const mysql = require('./mysql');
  ready = () => mysql.carregar(db);
  save = () => mysql.gravar(db);
  flush = mysql.esperar;
} else {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  if (fs.existsSync(FILE)) Object.assign(db, JSON.parse(fs.readFileSync(FILE, 'utf8')));
  ready = async () => {};
  save = () => { fs.writeFileSync(FILE + '.tmp', JSON.stringify(db)); fs.renameSync(FILE + '.tmp', FILE); };
  flush = async () => {};
}

module.exports = { db, save, ready, flush };
