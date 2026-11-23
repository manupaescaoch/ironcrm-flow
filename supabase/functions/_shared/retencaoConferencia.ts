/** Pure comparison between the signed-in tab reader and the service reader. Returns no personal data. */
export const CONSULTAS_CONFERENCIA = ['renovacoes', 'frequencia', 'treinos', 'aniversariantes'] as const;
export type ConsultaConferencia = typeof CONSULTAS_CONFERENCIA[number];
export type Resultado = 'aprovado' | 'divergente' | 'inconclusivo';
type Leitura = any;
type Ler = (q: { aba: ConsultaConferencia; cursor?: string | null }) => Promise<Leitura>;

const FLUXOS: Record<ConsultaConferencia, (string | null)[]> = {
  renovacoes: [null], frequencia: ['acompanhamento'], treinos: ['vencidos', 'a_vencer'], aniversariantes: [null],
};
const CAMPOS: Record<ConsultaConferencia, string[]> = {
  renovacoes: ['data', 'dias', 'status', 'plano'], frequencia: ['data', 'dias', 'status'],
  treinos: ['data', 'dias', 'status', 'professor'], aniversariantes: ['nascimento', 'aniversario_em'],
};

/** Reads every page of every list, keeping each list's cursor independent. */
export async function lerTodasPaginas(ler: Ler, aba: ConsultaConferencia, maxPaginas = 50): Promise<Leitura> {
  const primeiro = await ler({ aba, cursor: null });
  if (primeiro?.estado !== 'ok') return primeiro;
  for (const f of FLUXOS[aba]) {
    const alvo = f ? primeiro[f] : primeiro;
    let cur = alvo?.proximoCursor ?? null, n = 0;
    while (cur) {
      if (++n > maxPaginas) return { estado: 'indisponivel', motivo: 'paginacao_excedida' };
      const r = await ler({ aba, cursor: cur });
      if (r?.estado !== 'ok' || r.unit_id !== primeiro.unit_id) return { estado: 'indisponivel', motivo: 'paginacao_interrompida' };
      const p = f ? r[f] : r; alvo.itens.push(...(p?.itens ?? [])); cur = p?.proximoCursor ?? null;
    }
  }
  return primeiro;
}

function registros(aba: ConsultaConferencia, r: Leitura) {
  const out = new Map<string, Record<string, unknown>>();
  for (const f of FLUXOS[aba]) {
    const lista = f ? r?.[f] : r;
    for (const i of lista?.itens ?? []) {
      const id = aba === 'aniversariantes' ? i.student_uid : i.registro_uid;
      out.set(`${f ?? ''}|${id}`, i);
    }
  }
  return out;
}
const total = (aba: ConsultaConferencia, r: Leitura) => FLUXOS[aba].reduce((s, f) => s + ((f ? r?.[f] : r)?.itens?.length ?? 0), 0);
const parcial = (aba: ConsultaConferencia, r: Leitura) => !!r?.parcial || FLUXOS[aba].some(f => (f ? r?.[f] : r)?.status === 'parcial');

/** OS uses attendanceEnvelope for both modes, but service flattens only the individual list.
 * Geographic period/cobertura_inicio describe another dataset and cannot be compared to it.
 * Never infer individual reference/coverage from geographic metadata or request defaults. */
export function preservarMetadadosAusentes(normal: Leitura, raw: Leitura) {
  if (normal?.estado !== 'ok' || !normal.acompanhamento) return normal;
  return { ...normal, acompanhamento: { ...normal.acompanhamento,
    referencia: raw?.acompanhamento?.referencia ?? null,
    dias: raw?.acompanhamento?.dias ?? null } };
}
const diaCivil = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v ? v : null;
function metadadosAusentes(r: Leitura) {
  const lista = r?.acompanhamento;
  const m = r?.autenticacao === 'servico' ? r : lista;
  return { dias: [7, 14, 21, 30].includes(m?.dias) ? m.dias : null,
    referencia: diaCivil(m?.referencia), cobertura: ['ok', 'parcial'].includes(lista?.status) ? lista.status : null };
}

export function compararConsulta(aba: ConsultaConferencia, abas: Leitura, rotinas: Leitura) {
  const base = { consulta: aba, registrosAbas: null as number | null, registrosRotinas: null as number | null,
    correspondentes: 0, somenteAbas: 0, somenteRotinas: 0, camposDivergentes: 0, diferencas: [] as string[], resultado: 'inconclusivo' as Resultado };
  if (abas?.estado !== 'ok' || rotinas?.estado !== 'ok') {
    if (abas?.estado !== 'ok') base.diferencas.push(`Leitura das abas indisponível (${abas?.motivo ?? abas?.estado ?? 'sem resposta'})`);
    if (rotinas?.estado !== 'ok') base.diferencas.push(`Leitura das rotinas indisponível (${rotinas?.motivo ?? rotinas?.estado ?? 'sem resposta'})`);
    return base;
  }
  const a = registros(aba, abas), s = registros(aba, rotinas);
  base.registrosAbas = total(aba, abas); base.registrosRotinas = total(aba, rotinas);
  const camposDif = new Set<string>();
  for (const [k, ia] of a) {
    const is = s.get(k);
    if (!is) { base.somenteAbas++; continue; }
    base.correspondentes++;
    const dif = CAMPOS[aba].filter(c => (ia[c] ?? null) !== (is[c] ?? null));
    if (dif.length) { base.camposDivergentes++; dif.forEach(c => camposDif.add(c)); }
  }
  for (const k of s.keys()) if (!a.has(k)) base.somenteRotinas++;
  if (base.somenteAbas || base.somenteRotinas) base.diferencas.push(`Registros sem correspondência: ${base.somenteAbas} só nas abas, ${base.somenteRotinas} só nas rotinas`);
  if (camposDif.size) base.diferencas.push(`Campos diferentes em ${base.camposDivergentes} registros: ${[...camposDif].join(', ')}`);
  let metadadosIncompletos = false;
  if (aba === 'frequencia') {
    const ma = metadadosAusentes(abas), ms = metadadosAusentes(rotinas);
    for (const c of ['dias', 'referencia', 'cobertura'] as const) {
      if (ma[c] === null || ms[c] === null) {
        metadadosIncompletos = true;
        base.diferencas.push(`Metadado individual "${c}" não comprovado: abas ${ma[c] ?? '—'}, rotinas ${ms[c] ?? '—'}`);
      } else if (ma[c] !== ms[c]) base.diferencas.push(`Filtro/data/cobertura individual "${c}" diferente: abas ${ma[c]}, rotinas ${ms[c]}`);
    }
  } else {
    for (const c of ['dias', 'referencia', 'periodo_inicio', 'periodo_fim', 'cobertura_inicio'] as const)
      if ((abas[c] ?? null) !== (rotinas[c] ?? null)) base.diferencas.push(`Filtro/data "${c}" diferente: abas ${abas[c] ?? '—'}, rotinas ${rotinas[c] ?? '—'}`);
  }
  for (const f of FLUXOS[aba]) {
    const ta = (f ? abas[f] : abas)?.total ?? null, ts = (f ? rotinas[f] : rotinas)?.total ?? null;
    if (ta !== ts) base.diferencas.push(`Total informado${f ? ` (${f})` : ''} diferente: abas ${ta ?? '—'}, rotinas ${ts ?? '—'}`);
  }
  const pa = aba === 'frequencia' ? abas.acompanhamento?.status === 'parcial' : parcial(aba, abas);
  const ps = aba === 'frequencia' ? rotinas.acompanhamento?.status === 'parcial' : parcial(aba, rotinas);
  if (pa !== ps) base.diferencas.push(`Cobertura diferente: abas ${pa ? 'parcial' : 'completa'}, rotinas ${ps ? 'parcial' : 'completa'}`);
  const divergente = base.diferencas.length > 0;
  if (!divergente && (pa || ps)) base.diferencas.push('Cobertura parcial nas duas leituras: correspondência não comprova dados completos');
  if (!divergente && base.correspondentes === 0) base.diferencas.push('Nenhum registro nas duas leituras: sem registros para comparar');
  base.resultado = metadadosIncompletos || (aba === 'treinos' && (pa || ps)) ? 'inconclusivo' : divergente ? 'divergente' : (pa || ps || base.correspondentes === 0) ? 'inconclusivo' : 'aprovado';
  return base;
}
