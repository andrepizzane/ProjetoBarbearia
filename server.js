// Barbearia Exclusiva: servidor (Node 20+). Rodar: node server.js
require('./src/env');
const crypto = require('node:crypto');
const { db, save, ready, flush } = require('./src/banco');
const { hash, createUser } = require('./src/auth');
const { fail } = require('./src/erros');

async function iniciar() {
  await ready(); // carrega os dados (MySQL ou arquivo)

  // node server.js senha email novaSenha  -> troca a senha (ou cria um barbeiro/admin)
  if (process.argv[2] === 'senha') {
    const [email, pw] = process.argv.slice(3);
    const u = db.users.find(x => x.email === String(email).toLowerCase());
    if (u) { if (String(pw).length < 8) fail('Senha curta.'); u.pass = hash(pw); db.sessions = {}; } else createUser(email, pw, 'admin');
    save(); await flush(); console.log('Pronto. Reinicie o servidor.'); process.exit(0);
  }
  if (!db.users.some(u => u.role === 'admin')) {
    const email = process.env.ADMIN_EMAIL || 'barbeiro@barbearia.com';
    const pw = process.env.ADMIN_PASSWORD || crypto.randomBytes(8).toString('base64url');
    createUser(email, pw, 'admin'); save();
    console.log(`\nConta do barbeiro criada\n  e-mail: ${email}\n  senha:  ${process.env.ADMIN_PASSWORD ? '(a do .env)' : pw}\n  Anote: ela não aparece de novo.\n`);
  }

  const server = require('./src/http');
  const { reminders } = require('./src/whatsapp');
  const port = process.env.PORT || 3000;
  server.listen(port, () => console.log('Site no ar em http://localhost:' + port));
  setInterval(reminders, 5 * 60000); reminders();
}
iniciar().catch(e => { console.error('Não foi possível iniciar:', e.message); process.exit(1); });
