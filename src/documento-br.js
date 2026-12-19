// CPF e CNPJ: limpeza, validação dos dígitos verificadores e máscaras.
// O CNPJ aceita letras e números (formato novo da Receita Federal a partir de julho/2026).
const onlyDigits = s => String(s ?? '').replace(/\D/g, '');
const onlyAlnum = s => String(s ?? '').toUpperCase().replace(/[^0-9A-Z]/g, '');

function validCpf(raw) {
  const c = onlyDigits(raw);
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
  const dv = n => { let s = 0; for (let i = 0; i < n; i++) s += +c[i] * (n + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
  return dv(9) === +c[9] && dv(10) === +c[10];
}

function validCnpj(raw) {
  const c = onlyAlnum(raw);
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(c) || /^(.)\1{13}$/.test(c)) return false;
  const val = ch => ch.charCodeAt(0) - 48; // 0-9 vale 0-9, A-Z vale 17-42
  const dv = n => {
    const w = n === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    let s = 0; for (let i = 0; i < n; i++) s += val(c[i]) * w[i];
    const r = s % 11; return r < 2 ? 0 : 11 - r;
  };
  return dv(12) === +c[12] && dv(13) === +c[13];
}

// "123.456.789-09" ou "12.ABC.345/01DE-35" -> { tipo, numero } (só olha o tamanho, não valida)
function classificar(raw) {
  const d = onlyDigits(raw), a = onlyAlnum(raw);
  if (d.length === 11 && a.length === 11) return { tipo: 'cpf', numero: d };
  if (a.length === 14) return { tipo: 'cnpj', numero: a };
  return null;
}

const fill = (v, pat) => { let o = '', i = 0; for (const ch of pat) { if (i >= v.length) break; o += ch === 'x' ? v[i++] : ch; } return o; };
const fmtCpf = c => fill(c, 'xxx.xxx.xxx-xx');
const fmtCnpj = c => fill(c, 'xx.xxx.xxx/xxxx-xx');
const maskCpf = c => `***.${c.slice(3, 6)}.${c.slice(6, 9)}-**`; // LGPD: não mostra o CPF inteiro
const exibir = doc => doc ? (doc.tipo === 'cpf' ? maskCpf(doc.numero) : fmtCnpj(doc.numero)) : '';

module.exports = { onlyDigits, onlyAlnum, validCpf, validCnpj, classificar, fmtCpf, fmtCnpj, maskCpf, exibir };
