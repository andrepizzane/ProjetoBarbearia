const test = require('node:test'), assert = require('node:assert/strict');
const d = require('../src/documento-br');

test('CPF: aceita válidos e recusa inválidos', () => {
  assert.ok(d.validCpf('529.982.247-25'));
  assert.ok(d.validCpf('52998224725'));
  assert.ok(!d.validCpf('529.982.247-26'));
  assert.ok(!d.validCpf('111.111.111-11'));
  assert.ok(!d.validCpf('123'));
});

test('CNPJ numérico e alfanumérico', () => {
  assert.ok(d.validCnpj('11.222.333/0001-81'));
  assert.ok(d.validCnpj('11.444.777/0001-61'));
  assert.ok(d.validCnpj('12.ABC.345/01DE-35')); // exemplo oficial do CNPJ alfanumérico
  assert.ok(!d.validCnpj('11.222.333/0001-82'));
  assert.ok(!d.validCnpj('00.000.000/0000-00'));
  assert.ok(!d.validCnpj('12.ABC.345/01DE-3A'));
});

test('classificar e máscaras', () => {
  assert.deepEqual(d.classificar('529.982.247-25'), { tipo: 'cpf', numero: '52998224725' });
  assert.deepEqual(d.classificar('12.abc.345/01de-35'), { tipo: 'cnpj', numero: '12ABC34501DE35' });
  assert.equal(d.classificar('abc'), null);
  assert.equal(d.exibir({ tipo: 'cpf', numero: '52998224725' }), '***.982.247-**');
  assert.equal(d.exibir({ tipo: 'cnpj', numero: '11222333000181' }), '11.222.333/0001-81');
});
