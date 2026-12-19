// o que cada tipo de conta pode ler e gravar
const { db, save } = require('./banco');
const { config } = require('./config');
const { fail } = require('./erros');
const { exibir } = require('./documento-br');
const { mins, iso, when, allItems, holds, conflict, buildBooking } = require('./agendamento');

function clientBookings(u, input) {
  const old = db.docs['bookings/' + u.id] || { items: [] };
  const items = [...(old.items || [])];
  for (const n of Array.isArray(input.items) ? input.items : []) {
    const i = items.findIndex(x => x.id === n.id), o = items[i];
    const same = o && o.date === n.date && o.time === n.time && o.barber === n.barber && String(o.svcs) === String(n.svcs);
    if (same && o.status === n.status) continue;
    if (o && (o.status !== 'confirmado' || when(o) - Date.now() < 72e5)) fail('Faltam menos de 2h ou o horário já foi encerrado. Fale com a barbearia.');
    if (same) { if (n.status !== 'cancelado') fail('Alteração não permitida.'); items[i] = { ...o, status: 'cancelado' }; continue; }
    const b = buildBooking(n, u.id, items.filter(x => x.id !== n.id));
    if (o) items[i] = b; else items.push(b);
  }
  if (items.filter(b => b.status === 'confirmado' && when(b) > new Date()).length > 5) fail('Limite de 5 horários em aberto.');
  const cfg = config();
  return { name: String(input.name || '').slice(0, 80), phone: String(input.phone || '').slice(0, 20),
    fav: cfg.barbers.some(b => b.id === input.fav) ? input.fav : 'any', items,
    ...(input.planReq && /^[a-z0-9]{1,30}$/.test(input.planReq) ? { planReq: input.planReq } : {}) };
}

function putDoc(u, key, data) {
  if (!u) fail('Entre na sua conta.', 401);
  const [col, id] = key.split('/');
  if (col === 'busy') return; // a ocupação é calculada pelo servidor
  if (!['config', 'bookings', 'reviews', 'subs', 'notes'].includes(col) || !/^[\w%.~-]{1,80}$/.test(id || '') || typeof data !== 'object' || !data) fail('Caminho inválido.');
  if (u.role === 'admin') {
    if (col === 'bookings') {
      const known = new Set((db.docs[key]?.items || []).map(b => b.id));
      for (const b of data.items || []) if (!known.has(b.id) && conflict(b)) fail('Já existe um horário nesse intervalo.');
    }
    db.docs[key] = data;
  } else if (col === 'bookings' && id === u.id) db.docs[key] = clientBookings(u, data);
  else if (col === 'reviews' && id === u.id) {
    const mine = db.docs['bookings/' + u.id]?.items || [], seen = new Set();
    db.docs[key] = { items: (data.items || []).flatMap(r => {
      const b = mine.find(x => x.id === r.bk && x.status === 'concluido');
      if (!b || seen.has(r.bk)) return []; seen.add(r.bk);
      return [{ bk: b.id, barber: b.barber, stars: Math.min(5, Math.max(1, Math.round(+r.stars) || 5)), text: String(r.text || '').slice(0, 200), date: iso() }];
    }) };
  } else fail('Sem permissão.', 403);
  save();
}

function dataFor(u) {
  const docs = {};
  for (const [p, d] of Object.entries(db.docs)) {
    const [col, id] = p.split('/');
    if (col === 'config' || col === 'reviews' || u?.role === 'admin' || (u && id === u.id && (col === 'bookings' || col === 'subs'))) docs[p] = d;
  }
  for (const b of allItems().filter(x => holds(x) && x.date >= iso()))
    (docs['busy/' + b.owner] ||= { slots: [] }).slots.push({ id: b.id, barber: b.barber, date: b.date, start: mins(b.time), dur: b.dur });
  const user = u ? { id: u.id, role: u.role, email: u.email, tipo: u.doc?.tipo || null, doc: exibir(u.doc), empresa: u.company || null, verificado: !!u.verified } : null;
  const people = u?.role === 'admin' ? Object.fromEntries(db.users.filter(x => x.role === 'client').map(x =>
    [x.id, { email: x.email, tipo: x.doc?.tipo || null, doc: exibir(x.doc), empresa: x.company?.razao || '' }])) : undefined;
  return { user, people, docs };
}

module.exports = { putDoc, dataFor };
