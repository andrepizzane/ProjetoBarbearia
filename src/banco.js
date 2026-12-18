// armazenamento em arquivo (dados/dados.json)
const fs = require('node:fs'), path = require('node:path');
const FILE = process.env.DATA_FILE || path.join(__dirname, '..', 'dados', 'dados.json');
fs.mkdirSync(path.dirname(FILE), { recursive: true });
const db = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : { users: [], sessions: {}, docs: {} };
const save = () => { fs.writeFileSync(FILE + '.tmp', JSON.stringify(db)); fs.renameSync(FILE + '.tmp', FILE); };
module.exports = { db, save };
