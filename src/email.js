// Envio de e-mail pela API da Resend (resend.com). Sem RESEND_API_KEY, o texto aparece no terminal.
async function enviarEmail({ to, subject, text }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.log(`\n[e-mail não configurado: mostrando aqui]\nPara: ${to}\nAssunto: ${subject}\n${text}\n`);
    return false;
  }
  try {
    const res = await fetch(process.env.EMAIL_API_URL || 'https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(15000),
      body: JSON.stringify({ from: process.env.EMAIL_FROM || 'Barbearia Exclusiva <onboarding@resend.dev>', to: [to], subject, text }),
    });
    if (!res.ok) { console.error('Falha ao enviar e-mail:', res.status, await res.text()); return false; }
    return true;
  } catch (e) { console.error('Falha ao enviar e-mail:', e.message); return false; }
}
module.exports = { enviarEmail };
