// cadastro de cliente com CPF (pessoa física) ou CNPJ (pessoa jurídica)
const { db } = require('./banco');
const { fail } = require('./erros');
const { createUser, checkEmail, checkPassword } = require('./auth');
const { onlyDigits, onlyAlnum, validCpf, validCnpj } = require('./documento-br');
const { consultarCnpj } = require('./receita');

async function registrarCliente(d) {
  const tipo = d.tipo === 'cnpj' ? 'cnpj' : 'cpf';
  const numero = tipo === 'cpf' ? onlyDigits(d.doc) : onlyAlnum(d.doc);
  if (tipo === 'cpf' ? !validCpf(numero) : !validCnpj(numero)) fail(tipo === 'cpf' ? 'CPF inválido.' : 'CNPJ inválido.');
  const email = String(d.email || '').trim().toLowerCase();
  checkEmail(email); checkPassword(d.password);
  if (d.password !== undefined && d.password2 !== undefined && d.password !== d.password2) fail('As senhas não conferem.');
  const phone = String(d.phone || '').replace(/\D/g, '');
  if (phone.length < 10) fail('Informe o WhatsApp com DDD.');
  if (!d.consent) fail('Para criar a conta é preciso aceitar a Política de Privacidade.');
  if (db.users.some(u => u.doc && u.doc.tipo === tipo && u.doc.numero === numero))
    fail(`Este ${tipo.toUpperCase()} já tem conta. Se for seu, use "Esqueci minha senha".`, 409);

  let nome = String(d.name || '').trim().slice(0, 80), empresa = null, verified = false;
  if (tipo === 'cnpj') {
    const r = await consultarCnpj(numero);
    if (r.ok) {
      const sit = r.dados.situacao.toUpperCase();
      if (sit && sit !== 'ATIVA') fail(`Este CNPJ está com situação "${r.dados.situacao}" na Receita Federal. Só aceitamos CNPJ ativo.`);
      empresa = r.dados; verified = true; nome = (r.dados.fantasia || r.dados.razao).slice(0, 80);
    } else if (r.motivo === 'nao_encontrado') fail('CNPJ não encontrado na Receita Federal.');
    // se a consulta estiver fora do ar, o cadastro segue sem a verificação
  }
  if (!nome) fail(tipo === 'cnpj' ? 'Informe a razão social ou o nome fantasia.' : 'Informe seu nome completo.');
  return createUser(email, d.password, 'client', nome, phone, { doc: { tipo, numero }, empresa, verified });
}

module.exports = { registrarCliente };
