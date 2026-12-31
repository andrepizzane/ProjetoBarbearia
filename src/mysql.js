// Ponte entre o objeto "db" do servidor e as tabelas do MySQL (banco/schema.sql).
const mysql = require('mysql2/promise');

let pool;
const conectar = () => pool ||= mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1', port: +process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root', password: process.env.DB_PASSWORD || '', database: process.env.DB_NAME,
  charset: 'utf8mb4', dateStrings: true, decimalNumbers: true, connectionLimit: 5,
});

// [tabela, colunas da chave] na ordem das dependências
const TABELAS = [
  ['usuarios', ['id']], ['sessoes', ['token']], ['redefinicoes_senha', ['token_hash']],
  ['ajustes', ['id']], ['horarios', ['dia_semana']], ['servicos', ['id']], ['barbeiros', ['id']], ['cortes', ['id']], ['cupons', ['codigo']], ['planos', ['id']],
  ['fichas', ['usuario_id']], ['agendamentos', ['id']], ['agendamento_servicos', ['agendamento_id', 'servico_id']],
  ['assinaturas', ['usuario_id']], ['pagamentos_plano', ['usuario_id', 'ordem']], ['avaliacoes', ['agendamento_id']], ['anotacoes', ['chave']],
];
// cadastros excluídos no painel ficam inativos, para não perder o histórico
const INATIVAVEIS = ['servicos', 'barbeiros', 'cortes', 'cupons', 'planos'];

const txt = (v, n) => v == null ? null : String(v).slice(0, n);
const num = v => +v || 0;

// objeto em memória -> linhas das tabelas
function linhas(db) {
  const t = Object.fromEntries(TABELAS.map(([nome]) => [nome, []]));
  const cfg = db.docs['config/main'] || {};
  for (const u of db.users) t.usuarios.push({ id: u.id, email: u.email, senha_hash: u.pass, papel: u.role, doc_tipo: u.doc?.tipo ?? null, doc_numero: u.doc?.numero ?? null,
    empresa: u.company ? JSON.stringify(u.company) : null, verificado: u.verified ? 1 : 0, consentiu_em: u.consentAt ?? null, criado_em: u.createdAt || Date.now() });
  const ids = new Set(db.users.map(u => u.id));
  for (const [k, s] of Object.entries(db.sessions)) if (ids.has(s.user)) t.sessoes.push({ token: k, usuario_id: s.user, expira: s.exp });
  for (const [k, r] of Object.entries(db.resets || {})) if (ids.has(r.user)) t.redefinicoes_senha.push({ token_hash: k, usuario_id: r.user, expira: r.exp });

  t.ajustes.push({ id: 1, telefone: txt(cfg.phone, 40), endereco: txt(cfg.address, 255) });
  (cfg.hours || []).forEach((h, i) => t.horarios.push({ dia_semana: i, abre: h ? h[0] : null, fecha: h ? h[1] : null }));
  (cfg.services || []).forEach((s, i) => t.servicos.push({ id: s.id, nome: txt(s.name, 100), preco: num(s.price), duracao: num(s.dur), ordem: i, ativo: 1 }));
  (cfg.barbers || []).forEach((b, i) => t.barbeiros.push({ id: b.id, nome: txt(b.name, 100), comissao: num(b.com), folgas: (b.off || []).join(','), ordem: i, ativo: 1 }));
  (cfg.cuts || []).forEach((c, i) => t.cortes.push({ id: c.id, nome: txt(c.name, 100), descricao: txt(c.desc, 255), arte: c.art ?? null, foto: c.photo ?? null, ordem: i, ativo: 1 }));
  (cfg.coupons || []).forEach((c, i) => t.cupons.push({ codigo: txt(c.code, 40), desconto: num(c.pct), ordem: i, ativo: 1 }));
  (cfg.plans || []).forEach((p, i) => t.planos.push({ id: p.id, nome: txt(p.name, 100), preco: num(p.price), cortes: num(p.cortes), sobrancelhas: num(p.sobr), ordem: i, ativo: 1 }));

  const agendados = new Set();
  for (const [chave, d] of Object.entries(db.docs)) {
    const [col, id] = chave.split('/');
    if (col === 'notes') t.anotacoes.push({ chave: id, texto: txt(d.text, 16000) });
    if (!ids.has(id)) continue;
    if (col === 'bookings') {
      t.fichas.push({ usuario_id: id, nome: txt(d.name, 100), telefone: txt(d.phone, 30), barbeiro_favorito: d.fav ?? null, plano_solicitado: d.planReq ?? null });
      for (const b of d.items || []) {
        agendados.add(b.id);
        t.agendamentos.push({ id: b.id, usuario_id: id, barbeiro_id: b.barber, data: b.date, hora: b.time + ':00', duracao: num(b.dur), descricao: txt(b.names, 500),
          total: +num(b.total).toFixed(4), status: b.status, cupom: txt(b.coupon, 40), assinatura_id: b.planId ?? null, valor_plano: b.planValue == null ? null : +num(b.planValue).toFixed(4),
          cliente_avulso: txt(b.client, 100), telefone_avulso: txt(b.cphone, 30), encaixe: b.walk ? 1 : 0, bloqueio: b.block ? 1 : 0, lembrete_enviado: b.reminded ? 1 : 0 });
        [...new Set(b.svcs || [])].forEach((s, i) => t.agendamento_servicos.push({ agendamento_id: b.id, servico_id: s, ordem: i, usado_plano: (b.planUsed || []).includes(s) ? 1 : 0 }));
      }
    }
    if (col === 'subs' && d.id) {
      t.assinaturas.push({ usuario_id: id, id: d.id, plano_id: d.planId, preco: num(d.price), cortes: num(d.cortes), sobrancelhas: num(d.sobr), inicio: d.start, fim: d.end });
      (d.history || []).forEach((h, i) => t.pagamentos_plano.push({ usuario_id: id, ordem: i, data: h.date, valor: num(h.price) }));
    }
  }
  for (const [chave, d] of Object.entries(db.docs)) {
    const [col, id] = chave.split('/');
    if (col !== 'reviews') continue;
    for (const r of d.items || []) if (ids.has(id) && agendados.has(r.bk)) t.avaliacoes.push({ agendamento_id: r.bk, usuario_id: id, barbeiro_id: r.barber, nota: num(r.stars), texto: txt(r.text, 200), data: r.date });
  }
  return t;
}

// última versão gravada de cada linha, para mandar ao banco só o que mudou
let gravado = new Map();
const chaveDe = (tabela, cols, l) => JSON.stringify([tabela, ...cols.map(c => l[c])]);
const foto = t => new Map(TABELAS.flatMap(([nome, cols]) => t[nome].map(l => [chaveDe(nome, cols, l), JSON.stringify(l)])));

async function aplicar(t) {
  const nova = foto(t), con = await conectar().getConnection();
  try {
    await con.beginTransaction();
    for (const [nome, cols] of [...TABELAS].reverse()) {
      for (const k of gravado.keys()) {
        const [tabela, ...valores] = JSON.parse(k);
        if (tabela !== nome || nova.has(k)) continue;
        const onde = cols.map(c => `\`${c}\` = ?`).join(' AND ');
        await con.query(INATIVAVEIS.includes(nome) ? `UPDATE ${nome} SET ativo = 0 WHERE ${onde}` : `DELETE FROM ${nome} WHERE ${onde}`, valores);
      }
    }
    for (const [nome, cols] of TABELAS) {
      for (const l of t[nome]) {
        const k = chaveDe(nome, cols, l);
        if (gravado.get(k) === nova.get(k)) continue;
        // item já excluído do cadastro mas citado num agendamento antigo: cria como inativo
        if (nome === 'agendamentos') await con.query('INSERT IGNORE INTO barbeiros (id, nome, ativo) VALUES (?, ?, 0)', [l.barbeiro_id, l.barbeiro_id]);
        if (nome === 'agendamento_servicos') await con.query('INSERT IGNORE INTO servicos (id, nome, preco, duracao, ativo) VALUES (?, ?, 0, 0, 0)', [l.servico_id, l.servico_id]);
        const campos = Object.keys(l), lista = campos.map(c => `\`${c}\``).join(',');
        await con.query(`INSERT INTO ${nome} (${lista}) VALUES (?) ON DUPLICATE KEY UPDATE ${campos.map(c => `\`${c}\` = VALUES(\`${c}\`)`).join(',')}`, [Object.values(l)]);
      }
    }
    await con.commit();
    gravado = nova;
  } catch (e) { await con.rollback(); throw e; } finally { con.release(); }
}

// gravações em fila, uma de cada vez
let fila = Promise.resolve();
function gravar(db) {
  const t = linhas(db); // retrato do momento da chamada
  fila = fila.then(() => aplicar(t)).catch(e => console.error('ERRO ao gravar no MySQL:', e.message));
}
const esperar = () => fila;

// tabelas -> objeto em memória (ao iniciar o servidor)
async function carregar(db) {
  const q = async sql => (await conectar().query(sql))[0];
  const set = (o, k, v) => { if (v != null) o[k] = v; };
  db.users = (await q('SELECT * FROM usuarios')).map(r => {
    const u = { id: r.id, email: r.email, pass: r.senha_hash, role: r.papel, createdAt: r.criado_em };
    if (r.doc_tipo) Object.assign(u, { doc: { tipo: r.doc_tipo, numero: r.doc_numero }, company: typeof r.empresa === 'string' ? JSON.parse(r.empresa) : r.empresa, verified: !!r.verificado, consentAt: r.consentiu_em });
    return u;
  });
  db.sessions = Object.fromEntries((await q('SELECT * FROM sessoes')).map(r => [r.token, { user: r.usuario_id, exp: r.expira }]));
  db.resets = Object.fromEntries((await q('SELECT * FROM redefinicoes_senha')).map(r => [r.token_hash, { user: r.usuario_id, exp: r.expira }]));
  db.docs = {};

  const ativos = nome => q(`SELECT * FROM ${nome} WHERE ativo = 1 ORDER BY ordem`);
  const [aj] = await q('SELECT * FROM ajustes WHERE id = 1');
  const hours = Array(7).fill(null);
  for (const h of await q('SELECT * FROM horarios')) if (h.abre != null) hours[h.dia_semana] = [h.abre, h.fecha];
  db.docs['config/main'] = {
    phone: aj?.telefone ?? '', address: aj?.endereco ?? '', hours,
    services: (await ativos('servicos')).map(r => ({ id: r.id, name: r.nome, price: r.preco, dur: r.duracao })),
    barbers: (await ativos('barbeiros')).map(r => ({ id: r.id, name: r.nome, com: r.comissao, off: r.folgas ? r.folgas.split(',').map(Number) : [] })),
    cuts: (await ativos('cortes')).map(r => { const c = { id: r.id, name: r.nome }; set(c, 'desc', r.descricao); set(c, 'art', r.arte); set(c, 'photo', r.foto); return c; }),
    coupons: (await ativos('cupons')).map(r => ({ code: r.codigo, pct: r.desconto })),
    plans: (await ativos('planos')).map(r => ({ id: r.id, name: r.nome, price: r.preco, cortes: r.cortes, sobr: r.sobrancelhas })),
  };

  for (const r of await q('SELECT * FROM fichas')) {
    const d = db.docs['bookings/' + r.usuario_id] = { name: r.nome ?? '', phone: r.telefone ?? '', items: [] };
    set(d, 'fav', r.barbeiro_favorito); set(d, 'planReq', r.plano_solicitado);
  }
  const porId = {};
  for (const r of await q('SELECT * FROM agendamentos ORDER BY data, hora')) {
    const b = { id: r.id, date: r.data, time: r.hora.slice(0, 5), barber: r.barbeiro_id, svcs: [], names: r.descricao ?? '', dur: r.duracao, total: r.total, status: r.status };
    set(b, 'coupon', r.cupom); set(b, 'planId', r.assinatura_id); set(b, 'planValue', r.valor_plano); set(b, 'client', r.cliente_avulso); set(b, 'cphone', r.telefone_avulso);
    if (r.assinatura_id) b.planUsed = [];
    if (r.encaixe) b.walk = true; if (r.bloqueio) b.block = true; if (r.lembrete_enviado) b.reminded = true;
    porId[b.id] = b;
    (db.docs['bookings/' + r.usuario_id] ||= { items: [] }).items.push(b);
  }
  for (const r of await q('SELECT * FROM agendamento_servicos ORDER BY ordem')) {
    porId[r.agendamento_id].svcs.push(r.servico_id);
    if (r.usado_plano) (porId[r.agendamento_id].planUsed ||= []).push(r.servico_id);
  }
  for (const r of await q('SELECT * FROM assinaturas')) db.docs['subs/' + r.usuario_id] = { id: r.id, planId: r.plano_id, price: r.preco, cortes: r.cortes, sobr: r.sobrancelhas, start: r.inicio, end: r.fim, history: [] };
  for (const r of await q('SELECT * FROM pagamentos_plano ORDER BY ordem')) db.docs['subs/' + r.usuario_id]?.history.push({ date: r.data, price: r.valor });
  for (const r of await q('SELECT * FROM avaliacoes ORDER BY data')) (db.docs['reviews/' + r.usuario_id] ||= { items: [] }).items.push({ bk: r.agendamento_id, barber: r.barbeiro_id, stars: r.nota, text: r.texto ?? '', date: r.data });
  for (const r of await q('SELECT * FROM anotacoes')) db.docs['notes/' + r.chave] = { text: r.texto ?? '' };

  gravado = foto(linhas(db));
}

const fechar = async () => { await fila; await pool?.end(); };

module.exports = { carregar, gravar, esperar, fechar };
