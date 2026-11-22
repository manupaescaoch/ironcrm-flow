import { handle, UNIDADES } from './index.ts'
import { ACAO_EXPORTAR, exportarIndicacoes, vinculosConfirmados } from './exportacaoIndicacoes.ts'
const assert = (v: boolean) => { if (!v) throw new Error('assertion failed') }
const body = { acao: ACAO_EXPORTAR, unidade: 'boa_viagem', periodo_inicio: '2026-01-01', periodo_fim: '2026-11-21' }
const secret = 'exportacao-apenas-teste'
const never = () => { throw new Error('must not access database') }
const request = (token?: string, b: unknown = body) => new Request('http://local', { method: 'POST', headers: token ? { 'x-evo-token': token } : {}, body: JSON.stringify(b) })
Deno.test('exportação recusa sem chave e não aceita chave de formulários', async () => {
  assert((await handle(request('forms'), { secret: 'forms', client: never })).status === 401)
  assert((await handle(request(), { exportSecret: secret, client: never })).status === 401)
  assert((await handle(request('errada'), { exportSecret: secret, client: never })).status === 401)
})
Deno.test('chave de exportação nunca autoriza leitura dos formulários', async () => {
  assert((await handle(request(secret, { tipo: 'nps' }), { secret: 'forms', exportSecret: secret, client: never })).status === 401)
})
Deno.test('exportação limita unidade por configuração exclusiva do servidor', async () => {
  for (const scopes of [undefined, '', 'setubal', 'todas', 'boa_viagem,desconhecida']) {
    assert((await exportarIndicacoes(body, secret, { secret, scopes, client: never })).status === 403)
  }
})
Deno.test('exportação rejeita todas, URLs, datas impossíveis e períodos sem limite', async () => {
  for (const b of [{ ...body, unidade: 'todas' }, { ...body, url: 'https://external' },
    { ...body, periodo_inicio: '2026-02-30' }, { ...body, periodo_inicio: '2024-01-01' }]) {
    assert((await exportarIndicacoes(b, secret, { secret, scopes: 'boa_viagem', client: never })).status === 400)
  }
})
const base = { id: 'i', unidade_id: UNIDADES.boa_viagem, lead_id: 'a', indicador_lead_id: 'b',
  fechou_matricula: true, data_interacao: '2026-11-01', data_fechamento: '2026-11-01',
  indicacao_vinculada_em: '2026-11-02', indicacao_vinculada_por: 'humano',
  indicacao_evidencia: { confirmacao_expressa: true, usuario_id: 'humano', unidade_id: UNIDADES.boa_viagem, indicador_lead_id: 'b', lead_indicado_id: 'a' } }
Deno.test('exportação só retorna vínculo humano com matrícula e ambas as identidades na unidade', () => {
  const ids = new Set(['a', 'b'])
  const out = vinculosConfirmados([base, { ...base, indicador_lead_id: null }, { ...base, fechou_matricula: false },
    { ...base, indicacao_vinculada_por: null }, { ...base, unidade_id: UNIDADES.setubal },
    { ...base, indicador_lead_id: 'a' }, { ...base, indicador_lead_id: 'c' }], UNIDADES.boa_viagem, ids)
  assert(out.length === 1)
  assert(out[0].indicador_abc_id === null && out[0].indicado_abc_id === null && out[0].identidade_abc === 'nao_verificada')
  assert(!('nome' in out[0]) && !('telefone' in out[0]) && !('quem_indicou_texto' in out[0]))
})
Deno.test('150 legados por texto nunca são exportados, nem vínculo sem evidência expressa', () => {
  const legados = Array.from({length:150}, (_,i) => ({...base,id:String(i),indicador_lead_id:null,indicacao_evidencia:null}))
  const rows = [...legados, {...base,indicacao_evidencia:null}, {...base,indicacao_evidencia:{...base.indicacao_evidencia,usuario_id:'outro'}}]
  assert(vinculosConfirmados(rows,UNIDADES.boa_viagem,new Set(['a','b'])).length===0)
})
Deno.test('tokens de Marketing e Benefícios não autorizam exportação', async () => {
  for (const token of ['marketing-fixture', 'beneficios-fixture']) {
    assert((await handle(request(token), { exportSecret: secret, exportScopes: 'setubal,boa_viagem,madalena', client: never })).status === 401)
  }
})
Deno.test('consulta vazia preserva ausência e aplica escopo a todas as leituras', async () => {
  const reads: string[] = []
  const client = () => ({ from: (table: string) => {
    reads.push(table)
    const q: any = { select: () => q, eq: (field: string, value: unknown) => {
      if (field === 'id' || field === 'unidade_id') assert(value === UNIDADES.boa_viagem)
      return q
    }, not: () => q, gte: () => q, lt: () => q, order: () => q,
    maybeSingle: async () => ({ data: { id: UNIDADES.boa_viagem }, error: null }),
    range: async () => ({ data: [], error: null, count: 0 }),
    then: (resolve: (value: unknown) => unknown) => Promise.resolve({ error: null, count: 0 }).then(resolve) }
    return q
  } })
  const res = await handle(request(secret), { exportSecret: secret, exportScopes: 'boa_viagem', client })
  const data = await res.json()
  assert(res.status === 200 && data.leitura === 'completa' && data.indicacoes.length === 0 && data.total_indicacoes === 0)
  assert(reads.join(',') === 'unidades,interacoes,interacoes')
})
Deno.test('falha de banco não é lista vazia nem revela erro interno', async () => {
  const r = await exportarIndicacoes(body, secret, { secret, scopes: 'boa_viagem', client: never })
  assert(r.status === 503 && JSON.stringify(r.body) === '{"error":"consulta_indisponivel"}')
})

function coverageClient(options: { total?: number | null; size?: number; failPage?: number; duplicate?: boolean; finalCount?: number; leadsNull?: boolean } = {}) {
  const total = options.total === undefined ? 1001 : options.total
  return () => ({ from: (table: string) => {
    const q: any = {
      select: () => q, eq: () => q, not: () => q, gte: () => q, lt: () => q, order: () => q, in: () => q,
      maybeSingle: async () => ({ data: { id: UNIDADES.boa_viagem }, error: null }),
      range: async (from: number) => {
        if (table === 'leads') return { data: options.leadsNull ? null : [{ id: 'a' }, { id: 'b' }], count: 2, error: null }
        const size = Math.min(options.size ?? 1000, Math.max(0, (total ?? 0) - from))
        return { data: Array.from({ length: size }, (_, i) => ({ ...base, id: options.duplicate ? 'duplicate' : `i${from + i}` })),
          count: total, error: options.failPage === from ? { message: 'private failure' } : null }
      },
      then: (resolve: (value: unknown) => unknown) => Promise.resolve({ error: null,
        count: table === 'leads' ? 2 : options.finalCount ?? total }).then(resolve),
    }
    return q
  } })
}
Deno.test('leitura completa exige todas as páginas e identidades verificadas na unidade', async () => {
  const r = await exportarIndicacoes(body, secret, { secret, scopes: 'boa_viagem', client: coverageClient() })
  const j = r.body as any
  assert(r.status === 200 && j.leitura === 'completa' && j.versao === 1)
  assert(j.total_indicacoes === 1001 && j.indicacoes.length === 1001)
  assert(j.fuso === 'America/Recife' && j.identidade_abc === 'nao_verificada')
  assert(j.indicacoes.every((i: any) => i.indicado_abc_id === null && i.indicador_abc_id === null))
})
Deno.test('falha de paginação jamais declara leitura completa', async () => {
  const r = await exportarIndicacoes(body, secret, { secret, scopes: 'boa_viagem', client: coverageClient({ failPage: 1000 }) })
  assert(r.status === 503 && !('leitura' in r.body) && !('indicacoes' in r.body))
})
Deno.test('truncamento, contagem ausente, duplicação ou alteração de cobertura não declaram completa', async () => {
  for (const options of [{ size: 500 }, { total: null }, { duplicate: true }, { finalCount: 1002 }]) {
    const r = await exportarIndicacoes(body, secret, { secret, scopes: 'boa_viagem', client: coverageClient(options) })
    assert(r.status === 503 && !('leitura' in r.body))
  }
})
Deno.test('falha de leitura das identidades não declara cobertura completa', async () => {
  const r = await exportarIndicacoes(body, secret, { secret, scopes: 'boa_viagem', client: coverageClient({ leadsNull: true }) })
  assert(r.status === 503 && !('leitura' in r.body))
})