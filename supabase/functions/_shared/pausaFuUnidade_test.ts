import { assertEquals, assertRejects } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { CHAVE_PAUSA_FU, envioUnidadePausado, UNIDADES_PAUSA_FU } from './pausaFuUnidade.ts';
import { controlledSend, type ContactIntent } from './contactControl.ts';
import { enviarAvisosComerciais } from './fuComercialIndividual.ts';
import { sendEnrollmentWelcomeFu } from './fuMatriculadosDigest.ts';
import { sendTechnicalFu } from './fuTecnicoDigest.ts';
import { sendManagerExperienceFu } from './fuGerencialDigest.ts';
const setubal = '00000000-0000-0000-0000-000000000000';
const config = {fu:[...UNIDADES_PAUSA_FU],experimental:[...UNIDADES_PAUSA_FU]};
function fake(value: unknown = config, error: unknown = null) {
  const calls: string[] = [];
  const admin: any = {from(table: string) {
    calls.push(table);
    const q: any = {select:()=>q,eq:(_k: string,v: string)=>{if(table==='app_config') assertEquals(v,CHAVE_PAUSA_FU);return q;},
      maybeSingle:async()=>({data:value===null?null:{valor:JSON.stringify(value)},error}),
      not:()=>q,is:()=>q,neq:()=>q,lte:()=>q,order:()=>q,in:()=>q,
      range:async()=>({data:UNIDADES_PAUSA_FU.map(unidade_id=>({id:unidade_id,unidade_id})),error:null})};
    return q;
  },rpc:async()=>{calls.push('rpc');throw new Error('Unexpected claim');}};
  return {admin,calls};
}
for (const [label,unit] of [['Boa Viagem',UNIDADES_PAUSA_FU[0]],['Madalena',UNIDADES_PAUSA_FU[1]]] as const) {
  Deno.test(`${label}: FU pausado`,async()=>assertEquals(await envioUnidadePausado(fake().admin,unit,'fu'),true));
  Deno.test(`${label}: confirmações experimentais pausadas`,async()=>assertEquals(await envioUnidadePausado(fake().admin,unit,'experimental'),true));
  Deno.test(`${label}: envio direto não reserva nem chama provedor`,async()=>{
    const f=fake();let sends=0;
    const intent:ContactIntent={lead_id:'fictional',unidade_id:unit,chave:'fictional',fluxo:'comercial_d',objetivo:'conversao',setor:'comercial',canal:'whatsapp',prioridade:4,nao_urgente:true};
    const r=await controlledSend(f.admin,intent,async()=>{sends++;return{ok:true,skipped:false,status:200,body:{}};});
    assertEquals(r.body.motivo,'pausado_unidade');assertEquals(sends,0);assertEquals(f.calls,['app_config']);
  });
  Deno.test(`${label}: aviso comercial não reserva nem envia`,async()=>{
    const f=fake();let sends=0;
    const r=await enviarAvisosComerciais(f.admin,unit,[{id:'fictional'}],{},new Date('2026-11-27T13:00:00Z'),async()=>{sends++;return{ok:true};});
    assertEquals(r,[{status:'pausado_unidade'}]);assertEquals(sends,0);assertEquals(f.calls,['app_config']);
  });
}
Deno.test('Setúbal mantém envios sem depender da nova configuração',async()=>{
  for(const family of ['fu','experimental'] as const){const f=fake(null,'unavailable');assertEquals(await envioUnidadePausado(f.admin,setubal,family),false);assertEquals(f.calls,[]);}
});
Deno.test('pausa não afeta outra família quando lista vazia',async()=>{
  assertEquals(await envioUnidadePausado(fake({fu:[...UNIDADES_PAUSA_FU],experimental:[]}).admin,UNIDADES_PAUSA_FU[0],'experimental'),false);
});
Deno.test('falha de leitura ou configuração inválida nunca libera unidade protegida',async()=>{
  await assertRejects(()=>envioUnidadePausado(fake(null,'unavailable').admin,UNIDADES_PAUSA_FU[0],'fu'));
  await assertRejects(()=>envioUnidadePausado(fake({fu:null}).admin,UNIDADES_PAUSA_FU[0],'fu'));
});
for(const [name,run] of [['Matriculados',sendEnrollmentWelcomeFu],['Coordenador',sendTechnicalFu],['Gerente',sendManagerExperienceFu]] as const){
  Deno.test(`${name}: tarefas de BV/Madalena preservadas sem claims ou envios`,async()=>{
    const f=fake();const now=new Date('2026-11-27T13:00:00Z');
    const r=name==='Matriculados'?await sendEnrollmentWelcomeFu(f.admin,false,undefined,now):await (run as typeof sendTechnicalFu)(f.admin,false,now);
    assertEquals(r.results.map(x=>x.status),['pausado_unidade','pausado_unidade']);
    assertEquals(f.calls,['tasks','app_config','app_config']);
  });
}