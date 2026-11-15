// Resumo tipo painel dos formulários de Cancelamento e NPS (funções puras, sem banco).
type Row = Record<string, any>

const mesRecife = (iso: string) => new Date(Date.parse(iso) - 3 * 3_600_000).toISOString().slice(0, 7)
const media = (vals: unknown[]): number | null => {
  const n = vals.map(Number).filter((v) => Number.isFinite(v))
  return n.length ? Math.round((n.reduce((a, b) => a + b, 0) / n.length) * 100) / 100 : null
}
const pct = (num: number, den: number) => (den ? Math.round((num / den) * 10_000) / 100 : null)

// Conta valores (texto ou lista), ordena do mais citado ao menos citado.
export function ranking(rows: Row[], campo: string): { valor: string; total: number; percentual: number | null }[] {
  const m = new Map<string, number>()
  for (const r of rows) {
    const v = r[campo]
    const itens = Array.isArray(v) ? v : v == null || v === '' ? [] : [v]
    for (const i of new Set(itens.map((x) => String(x).trim()).filter(Boolean))) m.set(i, (m.get(i) ?? 0) + 1)
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([valor, total]) => ({ valor, total, percentual: pct(total, rows.length) }))
}

export function classificarNps(nota: unknown): 'promotor' | 'neutro' | 'detrator' | null {
  const n = Number(nota)
  if (nota == null || !Number.isFinite(n)) return null
  return n >= 9 ? 'promotor' : n >= 7 ? 'neutro' : 'detrator'
}

export function resumoNps(rows: Row[]) {
  const c = { promotor: 0, neutro: 0, detrator: 0 }
  for (const r of rows) { const k = classificarNps(r.nota_nps); if (k) c[k]++ }
  const validas = c.promotor + c.neutro + c.detrator
  return {
    respostas: rows.length,
    nps: validas ? Math.round(((c.promotor - c.detrator) / validas) * 100) : null,
    promotores: c.promotor, neutros: c.neutro, detratores: c.detrator,
    percentual_promotores: pct(c.promotor, validas), percentual_neutros: pct(c.neutro, validas), percentual_detratores: pct(c.detrator, validas),
    media_nota: media(rows.map((r) => r.nota_nps)),
    media_estrelas: {
      estrutura: media(rows.map((r) => r.estrelas_estrutura)),
      equipe: media(rows.map((r) => r.estrelas_equipe)),
      treino: media(rows.map((r) => r.estrelas_treino)),
    },
    pontos_positivos: ranking(rows, 'pontos_positivos'),
    pontos_melhoria: ranking(rows, 'pontos_melhoria'),
    tempo_aluno: ranking(rows, 'tempo_aluno'),
    status_tratativa: ranking(rows, 'status'),
    com_comentario: rows.filter((r) => String(r.comentario ?? '').trim()).length,
  }
}

export function resumoCancelamentos(rows: Row[]) {
  return {
    solicitacoes: rows.length,
    media_nota: media(rows.map((r) => r.nota)),
    motivos: ranking(rows, 'motivos'),
    problemas: ranking(rows, 'problemas'),
    planos: ranking(rows, 'plano'),
    solucoes_retencao: ranking(rows, 'solucoes_retencao'),
    vai_treinar_outro_local: ranking(rows, 'vai_treinar_outro_local'),
    proxima_escolha: ranking(rows, 'proxima_escolha'),
    fator_escolha: ranking(rows, 'fator_escolha'),
    acompanhamento: ranking(rows, 'acompanhamento'),
    evolucao: ranking(rows, 'evolucao'),
    status: ranking(rows, 'status'),
    aceita_contato_antes: rows.filter((r) => r.aceita_contato_antes === true).length,
    aceita_contato_futuro: rows.filter((r) => r.aceita_contato_futuro === true).length,
  }
}

// Agrupa por chave e aplica o resumo a cada grupo, em ordem.
const agrupar = (rows: Row[], chave: (r: Row) => string, f: (g: Row[]) => any) => {
  const m = new Map<string, Row[]>()
  for (const r of rows) { const k = chave(r); m.set(k, [...(m.get(k) ?? []), r]) }
  return [...m.keys()].sort().map((k) => ({ chave: k, ...f(m.get(k)!) }))
}

export function montarPainel(cancelamentos: Row[] | null, nps: Row[] | null) {
  const porUnidade = (r: Row) => r.unidade ?? 'sem_unidade'
  const porMes = (r: Row) => mesRecife(r.created_at)
  return {
    ...(nps ? { nps: {
      geral: resumoNps(nps),
      por_unidade: agrupar(nps, porUnidade, resumoNps).map(({ chave, ...x }) => ({ unidade: chave, ...x })),
      por_mes: agrupar(nps, porMes, resumoNps).map(({ chave, ...x }) => ({ mes: chave, ...x })),
    } } : {}),
    ...(cancelamentos ? { cancelamentos: {
      geral: resumoCancelamentos(cancelamentos),
      por_unidade: agrupar(cancelamentos, porUnidade, resumoCancelamentos).map(({ chave, ...x }) => ({ unidade: chave, ...x })),
      por_mes: agrupar(cancelamentos, porMes, resumoCancelamentos).map(({ chave, ...x }) => ({ mes: chave, ...x })),
    } } : {}),
  }
}
