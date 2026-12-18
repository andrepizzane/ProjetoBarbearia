// lê o arquivo .env e define o fuso horário
const fs = require('node:fs'), path = require('node:path');
process.env.TZ ||= 'America/Sao_Paulo';
const envFile = path.join(__dirname, '..', '.env');
if (fs.existsSync(envFile)) for (const l of fs.readFileSync(envFile, 'utf8').split('\n')) {
  const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/); if (m && m[2]) process.env[m[1]] ||= m[2];
}
