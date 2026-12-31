// Copia o dados/dados.json para o MySQL (rode uma vez, com o servidor parado): node banco/migrar.js
require('../src/env');
const fs = require('node:fs'), path = require('node:path');
const mysql = require('../src/mysql');

(async () => {
  if (!process.env.DB_NAME) throw new Error('Preencha DB_NAME no .env.');
  const antigo = JSON.parse(fs.readFileSync(process.env.DATA_FILE || path.join(__dirname, '..', 'dados', 'dados.json'), 'utf8'));
  const db = { users: [], sessions: {}, docs: {} };
  await mysql.carregar(db);
  if (db.users.length) throw new Error('O banco já tem contas. A migração só roda em banco vazio.');
  const config = { ...db.docs['config/main'], ...antigo.docs['config/main'] };
  Object.assign(db, antigo, { sessions: {}, docs: { ...antigo.docs, 'config/main': config } });
  let erro;
  const original = console.error; console.error = (...a) => { erro = a.join(' '); original(...a); };
  mysql.gravar(db);
  await mysql.fechar();
  if (erro) process.exitCode = 1; else console.log(`Pronto: ${db.users.length} contas copiadas.`);
})().catch(async e => { console.error(e.message); process.exitCode = 1; await mysql.fechar(); });
