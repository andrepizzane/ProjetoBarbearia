const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const { db, save } = require('./banco');
const { check, createUser } = require('./auth');
const { putDoc, dataFor } = require('./documentos');
const { fail } = require('./erros');

/* ---------- servidor ---------- */
const attempts = new Map();
function limit(ip) {
  const a = attempts.get(ip) || { n: 0, t: Date.now() };
  if (Date.now() - a.t > 9e5) Object.assign(a, { n: 0, t: Date.now() });
  attempts.set(ip, a); if (++a.n > 20) fail('Muitas tentativas. Aguarde 15 minutos.', 429);
}
const sid = req => (req.headers.cookie || '').match(/sid=([a-f0-9]+)/)?.[1];
const current = req => { const s = db.sessions[sid(req)]; return s && s.exp > Date.now() ? db.users.find(u => u.id === s.user) : null; };
const body = req => new Promise((ok, no) => {
  const parts = []; let size = 0;
  req.on('data', c => { size += c.length; if (size > 5e6) { req.destroy(); return; } parts.push(c); });
  req.on('end', () => { try { ok(JSON.parse(Buffer.concat(parts) || '{}')); } catch { no(Object.assign(new Error(), { code: 400, msg: 'JSON inválido.' })); } });
});
const json = (res, data, code = 200, headers = {}) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers }); res.end(JSON.stringify(data)); };
const cookie = (v, age) => `sid=${v}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${age}${process.env.HTTPS === '1' ? '; Secure' : ''}`;
function login(res, u) {
  for (const [k, s] of Object.entries(db.sessions)) if (s.exp < Date.now()) delete db.sessions[k];
  const token = crypto.randomBytes(32).toString('hex');
  db.sessions[token] = { user: u.id, exp: Date.now() + 7 * 864e5 }; save();
  json(res, { role: u.role }, 200, { 'Set-Cookie': cookie(token, 604800) });
}

// só entrega os arquivos que existem em public/
const PUBLIC = path.join(__dirname, '..', 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png' };
const STATIC = { '/': ['index.html', TYPES['.html']] };
for (const f of fs.readdirSync(PUBLIC, { recursive: true })) {
  const type = TYPES[path.extname(f)]; if (type) STATIC['/' + f.split(path.sep).join('/')] = [f, type];
}

module.exports = http.createServer(async (req, res) => {
  try {
    const url = req.url.split('?')[0];
    if (req.method === 'GET' && STATIC[url]) {
      const [file, type] = STATIC[url]; res.writeHead(200, { 'Content-Type': type });
      return res.end(fs.readFileSync(path.join(PUBLIC, file)));
    }
    if (req.method === 'GET' && url === '/api/data') return json(res, dataFor(current(req)));
    if (req.method !== 'GET' && !String(req.headers['content-type']).startsWith('application/json')) fail('Formato inválido.', 415);
    if (req.method === 'POST' && (url === '/api/login' || url === '/api/register')) {
      limit(req.socket.remoteAddress);
      const d = await body(req);
      if (url === '/api/register') {
        if (!String(d.name || '').trim() || String(d.phone || '').replace(/\D/g, '').length < 10) fail('Informe nome e WhatsApp com DDD.');
        return login(res, createUser(d.email, d.password, 'client', d.name, d.phone));
      }
      const u = db.users.find(x => x.email === String(d.email || '').trim().toLowerCase());
      if (!u || !check(String(d.password || ''), u.pass)) fail('E-mail ou senha incorretos.', 401);
      return login(res, u);
    }
    if (req.method === 'POST' && url === '/api/logout') { delete db.sessions[sid(req)]; save(); return json(res, {}, 200, { 'Set-Cookie': cookie('', 0) }); }
    if (req.method === 'PUT' && url.startsWith('/api/doc/')) {
      const data = await body(req); putDoc(current(req), decodeURIComponent(url.slice(9)), data); return json(res, {});
    }
    json(res, { msg: 'Não encontrado.' }, 404);
  } catch (e) {
    if (!e.msg) console.error(e);
    json(res, { msg: e.msg || 'Erro no servidor.' }, e.msg ? e.code : 500);
  }
});
