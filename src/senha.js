// esqueci minha senha, redefinição por link e troca de senha
const crypto = require('node:crypto');
const { db, save } = require('./banco');
const { hash, check, findByLogin, checkPassword } = require('./auth');
const { fail } = require('./erros');
const { enviarEmail } = require('./email');

const sha = t => crypto.createHash('sha256').update(t).digest('hex');
const HORA = 36e5;
const MSG = 'Se existir uma conta com esses dados, enviamos um link para o e-mail cadastrado. Ele vale por 1 hora.';

function limpar() { const r = db.resets ||= {}; for (const [k, v] of Object.entries(r)) if (v.exp < Date.now()) delete r[k]; return r; }
function encerrarSessoes(userId, manter) { for (const [k, s] of Object.entries(db.sessions)) if (s.user === userId && k !== manter) delete db.sessions[k]; }

// a resposta é sempre a mesma, exista a conta ou não (não revela quem tem cadastro)
function esqueci(login) {
  const u = findByLogin(login);
  if (u) {
    const resets = limpar();
    const recente = Object.values(resets).some(r => r.user === u.id && r.exp - HORA > Date.now() - 6e4);
    if (!recente) {
      const token = crypto.randomBytes(32).toString('hex');
      resets[sha(token)] = { user: u.id, exp: Date.now() + HORA }; save();
      const site = (process.env.SITE_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/$/, '');
      enviarEmail({ to: u.email, subject: 'Redefinição de senha - Barbearia Exclusiva',
        text: `Olá!\n\nRecebemos um pedido para redefinir a senha da sua conta.\nAbra o link abaixo em até 1 hora:\n\n${site}/#redefinir/${token}\n\nSe não foi você, ignore este e-mail: sua senha continua a mesma.\n` }).catch(() => {});
    }
  }
  return { msg: MSG };
}

function redefinir(token, senha) {
  checkPassword(senha);
  const resets = limpar(), k = sha(String(token || '')), r = resets[k];
  if (!r) fail('Link inválido ou expirado. Peça um novo em "Esqueci minha senha".', 400);
  const u = db.users.find(x => x.id === r.user);
  if (!u) fail('Link inválido ou expirado.', 400);
  u.pass = hash(senha);
  for (const [h, v] of Object.entries(resets)) if (v.user === u.id) delete resets[h];
  encerrarSessoes(u.id); save();
}

function alterar(u, atual, nova, sessaoAtual) {
  if (!check(String(atual || ''), u.pass)) fail('A senha atual está incorreta.', 401);
  checkPassword(nova);
  if (atual === nova) fail('Escolha uma senha diferente da atual.');
  u.pass = hash(nova); encerrarSessoes(u.id, sessaoAtual); save();
}

module.exports = { esqueci, redefinir, alterar };
