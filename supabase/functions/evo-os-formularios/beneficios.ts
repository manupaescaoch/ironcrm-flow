import { z } from 'npm:zod@3'

const uuid = z.string().uuid()
const percentual = z.number().finite().min(0).multipleOf(5)
const indicado = z.object({
  interacao_id: uuid,
  lead_indicado_id: uuid,
  status: z.enum(['elegivel', 'carencia', 'inativo', 'pendente_conferencia']),
  percentual: z.union([z.literal(0), z.literal(5)]),
}).strict().superRefine((i, ctx) => {
  if (i.percentual !== (['elegivel', 'carencia'].includes(i.status) ? 5 : 0)) {
    ctx.addIssue({ code: 'custom', message: 'Percentual incompatível com a situação informada pelo EVO OS' })
  }
})
const resultado = z.object({
  indicador_lead_id: uuid,
  percentual_vigente: percentual,
  percentual_futuro: percentual,
  indicados: z.array(indicado).max(500),
}).strict()
const base = { acao: z.literal('sincronizar_beneficios'), versao: z.literal(1), sincronizacao_id: uuid, unidade_id: uuid }
const sucesso = z.object({
  ...base, status: z.literal('sucesso'), conferido_em: z.string().datetime({ offset: true }),
  valido_ate: z.string().datetime({ offset: true }), resultados: z.array(resultado).max(500),
}).strict().superRefine((s, ctx) => {
  if (Date.parse(s.valido_ate) <= Date.parse(s.conferido_em)) ctx.addIssue({ code: 'custom', message: 'Validade deve ser posterior à conferência' })
  const indicadores = new Set<string>(), interacoes = new Set<string>(), leads = new Set<string>()
  for (const r of s.resultados) {
    if (indicadores.has(r.indicador_lead_id)) ctx.addIssue({ code: 'custom', message: 'Indicador repetido' })
    indicadores.add(r.indicador_lead_id)
    for (const i of r.indicados) {
      if (interacoes.has(i.interacao_id) || leads.has(i.lead_indicado_id) || i.lead_indicado_id === r.indicador_lead_id) ctx.addIssue({ code: 'custom', message: 'Indicação repetida ou autoindicação' })
      interacoes.add(i.interacao_id); leads.add(i.lead_indicado_id)
    }
  }
  if (interacoes.size > 2000) ctx.addIssue({ code: 'custom', message: 'Máximo de 2000 indicações por conferência' })
})
const falha = z.object({
  ...base, status: z.literal('falha'), motivo: z.enum(['abc_indisponivel', 'identidade_pendente', 'conferencia_incompleta', 'erro_sincronizacao']),
}).strict()
export function validarBeneficios(body: unknown) {
  return body && typeof body === 'object' && 'status' in body && body.status === 'sucesso' ? sucesso.safeParse(body) : falha.safeParse(body)
}

// O CRM recebe os percentuais oficiais; não consulta a ABC EVO nem calcula descontos.
export async function receberBeneficios(body: unknown, client: any): Promise<Response> {
  const parsed = validarBeneficios(body)
  const headers = { 'Content-Type': 'application/json' }
  if (!parsed.success) return new Response(JSON.stringify({ error: 'payload_beneficios_invalido' }), { status: 400, headers })
  const { data, error } = await client.rpc('indicacoes_receber_conferencia', { _evento: parsed.data })
  if (error) {
    const status = error.code === '22023' ? 400 : error.code === '23505' ? 409 : 500
    return new Response(JSON.stringify({ error: status === 500 ? 'erro_sincronizacao' : 'conferencia_recusada' }), { status, headers })
  }
  return new Response(JSON.stringify(data), { status: 200, headers })
}
