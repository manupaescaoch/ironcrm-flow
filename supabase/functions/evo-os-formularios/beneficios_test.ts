import { validarBeneficios } from './beneficios.ts'
import { handleAuditado } from './index.ts'
const assert = (v: boolean, m: string) => { if (!v) throw new Error(m) }
const ids = Array.from({ length: 5 }, (_, i) => `10000000-0000-4000-8000-00000000000${i}`)
const evento = () => ({ acao: 'sincronizar_beneficios', versao: 1, sincronizacao_id: ids[0], unidade_id: ids[1], status: 'sucesso', conferido_em: '2026-11-21T09:00:00Z', valido_ate: '2026-11-22T09:00:00Z', resultados: [{ indicador_lead_id: ids[2], percentual_vigente: 5, percentual_futuro: 10, indicados: [{ interacao_id: ids[3], lead_indicado_id: ids[4], status: 'elegivel', percentual: 5 }] }] })
Deno.test('recebe 5% elegível e 5% em carência; inativo não tem benefício', () => {
  for (const [status, percentual] of [['elegivel', 5], ['carencia', 5], ['inativo', 0], ['pendente_conferencia', 0]]) {
    const e = evento(); Object.assign(e.resultados[0].indicados[0], { status, percentual });
    assert(validarBeneficios(e).success, String(status))
    e.resultados[0].indicados[0].percentual = percentual === 5 ? 0 : 5
    assert(!validarBeneficios(e).success, 'percentual incompatível')
  }
})
Deno.test('recusa percentual individual diferente de 5 e totais negativos', () => {
  const e = evento(); e.resultados[0].indicados[0].percentual = 7; assert(!validarBeneficios(e).success, '7%')
  const n = evento(); n.resultados[0].percentual_vigente = -5; assert(!validarBeneficios(n).success, 'negativo')
})
Deno.test('recusa IDs repetidos e autoindicação; não relaciona pelo nome', () => {
  const e = evento(); e.resultados[0].indicados.push(e.resultados[0].indicados[0]); assert(!validarBeneficios(e).success, 'duplicada')
  const a = evento(); a.resultados[0].indicados[0].lead_indicado_id = ids[2]; assert(!validarBeneficios(a).success, 'autoindicação')
  const b = evento(); b.resultados[0].indicador_lead_id = 'ANA'; assert(!validarBeneficios(b).success, 'nome não é ID')
})
Deno.test('exige validade e aceita apenas motivos fechados de falha', () => {
  const e = evento(); e.valido_ate = e.conferido_em; assert(!validarBeneficios(e).success, 'validade')
  const base = { acao: 'sincronizar_beneficios', versao: 1, sincronizacao_id: ids[0], unidade_id: ids[1], status: 'falha', motivo: 'abc_indisponivel' }
  assert(validarBeneficios(base).success, 'falha conhecida'); assert(!validarBeneficios({ ...base, motivo: 'mensagem com dados privados' }).success, 'erro livre')
})
Deno.test('sem chave/chave errada não grava; chave válida usa só RPC e auditoria sem segredo', async () => {
  const secret = 'somente-teste'; let escritas = 0; const registros: any[] = []
  const client = () => ({ rpc: () => { escritas++; return { data: { ok: true }, error: null } }, from: (t: string) => ({ insert: (r: any) => { assert(t === 'integracao_requisicoes', 'auditoria central'); registros.push(r); return { error: null } } }) })
  for (const token of ['', 'errada', secret]) {
    const req = new Request('http://local', { method: 'POST', headers: { 'content-type': 'application/json', 'x-evo-token': token }, body: JSON.stringify(evento()) })
    const res = await handleAuditado(req, { secret, client }); assert(res.status === (token === secret ? 200 : 401), 'autenticação')
    assert(!!res.headers.get('access-control-allow-origin'), 'CORS'); await res.body?.cancel()
  }
  assert(escritas === 1, 'só chave correta grava'); assert(registros.length === 3, 'audita todos')
  assert(registros[0].autenticacao === 'recusada' && registros[2].autenticacao === 'autorizada', 'valores do histórico')
  assert(!JSON.stringify(registros).includes(secret) && !JSON.stringify(registros).includes(ids[2]), 'sem segredo ou alunos')
})
Deno.test('payload inválido não chama RPC; conflitos e falhas mantêm HTTP', async () => {
  const secret = 'teste'; let calls = 0
  for (const [body, code, expected] of [[{ ...evento(), resultados: null }, null, 400], [evento(), '23505', 409], [evento(), '22023', 400], [evento(), 'XX000', 500]] as const) {
    const client = () => ({ rpc: () => { calls++; return { error: { code }, data: null } }, from: () => ({ insert: () => ({ error: null }) }) })
    const req = new Request('http://local', { method: 'POST', headers: { 'x-evo-token': secret }, body: JSON.stringify(body) })
    const res = await handleAuditado(req, { secret, client }); assert(res.status === expected, 'status'); await res.body?.cancel()
  }
  assert(calls === 3, 'inválido não gravou')
})
