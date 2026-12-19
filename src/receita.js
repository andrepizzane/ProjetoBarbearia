// Consulta de CNPJ. A Receita Federal não tem API gratuita aberta; usamos a BrasilAPI
// (dados públicos da Receita) e, se ela falhar, a ReceitaWS. Resultados ficam 6h em memória.
const cache = new Map();
const TTL = 6 * 36e5;
const brasilapi = () => process.env.BRASILAPI_URL || 'https://brasilapi.com.br/api/cnpj/v1';
const receitaws = () => process.env.RECEITAWS_URL || 'https://receitaws.com.br/v1/cnpj';

async function get(url) {
  const r = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
  return { status: r.status, data: await r.json().catch(() => null) };
}
const clean = v => (v == null ? '' : String(v).trim());
const join = (...p) => p.map(clean).filter(Boolean).join(' ');

function daBrasilApi(d) {
  const rua = join(d.descricao_tipo_de_logradouro, d.logradouro), num = clean(d.numero);
  const endereco = [[rua, num].filter(Boolean).join(', ') + (clean(d.complemento) ? ' - ' + clean(d.complemento) : ''), clean(d.bairro),
    [clean(d.municipio), clean(d.uf)].filter(Boolean).join('/'), clean(d.cep) && 'CEP ' + clean(d.cep)].filter(Boolean).join(' - ');
  return { razao: clean(d.razao_social), fantasia: clean(d.nome_fantasia), situacao: clean(d.descricao_situacao_cadastral),
    endereco, telefone: clean(d.ddd_telefone_1).replace(/\D/g, ''), email: clean(d.email).toLowerCase(),
    atividade: clean(d.cnae_fiscal_descricao), abertura: clean(d.data_inicio_atividade) };
}
function daReceitaWs(d) {
  const endereco = [[join(d.logradouro), clean(d.numero)].filter(Boolean).join(', ') + (clean(d.complemento) ? ' - ' + clean(d.complemento) : ''), clean(d.bairro),
    [clean(d.municipio), clean(d.uf)].filter(Boolean).join('/'), clean(d.cep) && 'CEP ' + clean(d.cep)].filter(Boolean).join(' - ');
  return { razao: clean(d.nome), fantasia: clean(d.fantasia), situacao: clean(d.situacao), endereco,
    telefone: clean(d.telefone).split('/')[0].replace(/\D/g, ''), email: clean(d.email).toLowerCase(),
    atividade: clean(d.atividade_principal?.[0]?.text), abertura: clean(d.abertura) };
}

// -> { ok: true, dados } | { ok: false, motivo: 'nao_encontrado' | 'indisponivel' }
async function consultarCnpj(cnpj) {
  const hit = cache.get(cnpj);
  if (hit && Date.now() - hit.t < TTL) return hit.r;
  const guarda = r => { if (cache.size > 500) cache.clear(); cache.set(cnpj, { t: Date.now(), r }); return r; };
  try {
    const a = await get(`${brasilapi()}/${cnpj}`);
    if (a.status === 200 && a.data?.razao_social) return guarda({ ok: true, dados: daBrasilApi(a.data) });
    if (a.status === 404) return guarda({ ok: false, motivo: 'nao_encontrado' });
  } catch { /* tenta o serviço reserva */ }
  try {
    const b = await get(`${receitaws()}/${cnpj}`);
    if (b.status === 200 && b.data?.status !== 'ERROR' && b.data?.nome) return guarda({ ok: true, dados: daReceitaWs(b.data) });
    if (b.data?.status === 'ERROR' && /inv[aá]lido|n[aã]o encontrado/i.test(b.data.message || '')) return guarda({ ok: false, motivo: 'nao_encontrado' });
  } catch { /* sem resposta */ }
  return { ok: false, motivo: 'indisponivel' }; // não guarda em cache: tenta de novo na próxima vez
}

module.exports = { consultarCnpj };
