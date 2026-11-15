import { classificarNps, montarPainel, resumoNps, resumoCancelamentos, ranking } from './resumo.ts'
const assert = (v: boolean, m: string) => { if (!v) throw new Error(m) }

Deno.test('classificação NPS: 9–10 promotor, 7–8 neutro, 0–6 detrator', () => {
  assert(classificarNps(10) === 'promotor' && classificarNps(9) === 'promotor', 'promotor')
  assert(classificarNps(8) === 'neutro' && classificarNps(7) === 'neutro', 'neutro')
  assert(classificarNps(6) === 'detrator' && classificarNps(0) === 'detrator', 'detrator')
  assert(classificarNps(null) === null, 'sem nota')
})

Deno.test('NPS = % promotores − % detratores', () => {
  const r = resumoNps([{ nota_nps: 10 }, { nota_nps: 9 }, { nota_nps: 8 }, { nota_nps: 3 }])
  assert(r.nps === 25 && r.promotores === 2 && r.neutros === 1 && r.detratores === 1, `nps ${r.nps}`)
  assert(resumoNps([]).nps === null, 'sem respostas não inventa nota')
})

Deno.test('ranking conta listas uma vez por resposta', () => {
  const r = ranking([{ m: ['PREÇO', 'PREÇO', 'HORÁRIO'] }, { m: ['PREÇO'] }, { m: null }], 'm')
  assert(r[0].valor === 'PREÇO' && r[0].total === 2 && r[1].total === 1, 'contagem')
})

Deno.test('cancelamentos: contatos autorizados só quando true', () => {
  const r = resumoCancelamentos([{ aceita_contato_futuro: true }, { aceita_contato_futuro: null }, { aceita_contato_futuro: false }])
  assert(r.aceita_contato_futuro === 1 && r.solicitacoes === 3, 'consentimento explícito')
})

Deno.test('mês no horário de Recife e separação por unidade', () => {
  const p = montarPainel(null, [
    { nota_nps: 10, unidade: 'setubal', created_at: '2026-11-01T02:00:00Z' }, // 31/10 23h Recife
    { nota_nps: 5, unidade: 'madalena', created_at: '2026-11-01T12:00:00Z' },
  ]) as any
  assert(p.nps.por_mes.map((m: any) => m.mes).join() === '2026-10,2026-11', 'meses')
  assert(p.nps.por_unidade.length === 2 && !('cancelamentos' in p), 'unidades')
})
