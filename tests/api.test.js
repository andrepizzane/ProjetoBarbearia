// Sobe o servidor de verdade, com a Receita e o serviço de e-mail simulados.
const test = require('node:test'), assert = require('node:assert/strict');
const http = require('node:http'), os = require('node:os'), path = require('node:path'), fs = require('node:fs');
const { spawn } = require('node:child_process');

const CNPJ_OK = '11222333000181', CNPJ_BAIXADO = '11444777000161', CNPJ_SEM_API = '45997418000153';
const emails = [];
let mock, srv, base, dir;

const receita = {
  [CNPJ_OK]: { razao_social: 'BARBEARIA DO ZE LTDA', nome_fantasia: 'Ze Barber', descricao_situacao_cadastral: 'ATIVA', descricao_tipo_de_logradouro: 'RUA',
    logradouro: 'DAS FLORES', numero: '10', bairro: 'CENTRO', municipio: 'SAO PAULO', uf: 'SP', cep: '01001000', ddd_telefone_1: '1133334444', cnae_fiscal_descricao: 'Cabeleireiros' },
  [CNPJ_BAIXADO]: { razao_social: 'EMPRESA FECHADA LTDA', descricao_situacao_cadastral: 'BAIXADA' },
};

test.before(async () => {
  mock = http.createServer((req, res) => {
    const send = (code, data) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(data)); };
    if (req.method === 'POST' && req.url === '/emails') {
      let b = ''; req.on('data', c => b += c); req.on('end', () => { emails.push(JSON.parse(b)); send(200, { id: '1' }); }); return;
    }
    const n = req.url.split('/').pop();
    if (receita[n]) return send(200, receita[n]);
    if (n === CNPJ_SEM_API) return send(500, {});
    send(404, { message: 'CNPJ não encontrado' });
  });
  await new Promise(r => mock.listen(0, r));
  const m = `http://localhost:${mock.address().port}`, port = 3200 + Math.floor(Math.random() * 500);
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'barbearia-'));
  srv = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT: port, DATA_FILE: path.join(dir, 'dados.json'),
    ADMIN_EMAIL: 'dono@barbearia.com', ADMIN_PASSWORD: 'senha-do-dono-1', BRASILAPI_URL: m, RECEITAWS_URL: m + '/ws', EMAIL_API_URL: m + '/emails', RESEND_API_KEY: 'teste', SITE_URL: 'https://site.teste' } });
  base = `http://localhost:${port}`;
  for (let i = 0; i < 50; i++) { try { await fetch(base + '/api/data'); return; } catch { await new Promise(r => setTimeout(r, 100)); } }
  throw new Error('servidor não subiu');
});
test.after(() => { srv?.kill(); mock?.close(); fs.rmSync(dir, { recursive: true, force: true }); });

const call = async (method, url, body, cookie) => {
  const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) }, body: body && JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => ({})), cookie: r.headers.getSetCookie?.()[0]?.split(';')[0] };
};
const cpfReg = (o = {}) => ({ tipo: 'cpf', doc: '529.982.247-25', name: 'Maria Silva', phone: '(11) 99999-8888', email: 'maria@teste.com', password: 'segredo123', consent: 'on', ...o });

test('consulta de CNPJ traz os dados da Receita', async () => {
  const r = await call('GET', '/api/cnpj/11.222.333%2F0001-81');
  assert.equal(r.status, 200);
  assert.equal(r.body.razao, 'BARBEARIA DO ZE LTDA');
  assert.equal(r.body.situacao, 'ATIVA');
  assert.match(r.body.endereco, /RUA DAS FLORES, 10 - CENTRO - SAO PAULO\/SP - CEP 01001000/);
  assert.equal((await call('GET', '/api/cnpj/11222333000182')).status, 400); // dígito errado
  assert.equal((await call('GET', '/api/cnpj/' + '45997418000153')).status, 503); // Receita fora do ar
});

test('cadastro e login com CPF', async () => {
  assert.equal((await call('POST', '/api/register', cpfReg({ consent: '' }))).status, 400);
  assert.equal((await call('POST', '/api/register', cpfReg({ doc: '529.982.247-26' }))).body.msg, 'CPF inválido.');
  const ok = await call('POST', '/api/register', cpfReg());
  assert.equal(ok.status, 200);
  assert.equal((await call('POST', '/api/register', cpfReg({ email: 'outra@teste.com' }))).status, 409); // CPF repetido
  assert.equal((await call('POST', '/api/register', cpfReg({ doc: '111.444.777-35', email: 'maria@teste.com' }))).status, 409); // e-mail repetido
  for (const login of ['529.982.247-25', '52998224725', 'maria@teste.com', 'MARIA@teste.com']) {
    assert.equal((await call('POST', '/api/login', { login, password: 'segredo123' })).status, 200, login);
  }
  assert.equal((await call('POST', '/api/login', { login: '52998224725', password: 'errada123' })).status, 401);
  const data = (await call('GET', '/api/data', null, ok.cookie)).body;
  assert.equal(data.user.doc, '***.982.247-**'); // CPF nunca volta inteiro
  assert.equal(data.user.tipo, 'cpf');
});

test('cadastro com CNPJ confere na Receita', async () => {
  const reg = (doc, email, o = {}) => call('POST', '/api/register', { tipo: 'cnpj', doc, name: 'qualquer', phone: '11999990000', email, password: 'segredo123', consent: 'on', ...o });
  const ok = await reg('11.222.333/0001-81', 'ze@barber.com', { name: 'nome digitado' });
  assert.equal(ok.status, 200);
  const u = (await call('GET', '/api/data', null, ok.cookie)).body.user;
  assert.equal(u.verificado, true);
  assert.equal(u.empresa.razao, 'BARBEARIA DO ZE LTDA');
  assert.equal(u.doc, '11.222.333/0001-81');
  assert.equal((await call('POST', '/api/login', { login: '11222333000181', password: 'segredo123' })).status, 200);

  const baixado = await reg('11.444.777/0001-61', 'x@x.com');
  assert.equal(baixado.status, 400); assert.match(baixado.body.msg, /BAIXADA/);
  assert.equal((await reg('11.222.333/0001-82', 'y@y.com')).status, 400);

  const semApi = await reg('45.997.418/0001-53', 'z@z.com', { name: 'Empresa Z' }); // Receita indisponível: segue sem verificar
  assert.equal(semApi.status, 200);
  assert.equal((await call('GET', '/api/data', null, semApi.cookie)).body.user.verificado, false);
});

test('esqueci minha senha: link, uso único e sessões encerradas', async () => {
  const antes = emails.length;
  const desconhecido = await call('POST', '/api/forgot', { login: 'ninguem@teste.com' });
  const conhecido = await call('POST', '/api/forgot', { login: '529.982.247-25' });
  assert.equal(desconhecido.body.msg, conhecido.body.msg); // não revela quem tem conta
  await new Promise(r => setTimeout(r, 300));
  assert.equal(emails.length, antes + 1);
  assert.deepEqual(emails.at(-1).to, ['maria@teste.com']);
  const token = emails.at(-1).text.match(/#redefinir\/([a-f0-9]{64})/)[1];
  assert.ok(emails.at(-1).text.includes('https://site.teste/#redefinir/'));

  const sessao = (await call('POST', '/api/login', { login: 'maria@teste.com', password: 'segredo123' })).cookie;
  assert.equal((await call('POST', '/api/reset', { token, password: 'curta' })).status, 400);
  assert.equal((await call('POST', '/api/reset', { token: 'x'.repeat(64), password: 'novasenha123' })).status, 400);
  assert.equal((await call('POST', '/api/reset', { token, password: 'novasenha123' })).status, 200);
  assert.equal((await call('POST', '/api/reset', { token, password: 'outrasenha123' })).status, 400); // link só vale uma vez
  assert.equal((await call('GET', '/api/data', null, sessao)).body.user, null); // sessão antiga caiu
  assert.equal((await call('POST', '/api/login', { login: 'maria@teste.com', password: 'segredo123' })).status, 401);
  assert.equal((await call('POST', '/api/login', { login: 'maria@teste.com', password: 'novasenha123' })).status, 200);
});

test('trocar a senha logado', async () => {
  const a = (await call('POST', '/api/login', { login: 'maria@teste.com', password: 'novasenha123' })).cookie;
  const b = (await call('POST', '/api/login', { login: 'maria@teste.com', password: 'novasenha123' })).cookie;
  assert.equal((await call('POST', '/api/password', { atual: 'errada', nova: 'terceira1234' }, a)).status, 401);
  assert.equal((await call('POST', '/api/password', { atual: 'novasenha123', nova: 'terceira1234' })).status, 401); // sem login
  assert.equal((await call('POST', '/api/password', { atual: 'novasenha123', nova: 'terceira1234' }, a)).status, 200);
  assert.ok((await call('GET', '/api/data', null, a)).body.user); // este aparelho continua logado
  assert.equal((await call('GET', '/api/data', null, b)).body.user, null); // os outros saem
});

test('o barbeiro vê os clientes com CPF mascarado', async () => {
  const dono = (await call('POST', '/api/login', { login: 'dono@barbearia.com', password: 'senha-do-dono-1' })).cookie;
  const { people } = (await call('GET', '/api/data', null, dono)).body;
  const lista = Object.values(people);
  assert.ok(lista.some(p => p.doc === '***.982.247-**' && p.email === 'maria@teste.com'));
  assert.ok(lista.some(p => p.doc === '11.222.333/0001-81' && p.empresa === 'BARBEARIA DO ZE LTDA'));
  assert.ok(!JSON.stringify(people).includes('52998224725'));
  const cliente = (await call('POST', '/api/login', { login: 'maria@teste.com', password: 'terceira1234' })).cookie;
  assert.equal((await call('GET', '/api/data', null, cliente)).body.people, undefined);
});

test('bloqueia tentativas repetidas na mesma conta', async () => {
  let ultimo;
  for (let i = 0; i < 10; i++) ultimo = await call('POST', '/api/login', { login: 'alvo@teste.com', password: 'x' + i });
  assert.equal(ultimo.status, 429);
});
