// Leitura dos formulários de Cancelamento e NPS pelo EVO OS (somente leitura).
// Autenticação: header x-evo-token = secret EVO_FORMS_PAINEL_TOKEN (exclusivo; sem fallback).
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders as sdkCorsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { safeEqual } from '../_shared/telegram.ts'
import { montarPainel } from './resumo.ts'
import { receberBeneficios } from './beneficios.ts'
import { ACAO_EXPORTAR, exportarIndicacoes } from './exportacaoIndicacoes.ts'

const corsHeaders = {
  ...sdkCorsHeaders,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-evo-token',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export const UNIDADES: Record<string, string> = {
  madalena: 'b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6',
  boa_viagem: 'f3d048da-31d7-48df-b1f1-7e2a809c9a9a',
  setubal: '00000000-0000-0000-0000-000000000000',
}
const NOME_UNIDADE: Record<string, string> = Object.fromEntries(Object.entries(UNIDADES).map(([k, v]) => [v, k]))

const PAGE = 1000
const MAX_DIAS = 366
// 'indicacoes' é opt-in explícito: não entra em 'todos', preservando o payload legado.
const TIPOS = ['cancelamento', 'nps', 'todos', 'indicacoes'] as const
type Tipo = typeof TIPOS[number]

const COLS_CANCELAMENTO = [
  'id', 'created_at', 'updated_at', 'unidade_id', 'nome', 'ddi', 'telefone', 'plano', 'motivos', 'detalhamento',
  'problemas', 'acompanhamento', 'evolucao', 'nota', 'pontos_positivos', 'evitaria_saida', 'solucoes_retencao',
  'vai_treinar_outro_local', 'proxima_escolha', 'fator_escolha', 'aceita_contato_antes', 'aceita_contato_futuro', 'status',
].join(', ')
const COLS_NPS = [
  'id', 'created_at', 'unidade_id', 'nome', 'whatsapp', 'nota_nps', 'categoria', 'estrelas_estrutura', 'estrelas_equipe',
  'estrelas_treino', 'pontos_positivos', 'pontos_melhoria', 'tempo_aluno', 'comentario', 'lead_id', 'status',
  'acao_corretiva', 'prazo',
].join(', ')

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

export type Pedido = { tipo: Tipo; modo: 'registros' | 'painel'; unidades: string[]; unidade: string; inicio: string; fim: string }

// Valida o corpo do pedido; datas em YYYY-MM-DD no horário de Recife.
export function validarPedido(body: any): { ok: true; pedido: Pedido } | { ok: false; erro: string } {
  const tipo = (body?.tipo ?? 'todos') as Tipo
  if (!TIPOS.includes(tipo)) return { ok: false, erro: 'tipo inválido (cancelamento, nps ou todos)' }
  const modo = body?.modo ?? 'registros'
  if (modo !== 'registros' && modo !== 'painel') return { ok: false, erro: 'modo inválido (registros ou painel)' }
  if (tipo === 'indicacoes' && modo !== 'registros') return { ok: false, erro: 'indicacoes aceita apenas modo registros' }
  const unidade = String(body?.unidade ?? 'todas')
  if (unidade !== 'todas' && !UNIDADES[unidade]) return { ok: false, erro: 'unidade inválida (madalena, boa_viagem, setubal ou todas)' }
  const re = /^\d{4}-\d{2}-\d{2}$/
  const inicio = String(body?.periodo_inicio ?? '')
  const fim = String(body?.periodo_fim ?? '')
  if (!re.test(inicio) || !re.test(fim)) return { ok: false, erro: 'periodo_inicio e periodo_fim são obrigatórios (YYYY-MM-DD)' }
  const a = Date.parse(`${inicio}T00:00:00-03:00`)
  const b = Date.parse(`${fim}T00:00:00-03:00`)
  if (Number.isNaN(a) || Number.isNaN(b) || b < a) return { ok: false, erro: 'período inválido' }
  if ((b - a) / 86_400_000 + 1 > MAX_DIAS) return { ok: false, erro: `período máximo de ${MAX_DIAS} dias` }
  const unidades = unidade === 'todas' ? Object.values(UNIDADES) : [UNIDADES[unidade]]
  return { ok: true, pedido: { tipo, modo, unidades, unidade, inicio, fim } }
}

export function autorizado(header: string | null, secret: string | undefined): boolean {
  return !!secret && safeEqual(header, secret)
}

async function fetchAll(build: () => any): Promise<any[]> {
  const out: any[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await build().range(from, from + PAGE - 1)
    if (error) throw error
    const rows = data || []
    out.push(...rows)
    if (rows.length < PAGE) break
  }
  return out
}

// Dados mínimos da origem comercial; status derivado, sem vínculo por nome.
export function montarIndicacoes(rows: any[], nomes: Record<string, string>) {
  return rows.map((r) => ({
    interacao_id: r.id,
    unidade_id: r.unidade_id,
    unidade: NOME_UNIDADE[r.unidade_id] ?? null,
    lead_indicado_id: r.lead_id,
    lead_indicado_nome: nomes[r.lead_id] ?? null,
    fechou_matricula: !!r.fechou_matricula,
    data_interacao: r.data_interacao,
    data_matricula: r.data_fechamento ?? null,
    indicador_lead_id: r.indicador_lead_id ?? null,
    indicador_nome: r.indicador_lead_id ? (nomes[r.indicador_lead_id] ?? null) : null,
    quem_indicou_texto: r.quem_indicou,
    status_conciliacao: r.indicador_lead_id ? 'vinculada' : 'pendente_conciliacao',
    vinculada_em: r.indicacao_vinculada_em ?? null,
  }))
}

const comUnidade = (r: any) => ({ ...r, unidade: NOME_UNIDADE[r.unidade_id] ?? null })

type Dependencias = { secret?: string; exportSecret?: string; exportScopes?: string; client?: () => any }
export async function handle(req: Request, deps: Dependencias = {}): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)
  const body = await req.json().catch(() => ({}))
  if (body?.acao === ACAO_EXPORTAR) {
    const result = await exportarIndicacoes(body, req.headers.get('x-evo-token'), {
      secret: deps.exportSecret, scopes: deps.exportScopes, client: deps.client ?? clienteServidor,
    })
    return json(result.body, result.status)
  }
  if (!autorizado(req.headers.get('x-evo-token'), deps.secret)) return json({ error: 'unauthorized' }, 401)
  if (body?.acao === 'sincronizar_beneficios') {
    try {
      const client = deps.client ? deps.client() : clienteServidor()
      const res = await receberBeneficios(body, client)
      return new Response(res.body, { status: res.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    } catch {
      return json({ error: 'erro_sincronizacao' }, 500)
    }
  }
  const v = validarPedido(body)
  if (!v.ok) return json({ error: v.erro }, 400)
  const { tipo, modo, unidades, unidade, inicio, fim } = v.pedido

  try {
    const supabase = deps.client ? deps.client() : clienteServidor()
    const startTs = new Date(`${inicio}T00:00:00-03:00`).toISOString()
    const endTs = new Date(Date.parse(`${fim}T00:00:00-03:00`) + 86_400_000 - 1).toISOString()
    const ler = (tabela: string, cols: string) => fetchAll(() =>
      supabase.from(tabela).select(cols).in('unidade_id', unidades)
        .gte('created_at', startTs).lte('created_at', endTs)
        .order('created_at', { ascending: true }).order('id', { ascending: true }))

    if (tipo === 'indicacoes') {
      const rows = (await fetchAll(() =>
        supabase.from('interacoes')
          .select('id, unidade_id, lead_id, fechou_matricula, data_interacao, data_fechamento, quem_indicou, indicador_lead_id, indicacao_vinculada_em')
          .in('unidade_id', unidades).not('quem_indicou', 'is', null).neq('quem_indicou', '')
          .gte('data_interacao', inicio).lte('data_interacao', `${fim}T23:59:59`)
          .order('data_interacao', { ascending: true }).order('id', { ascending: true })))
      const ids = Array.from(new Set(rows.flatMap((r: any) => [r.lead_id, r.indicador_lead_id]).filter(Boolean)))
      const nomes: Record<string, string> = {}
      for (let i = 0; i < ids.length; i += 200) {
        const { data, error } = await supabase.from('leads').select('id, nome').in('id', ids.slice(i, i + 200))
        if (error) throw error
        for (const l of data || []) nomes[l.id] = l.nome
      }
      const indicacoes = montarIndicacoes(rows, nomes)
      return json({
        modo, tipo, unidade, periodo_inicio: inicio, periodo_fim: fim, fuso: 'America/Recife',
        indicacoes, total_indicacoes: indicacoes.length,
        pendentes_conciliacao: indicacoes.filter((i) => i.status_conciliacao === 'pendente_conciliacao').length,
        atualizado_em: new Date().toISOString(),
      })
    }

    const [cancelamentos, nps] = await Promise.all([
      tipo === 'nps' ? null : ler('cancelamento_solicitacoes', COLS_CANCELAMENTO),
      tipo === 'cancelamento' ? null : ler('nps_respostas', COLS_NPS),
    ])

    const canc = cancelamentos?.map(comUnidade) ?? null
    const resp = nps?.map(comUnidade) ?? null
    if (modo === 'painel') {
      return json({
        modo, tipo, unidade, periodo_inicio: inicio, periodo_fim: fim, fuso: 'America/Recife',
        ...montarPainel(canc, resp),
        atualizado_em: new Date().toISOString(),
      })
    }

    return json({
      modo, tipo, unidade, periodo_inicio: inicio, periodo_fim: fim, fuso: 'America/Recife',
      ...(cancelamentos ? { cancelamentos: canc, total_cancelamentos: cancelamentos.length } : {}),
      ...(nps ? { nps: resp, total_nps: nps.length } : {}),
      atualizado_em: new Date().toISOString(),
    })
  } catch (e) {
    console.error('evo-os-formularios', e)
    return json({ error: 'erro interno' }, 500)
  }
}

function clienteServidor() {
  const url = Deno.env.get('SUPABASE_URL'), key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !key) throw new Error('configuracao_indisponivel')
  return createClient(url, key)
}

// Mesmo histórico central, sem armazenar corpo, cabeçalho ou mensagem livre de erro.
export async function handleAuditado(req: Request, deps: Dependencias = {}) {
  const inicio = Date.now()
  const body = await req.clone().json().catch(() => null)
  const res = await handle(req, deps)
  if (body?.acao === 'sincronizar_beneficios' || body?.acao === ACAO_EXPORTAR) {
    try {
      const client = deps.client ? deps.client() : clienteServidor()
      const { error } = await client.from('integracao_requisicoes').insert({
        requisicao_id: crypto.randomUUID(), integracao: 'clube_indicacoes', recebida_em: new Date(inicio).toISOString(),
        metodo: req.method, token_presente: !!req.headers.get('x-evo-token')?.trim(),
        autenticacao: autorizado(req.headers.get('x-evo-token'), body?.acao === ACAO_EXPORTAR ? deps.exportSecret : deps.secret) ? 'autorizada' : (body?.acao === ACAO_EXPORTAR ? deps.exportSecret : deps.secret) ? 'recusada' : 'nao_configurada', modo: body.acao,
        status_http: res.status, motivo: res.status === 200 ? (body.status === 'falha' ? 'falha_origem' : 'sucesso') : res.status === 401 ? 'autenticacao_recusada' : res.status === 400 ? 'payload_ou_vinculo_invalido' : res.status === 409 ? 'conflito_id' : 'erro_interno',
        duracao_ms: Date.now() - inicio,
      })
      if (error) console.warn('clube_indicacoes_auditoria_indisponivel')
    } catch { console.warn('clube_indicacoes_auditoria_indisponivel') }
  }
  return res
}

if (import.meta.main) {
  Deno.serve((req) => handleAuditado(req, {
    secret: Deno.env.get('EVO_FORMS_PAINEL_TOKEN'),
    exportSecret: Deno.env.get('EVO_CRM_INDICACOES_EXPORT_KEY'),
    exportScopes: Deno.env.get('EVO_CRM_INDICACOES_EXPORT_UNIDADES'),
  }))
}
