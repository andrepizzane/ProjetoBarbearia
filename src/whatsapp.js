const { db, save } = require('./banco');
const { config } = require('./config');
const { when, allItems } = require('./agendamento');

/* ---------- WhatsApp automático (API oficial da Meta) ---------- */
let sending = false;
async function reminders() {
  const { WHATSAPP_TOKEN: token, WHATSAPP_PHONE_ID: phoneId, WHATSAPP_TEMPLATE: template = 'lembrete_horario', WHATSAPP_IMAGE_URL: image, GRAPH_VERSION: v = 'v23.0' } = process.env;
  if (!token || !phoneId || sending) return;
  sending = true;
  try {
    for (const { owner, ...b } of allItems()) {
      const left = when(b) - Date.now();
      if (b.status !== 'confirmado' || b.block || b.reminded || !(left > 0 && left <= 864e5)) continue;
      const doc = db.docs['bookings/' + owner], name = b.client || doc.name, digits = String(b.cphone || doc.phone || '').replace(/\D/g, '');
      if (b.walk || digits.length < 10) continue;
      const dia = when(b).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' });
      const params = [String(name || '').trim().split(' ')[0], dia, b.time, config().barbers.find(x => x.id === b.barber)?.name || 'nossa equipe'];
      try {
        const res = await fetch(`https://graph.facebook.com/${v}/${phoneId}/messages`, {
          method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(15000),
          body: JSON.stringify({ messaging_product: 'whatsapp', to: digits.length > 11 ? digits : '55' + digits, type: 'template',
            template: { name: template, language: { code: 'pt_BR' }, components: [...(image ? [{ type: 'header', parameters: [{ type: 'image', image: { link: image } }] }] : []), { type: 'body', parameters: params.map(text => ({ type: 'text', text })) }] } }),
        });
        if (!res.ok) { console.error('WhatsApp recusou:', res.status, await res.text()); continue; }
        const item = db.docs['bookings/' + owner].items.find(x => x.id === b.id);
        if (item && item.date === b.date && item.time === b.time) { item.reminded = true; save(); }
      } catch (e) { console.error('Falha ao enviar lembrete:', e.message); }
    }
  } finally { sending = false; }
}

module.exports = { reminders };
