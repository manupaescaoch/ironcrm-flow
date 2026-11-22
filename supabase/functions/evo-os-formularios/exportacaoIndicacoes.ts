import { z } from 'npm:zod@3'
import { safeEqual } from '../_shared/telegram.ts'

// Server-to-server read only: distinct credential and server-owned unit scopes.
export const ACAO_EXPORTAR = 'exportar_indicacoes_confirmadas'
const unidades = {
  setubal: '00000000-0000-0000-0000-000000000000',
  boa_viagem: 'f3d048da-31d7-48df-b1f1-7e2a809c9a9a',
  madalena: 'b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6',
} as const
const dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s => {
  const d = new Date(`${s}T12:00:00Z`)
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === s
})
const pedidoSchema = z.object({
  acao: z.literal(ACAO_EXPORTAR), unidade: z.enum(['setubal', 'boa_viagem', 'madalena']),
  periodo_inicio: dia, periodo_fim: dia,
}).strict().refine(p => {
  const dias = (Date.parse(p.periodo_fim) - Date.parse(p.periodo_inicio)) / 86400000
  return dias >= 0 && dias < 366
})
type Linha = {
  id: string; unidade_id: string; lead_id: string; indicador_lead_id: string | null;
  fechou_matricula: boolean; data_interacao: string; data_fechamento: string | null;
  indicacao_vinculada_em: string | null; indicacao_vinculada_por: string | null;
  indicacao_evidencia: { confirmacao_expressa?: boolean; usuario_id?: string; unidade_id?: string; indicador_lead_id?: string; lead_indicado_id?: string } | null;
}
export function vinculosConfirmados(rows: Linha[], unidadeId: string, ids: Set<string>) {
  return rows.filter(r => r.unidade_id === unidadeId && r.fechou_matricula && r.data_fechamento &&
    r.indicador_lead_id && r.indicador_lead_id !== r.lead_id &&
    r.indicacao_vinculada_em && r.indicacao_vinculada_por &&
    r.indicacao_evidencia?.confirmacao_expressa === true &&
    r.indicacao_evidencia.usuario_id === r.indicacao_vinculada_por &&
    r.indicacao_evidencia.unidade_id === r.unidade_id &&
    r.indicacao_evidencia.indicador_lead_id === r.indicador_lead_id &&
    r.indicacao_evidencia.lead_indicado_id === r.lead_id &&
    ids.has(r.lead_id) && ids.has(r.indicador_lead_id))
    .map(r => ({ interacao_id: r.id, unidade_id: r.unidade_id, lead_indicado_id: r.lead_id,
      indicador_lead_id: r.indicador_lead_id, data_interacao: r.data_interacao,
      data_matricula: r.data_fechamento, vinculada_em: r.indicacao_vinculada_em,
      status_conciliacao: 'vinculada', indicador_abc_id: null, indicado_abc_id: null,
      identidade_abc: 'nao_verificada' }))
}
// A short page alone does not prove completeness (the API may cap rows).
// Require exact coverage, stable counts and unique records before declaring it.
async function lerCobertura(build: (head: boolean) => any): Promise<any[]> {
  const rows: any[] = []
  const ids = new Set<string>()
  let total: number | undefined
  for (let from = 0; ; from += 1000) {
    const { data, error, count } = await build(false).range(from, from + 999)
    if (error) throw error
    if (!Array.isArray(data) || !Number.isSafeInteger(count) || count < 0 ||
      (total !== undefined && count !== total) || data.length > 1000)
      throw new Error('cobertura_nao_verificavel')
    total = count
    for (const row of data) {
      if (typeof row.id !== 'string' || !row.id || ids.has(row.id))
        throw new Error('cobertura_nao_verificavel')
      ids.add(row.id)
      rows.push(row)
    }
    if (rows.length > count || (data.length < 1000 && rows.length !== count))
      throw new Error('cobertura_nao_verificavel')
    if (rows.length === count) break
  }
  const { error, count } = await build(true)
  if (error) throw error
  if (count !== total) throw new Error('cobertura_nao_verificavel')
  return rows
}
export async function exportarIndicacoes(body: unknown, header: string | null,
  deps: { secret?: string; scopes?: string; client: () => any }) {
  if (!deps.secret || !safeEqual(header, deps.secret)) return { status: 401, body: { error: 'unauthorized' } }
  const parsed = pedidoSchema.safeParse(body)
  if (!parsed.success) return { status: 400, body: { error: 'pedido_invalido' } }
  const p = parsed.data
  // Missing, malformed or unknown configuration grants nothing, not all units.
  const scopes = deps.scopes?.split(',').map(s => s.trim()) ?? []
  if (!scopes.length || scopes.some(s => !Object.hasOwn(unidades, s)) || !scopes.includes(p.unidade))
    return { status: 403, body: { error: 'unidade_nao_autorizada' } }
  const uid = unidades[p.unidade]
  try {
    const client = deps.client()
    const { data: unidade, error: ue } = await client.from('unidades').select('id').eq('id', uid).eq('ativo', true).maybeSingle()
    if (ue) throw ue
    if (!unidade) return { status: 403, body: { error: 'unidade_nao_autorizada' } }
    const lerInteracoes = (head: boolean) => client.from('interacoes')
        .select('id,unidade_id,lead_id,indicador_lead_id,fechou_matricula,data_interacao,data_fechamento,indicacao_vinculada_em,indicacao_vinculada_por,indicacao_evidencia', { count: 'exact', head })
        .eq('unidade_id', uid).eq('fechou_matricula', true).not('indicador_lead_id', 'is', null)
        .gte('data_interacao', `${p.periodo_inicio}T00:00:00-03:00`)
        .lt('data_interacao', new Date(Date.parse(`${p.periodo_fim}T00:00:00-03:00`) + 86400000).toISOString())
        .order('data_interacao').order('id')
    const rows: Linha[] = await lerCobertura(lerInteracoes)
    const wanted = Array.from(new Set(rows.flatMap(r => [r.lead_id, r.indicador_lead_id]).filter((id): id is string => !!id)))
    const ids = new Set<string>()
    for (let i = 0; i < wanted.length; i += 200) {
      const data = await lerCobertura(head => client.from('leads').select('id', { count: 'exact', head })
        .eq('unidade_id', uid).in('id', wanted.slice(i, i + 200)).order('id'))
      for (const lead of data) ids.add(lead.id)
    }
    const indicacoes = vinculosConfirmados(rows, uid, ids)
    return { status: 200, body: { versao: 1, unidade: p.unidade, unidade_id: uid,
      leitura: 'completa',
      periodo_inicio: p.periodo_inicio, periodo_fim: p.periodo_fim, fuso: 'America/Recife',
      indicacoes, total_indicacoes: indicacoes.length, identidade_abc: 'nao_verificada',
      atualizado_em: new Date().toISOString() } }
  } catch {
    return { status: 503, body: { error: 'consulta_indisponivel' } }
  }
}