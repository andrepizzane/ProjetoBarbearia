const crypto = require('node:crypto');
const { db } = require('./banco');
const { fail } = require('./erros');

/* ---------- contas ---------- */
const hash = (pw, salt = crypto.randomBytes(16).toString('hex')) => salt + ':' + crypto.scryptSync(pw, salt, 64).toString('hex');
const check = (pw, stored) => crypto.timingSafeEqual(Buffer.from(hash(pw, stored.split(':')[0])), Buffer.from(stored));
const newId = () => crypto.randomBytes(9).toString('hex');

function createUser(email, password, role, name = '', phone = '') {
  email = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('E-mail inválido.');
  if (String(password || '').length < 8) fail('A senha precisa ter pelo menos 8 caracteres.');
  if (db.users.some(u => u.email === email)) fail('Este e-mail já tem conta.');
  const u = { id: newId(), email, pass: hash(password), role };
  db.users.push(u);
  if (role === 'client') db.docs['bookings/' + u.id] = { name: String(name).slice(0, 80), phone: String(phone).slice(0, 20), items: [] };
  return u;
}

module.exports = { hash, check, createUser };
