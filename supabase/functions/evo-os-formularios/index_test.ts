import { handle, validarPedido, UNIDADES } from './index.ts'

const assert = (v: boolean, m: string) => { if (!v) throw new Error(m) }
const SECRET = 'segredo-de-teste-isolado'
const req = (body: unknown, token?: string) => new Request('http://x', {
  method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { 'x-evo-token': token } : {}) },
  body: JSON.stringify(body),
})

function fakeClient(tabelas: string[]) {
  return () => ({
    from: (t: string) => {
      tabelas.push(t)
      const q: any = { select: () => q, in: () => q, gte: () => q, lte: () => q, order: () => q,
        range: async () => ({ data: [{ id: '1', unidade_id: UNIDADES.madalena, created_at: '2026-11-10T12:00:00Z' }], error: null }) }
      return q
    },
  })
}

Deno.test('sem token ou token errado → 401', async () => {
  const body = { periodo_inicio: '2026-11-01', periodo_fim: '2026-11-15' }
  assert((await handle(req(body), { secret: SECRET })).status === 401, 'sem token')
  assert((await handle(req(body, 'errado'), { secret: SECRET })).status === 401, 'token errado')
})

Deno.test('secret não configurado recusa tudo', async () => {
  const r = await handle(req({ periodo_inicio: '2026-11-01', periodo_fim: '2026-11-15' }, 'qualquer'), { secret: undefined })
  assert(r.status === 401, 'deve recusar sem secret')
})

Deno.test('GET recusado', async () => {
  const r = await handle(new Request('http://x', { method: 'GET', headers: { 'x-evo-token': SECRET } }), { secret: SECRET })
  assert(r.status === 405, 'só POST')
})

Deno.test('validação de período, unidade e tipo', () => {
  assert(!validarPedido({}).ok, 'período obrigatório')
  assert(!validarPedido({ periodo_inicio: '2026-11-15', periodo_fim: '2026-11-01' }).ok, 'fim antes do início')
  assert(!validarPedido({ periodo_inicio: '2025-01-01', periodo_fim: '2026-11-15' }).ok, 'mais de 366 dias')
  assert(!validarPedido({ periodo_inicio: '2026-11-01', periodo_fim: '2026-11-15', unidade: 'xpto' }).ok, 'unidade inválida')
  assert(!validarPedido({ periodo_inicio: '2026-11-01', periodo_fim: '2026-11-15', tipo: 'leads' }).ok, 'tipo inválido')
  const ok = validarPedido({ periodo_inicio: '2026-11-01', periodo_fim: '2026-11-15', unidade: 'setubal' })
  assert(ok.ok && ok.pedido.unidades.length === 1 && ok.pedido.unidades[0] === UNIDADES.setubal, 'setubal')
})

Deno.test('token correto lê só as tabelas pedidas', async () => {
  const lidas: string[] = []
  const r = await handle(req({ tipo: 'nps', periodo_inicio: '2026-11-01', periodo_fim: '2026-11-15' }, SECRET), { secret: SECRET, client: fakeClient(lidas) })
  const j = await r.json()
  assert(r.status === 200, 'status 200')
  assert(lidas.length === 1 && lidas[0] === 'nps_respostas', 'só nps')
  assert(j.total_nps === 1 && j.nps[0].unidade === 'madalena' && !('cancelamentos' in j), 'formato nps')

  const lidas2: string[] = []
  const r2 = await handle(req({ periodo_inicio: '2026-11-01', periodo_fim: '2026-11-15' }, SECRET), { secret: SECRET, client: fakeClient(lidas2) })
  const j2 = await r2.json()
  assert(lidas2.sort().join() === 'cancelamento_solicitacoes,nps_respostas', 'todos lê as duas')
  assert(j2.total_cancelamentos === 1 && j2.total_nps === 1, 'totais')
})

Deno.test('indicacoes: opt-in, só registros, status sem vínculo por nome', async () => {
  const { validarPedido: v, montarIndicacoes: m } = await import('./index.ts')
  const base = { periodo_inicio: '2026-11-01', periodo_fim: '2026-11-21' }
  if (!v({ ...base, tipo: 'indicacoes' }).ok) throw new Error('deveria aceitar')
  if (v({ ...base, tipo: 'indicacoes', modo: 'painel' }).ok) throw new Error('painel não permitido')
  const out = m([
    { id: '1', unidade_id: 'x', lead_id: 'a', quem_indicou: 'JOÃO', indicador_lead_id: null },
    { id: '2', unidade_id: 'x', lead_id: 'b', quem_indicou: 'MARIA', indicador_lead_id: 'c' },
  ], { a: 'ANA', b: 'BIA', c: 'MARIA SILVA' })
  if (out[0].status_conciliacao !== 'pendente_conciliacao' || out[0].indicador_lead_id !== null) throw new Error('legado deve ficar pendente')
  if (out[1].status_conciliacao !== 'vinculada' || out[1].indicador_nome !== 'MARIA SILVA') throw new Error('vínculo')
})

Deno.test('indicacoes: sem token = 401', async () => {
  const { handle: h } = await import('./index.ts')
  const res = await h(new Request('http://x', { method: 'POST', body: JSON.stringify({ tipo: 'indicacoes' }) }), { secret: 's' })
  if (res.status !== 401) throw new Error(String(res.status))
  await res.body?.cancel()
})
