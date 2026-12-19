const crypto = require('node:crypto');
const { db } = require('./banco');
const { fail } = require('./erros');
const { classificar } = require('./documento-br');

/* ---------- contas ---------- */
const hash = (pw, salt = crypto.randomBytes(16).toString('hex')) => salt + ':' + crypto.scryptSync(pw, salt, 64).toString('hex');
const check = (pw, stored) => crypto.timingSafeEqual(Buffer.from(hash(pw, stored.split(':')[0])), Buffer.from(stored));
const newId = () => crypto.randomBytes(9).toString('hex');

function checkPassword(pw) {
  pw = String(pw || '');
  if (pw.length < 8) fail('A senha precisa ter pelo menos 8 caracteres.');
  if (pw.length > 200) fail('Senha muito longa.');
}
function checkEmail(email) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) fail('E-mail inválido.');
  if (db.users.some(u => u.email === email)) fail('Este e-mail já tem conta.', 409);
}

// aceita e-mail, CPF ou CNPJ (com ou sem pontuação)
function findByLogin(login) {
  const s = String(login || '').trim();
  if (s.includes('@')) return db.users.find(u => u.email === s.toLowerCase());
  const d = classificar(s);
  return d ? db.users.find(u => u.doc && u.doc.tipo === d.tipo && u.doc.numero === d.numero) : undefined;
}

// extra: { doc: { tipo, numero }, empresa, verified } para clientes
function createUser(email, password, role, name = '', phone = '', extra = {}) {
  email = String(email || '').trim().toLowerCase();
  checkEmail(email); checkPassword(password);
  const u = { id: newId(), email, pass: hash(password), role, createdAt: Date.now() };
  if (extra.doc) Object.assign(u, { doc: extra.doc, company: extra.empresa || null, verified: !!extra.verified, consentAt: Date.now() });
  db.users.push(u);
  if (role === 'client') db.docs['bookings/' + u.id] = { name: String(name).slice(0, 80), phone: String(phone).slice(0, 20), items: [] };
  return u;
}

module.exports = { hash, check, createUser, checkPassword, checkEmail, findByLogin };
