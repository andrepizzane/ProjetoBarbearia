// regras de agendamento, conferidas no servidor
const { db } = require('./banco');
const { config } = require('./config');
const { fail } = require('./erros');

const mins = t => { const [h, m] = t.split(':'); return h * 60 + +m; };
const iso = (d = new Date()) => d.toLocaleDateString('sv-SE');
const when = b => new Date(`${b.date}T${b.time}:00`);
const allItems = () => Object.entries(db.docs).filter(([p]) => p.startsWith('bookings/')).flatMap(([p, d]) => (d.items || []).map(b => ({ ...b, owner: p.slice(9) })));
const holds = b => b.status !== 'cancelado' && b.status !== 'faltou';
const conflict = (b) => allItems().some(x => x.id !== b.id && holds(x) && x.barber === b.barber && x.date === b.date && mins(b.time) < mins(x.time) + x.dur && mins(x.time) < mins(b.time) + b.dur);

function buildBooking(input, owner, others) {
  const cfg = config();
  if (!/^[a-z0-9]{1,30}$/.test(input.id) || !/^\d{4}-\d\d-\d\d$/.test(input.date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time)) fail('Dados inválidos.');
  if (allItems().some(x => x.id === input.id && x.owner !== owner)) fail('Dados inválidos.');
  const list = [...new Set(input.svcs || [])].map(id => cfg.services.find(s => s.id === id));
  const barber = cfg.barbers.find(x => x.id === input.barber);
  if (!list.length || list.some(s => !s) || !barber) fail('Serviço ou barbeiro inexistente.');
  const dur = list.reduce((a, s) => a + +s.dur, 0), day = new Date(input.date + 'T00:00').getDay(), h = cfg.hours[day], start = mins(input.time);
  if (!h || (barber.off || []).includes(day) || start < h[0] || start + dur > h[1] || !(when(input) > new Date())) fail('Horário fora do atendimento.');
  const b = { id: input.id, date: input.date, time: input.time, barber: barber.id, svcs: list.map(s => s.id), names: list.map(s => s.name).join(', '), dur, status: 'confirmado' };
  if (conflict(b)) fail('Esse horário acabou de ser ocupado. Escolha outro.');
  // plano: desconta o saldo
  const plan = db.docs['subs/' + owner]; let used = [];
  if (plan && b.date >= plan.start && b.date <= plan.end) {
    const spent = others.filter(x => x.planId === plan.id && x.status !== 'cancelado').flatMap(x => x.planUsed || []);
    const left = { corte: plan.cortes - spent.filter(x => x === 'corte').length, sobr: plan.sobr - spent.filter(x => x === 'sobr').length };
    used = list.filter(s => left[s.id] > 0).map(s => s.id);
    if (used.length) {
      const price = id => +(cfg.services.find(s => s.id === id)?.price || 0), full = plan.cortes * price('corte') + plan.sobr * price('sobr');
      Object.assign(b, { planId: plan.id, planUsed: used, planValue: full ? used.reduce((a, id) => a + plan.price * price(id) / full, 0) : 0 });
    }
  }
  const coupon = cfg.coupons.find(c => c.code === input.coupon);
  b.total = list.filter(s => !used.includes(s.id)).reduce((a, s) => a + +s.price, 0) * (1 - (coupon ? coupon.pct : 0) / 100);
  return b;
}

module.exports = { mins, iso, when, allItems, holds, conflict, buildBooking };
