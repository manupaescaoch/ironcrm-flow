import { avisarFuComercialGrupo, fuComercialNoGrupo, lerUnidadesFuGrupo, FU_GRUPOS_UNIDADES } from './fuComercialGrupos.ts';
const assert = (value: boolean) => { if (!value) throw new Error('assertion failed'); };
const bv = FU_GRUPOS_UNIDADES[0], mad = FU_GRUPOS_UNIDADES[1], setubal = '00000000-0000-0000-0000-000000000000';
const now = new Date('2026-11-23T12:00:00Z');
function fake(config: unknown = { ativo: true, unidades: [bv, mad], notificacoes_ativas: true, inicio: '2026-11-23' }) {
  const claims = new Set<string>();
  const writes: string[] = [];
  const scopes: string[] = [];
  const admin = { from(table: string) {
    let unit = '', key = '';
    const q: any = { select: () => q, eq: (field: string, value: string) => { if(field === 'unidade_id') unit = value; if(field === 'chave') key = value; return q; },
      in: () => q, gte: () => q, lte: () => q, order: () => q,
      maybeSingle: async () => ({ data: key==='fu_envios_pausados_unidades' || config === null ? null : { valor: JSON.stringify(config) }, error: null }),
      range: async () => { scopes.push(unit); return { error: null, data: [
        { id: `${unit}-1`, unidade_id: unit, tipo: 'D+1', leads: { id: 'l', nome: 'ALUNO TESTE', telefone: '81999991234', cadastrado_por: 'COMERCIAL TESTE', unidade_id: unit, ativo: true, is_matriculado: false, pausado_fu: false, status_funil: 'lead' } },
        { id: 'foreign', unidade_id: unit, tipo: 'D+7', leads: { id: 'l2', unidade_id: setubal, ativo: true, is_matriculado: false } },
      ] }; },
      insert: async (row: any) => { assert(row.unidade === (row.unidade_id === bv ? 'EVO BOA VIAGEM' : 'EVO MADALENA')); writes.push(table); if(claims.has(row.idempotency_key)) return { error: { code: '23505' } }; claims.add(row.idempotency_key); return { error: null }; },
      update: () => { writes.push(table); return q; },
      then: (resolve: (v: unknown) => unknown) => Promise.resolve({ error: null }).then(resolve),
    }; return q;
  } };
  return { admin, writes, scopes };
}
Deno.test('Boa Viagem e Madalena redirecionam apenas comerciais; Setúbal e outras famílias não mudam', () => {
  const units = new Set<string>([bv, mad]);
  for (const unit of [bv, mad]) {
    assert(fuComercialNoGrupo(units, unit, 'D+1'));
    assert(fuComercialNoGrupo(units, unit, 'D+7'));
    assert(fuComercialNoGrupo(units, unit, 'D+15'));
    for(const type of ['M+7','M+30','M+3','M+32','M+21','M+15']) assert(!fuComercialNoGrupo(units, unit, type));
  }
  assert(!fuComercialNoGrupo(units, setubal, 'D+1'));
});
Deno.test('ausência ou flag desligada preserva comportamento atual; configuração não libera Setúbal', async () => {
  assert((await lerUnidadesFuGrupo(fake(null).admin)).size === 0);
  assert((await lerUnidadesFuGrupo(fake({ ativo: false, unidades: [bv,mad] }).admin)).size === 0);
  let refused = false;
  try { await lerUnidadesFuGrupo(fake({ ativo: true, unidades: [setubal] }).admin); } catch { refused = true; }
  assert(refused);
});
Deno.test('simulação só lê unidades permitidas, não reserva nem envia', async () => {
  const sim = fake(); let sends = 0;
  const result = await avisarFuComercialGrupo(sim.admin, new Set([bv,mad]), [bv], true, now, {
    resolve: async (_a, unit, types) => { assert(unit === bv && types.join() === 'comercial'); return { id:'g',group_type:'comercial',telegram_chat_id:-1,telegram_title:'COMERCIAL' }; },
    send: async () => { sends++; return {ok:true}; },
  });
  assert(result.length === 1 && result[0].pendentes === 1 && result[0].status === 'dry_run');
  assert(sim.scopes.join() === bv && sim.writes.length === 0 && sends === 0);
});
Deno.test('grupo ausente nunca retorna ao WhatsApp nem muda follow-ups', async () => {
  const sim = fake(); let sends = 0;
  const result = await avisarFuComercialGrupo(sim.admin,new Set([mad]),null,false,now, { resolve:async()=>null,send:async()=>{sends++;return {ok:true};} });
  assert(result[0].status === 'sem_grupo' && sim.writes.length === 0 && sends === 0);
});
Deno.test('concorrência e entrega incerta não duplicam aviso; status/prazos originais intactos', async () => {
  const sim = fake(); let sends = 0;
  const deps = { resolve: async () => ({ id:'g',group_type:'comercial' as const,telegram_chat_id:-1,telegram_title:'COMERCIAL' }),
    send: async () => { sends++; return {ok:false}; } };
  const result = await Promise.all([1,2].map(()=>avisarFuComercialGrupo(sim.admin,new Set([bv]),null,false,now,deps)));
  assert(sends === 1 && result.flat().some(r=>r.status==='duplicado'));
  await avisarFuComercialGrupo(sim.admin,new Set([bv]),null,false,now,deps);
  assert(sends === 1 && sim.writes.every(table=>table==='formulario_envios_log'));
});
Deno.test('fora da janela não consulta nem reserva avisos retroativos', async () => {
  const sim = fake();
  const r = await avisarFuComercialGrupo(sim.admin,new Set([bv,mad]),null,false,new Date('2026-11-22T20:25:00Z'));
  assert(r[0].status === 'aguardando_janela' && sim.scopes.length === 0 && sim.writes.length === 0);
});