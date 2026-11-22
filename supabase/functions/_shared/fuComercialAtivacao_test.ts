import { fuComercialNoGrupo, lerUnidadesFuGrupo, notificacaoFuGrupoLiberada, avisarFuComercialGrupo } from './fuComercialGrupos.ts';
const bv = 'f3d048da-31d7-48df-b1f1-7e2a809c9a9a';
const mad = 'b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6';
const stb = '00000000-0000-0000-0000-000000000000';
const assert = (v: boolean) => { if (!v) throw new Error('Regra de ativação violada'); };
function config(value: unknown) {
  let accesses = 0;
  return {
    get accesses() { return accesses; },
    admin: { from(table: string) {
      accesses++;
      if (table !== 'app_config') throw new Error('Leitura ou escrita não permitida neste ensaio');
      const q: any = { select: () => q, eq: () => q, maybeSingle: async () => ({ data: { valor: JSON.stringify(value) }, error: null }) };
      return q;
    } },
  };
}
Deno.test('Setúbal preserva Z-API e BV/Madalena bloqueiam somente D+ comerciais mesmo com avisos desligados', async () => {
  const units = await lerUnidadesFuGrupo(config({ ativo: true, unidades: [bv, mad], notificacoes_ativas: false, inicio: '2026-11-23' }).admin);
  for (const u of [bv, mad]) {
    for (const tipo of ['D+1', 'D+7', 'D+15']) assert(fuComercialNoGrupo(units, u, tipo));
    for (const tipo of ['M+3', 'M+32', 'M+7', 'M+21', 'M+15', 'M+30', 'REAG']) assert(!fuComercialNoGrupo(units, u, tipo));
  }
  assert(!fuComercialNoGrupo(units, stb, 'D+1'));
});
Deno.test('nenhum aviso sem homologação explícita: não consulta leads, reserva ou envia', async () => {
  const c = config({ ativo: true, unidades: [bv, mad], notificacoes_ativas: false, inicio: '2026-11-23' });
  let envios = 0;
  const r = await avisarFuComercialGrupo(c.admin, new Set([bv, mad]), null, false, new Date('2026-11-23T12:00:00Z'), {
    resolve: async () => { throw new Error('Não resolver grupo antes da homologação'); },
    send: async () => { envios++; return { ok: true }; },
  });
  assert(r[0].status === 'notificacao_bloqueada_homologacao' && envios === 0 && c.accesses === 1);
});
Deno.test('próximo horário em 23/11: ativação não libera 22/11 nem configurações sem início', () => {
  const p: NonNullable<Parameters<typeof notificacaoFuGrupoLiberada>[0]> = { ativo: true, unidades: [bv], notificacoes_ativas: true, inicio: '2026-11-23' };
  assert(!notificacaoFuGrupoLiberada(p, '2026-11-22'));
  assert(notificacaoFuGrupoLiberada(p, '2026-11-23'));
  assert(!notificacaoFuGrupoLiberada({ ativo: true, unidades: [bv], notificacoes_ativas: true }, '2026-11-23'));
});
Deno.test('configuração anterior sem autorização de notificações conserva proteção mas não envia', async () => {
  const c = config({ ativo: true, unidades: [bv, mad] });
  const r = await avisarFuComercialGrupo(c.admin, new Set([bv]), null, false, new Date('2026-11-23T12:00:00Z'));
  assert(r[0].status === 'notificacao_bloqueada_homologacao');
});
Deno.test('consulta futura exclui prazos anteriores a 23/11 sem alterar as pendências antigas', async () => {
  let inicio: string | null = null;
  const writes: string[] = [];
  const admin = { from(table: string) {
    const q: any = {
      select: () => q, eq: () => q, in: () => q, lte: () => q, order: () => q,
      gte: (_campo: string, valor: string) => { inicio = valor; return q; },
      maybeSingle: async () => ({ data: { valor: JSON.stringify({ ativo: true, unidades: [bv], notificacoes_ativas: true, inicio: '2026-11-23' }) }, error: null }),
      range: async () => ({ data: [], error: null }),
      insert: () => { writes.push(table); throw new Error('Não reservar na simulação'); },
      update: () => { writes.push(table); throw new Error('Não alterar históricos'); },
    };
    return q;
  } };
  const r = await avisarFuComercialGrupo(admin, new Set([bv]), null, true, new Date('2026-11-23T12:00:00Z'));
  assert(inicio === '2026-11-23T00:00:00-03:00' && writes.length === 0 && r[0].status === 'sem_pendencias');
});