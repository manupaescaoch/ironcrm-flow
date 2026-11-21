import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { consultar, acessoPermitido, UNIDADES } from './contrato.ts';
const unidadeId=Object.keys(UNIDADES)[0];
Deno.test('sem chave não acessa rede nem inventa percentuais',async()=>{let calls=0;const r=await consultar('setubal','',()=>{calls++;throw Error();});assertEquals(r,{estado:'sem_chave',publicacao:null});assertEquals(calls,0);});
for(const [http,estado] of [[401,'chave_invalida'],[403,'chave_sem_unidade'],[503,'indisponivel']] as const) Deno.test(`HTTP ${http} não vira 0%`,async()=>{assertEquals(await consultar('setubal','fixture-apenas-teste',()=>Promise.resolve(new Response('',{status:http}))),{estado,publicacao:null});});
Deno.test('sem conferência descarta indicadores e qualquer zero recebido',async()=>{assertEquals(await consultar('setubal','fixture-apenas-teste',()=>Promise.resolve(Response.json({estado:'sem_conferencia',ultima_conferencia:null,desatualizado:false,indicadores:[]}))),{estado:'sem_conferencia',publicacao:null});});
Deno.test('falha de rede é indisponível',async()=>{assertEquals((await consultar('setubal','fixture-apenas-teste',()=>{throw Error('offline');})).estado,'indisponivel');});
Deno.test('destino fixo, GET, cabeçalho exclusivo e redirects bloqueados',async()=>{await consultar('boa_viagem','fixture-apenas-teste',(input,init)=>{const u=new URL(String(input));assertEquals(u.hostname,'sjhkeclyswawpupttdub.supabase.co');assertEquals(u.searchParams.get('unidade'),'boa_viagem');assertEquals(init?.method,'GET');assertEquals(init?.redirect,'error');assertEquals(Object.keys(init?.headers??{}),['x-api-key']);return Promise.resolve(new Response('',{status:503}));});});
Deno.test('SSRF/unidade não permitida nunca acessa rede',async()=>{let calls=0;assertEquals((await consultar('https://example.org','fixture-apenas-teste',()=>{calls++;throw Error();})).estado,'sem_acesso');assertEquals(calls,0);});
Deno.test('escopo requer unidade visível, papel persistido e sessão desbloqueada',()=>{
 assertEquals(acessoPermitido(unidadeId,true,['gerente'],[],null),true);
 assertEquals(acessoPermitido(unidadeId,false,['admin'],[],null),false);
 assertEquals(acessoPermitido(unidadeId,true,[],[],null),false);
 assertEquals(acessoPermitido(unidadeId,true,['admin'],[unidadeId],null),false);
 assertEquals(acessoPermitido(unidadeId,true,['admin'],[],['/crm']),false);
 assertEquals(acessoPermitido('unidade-nao-mapeada',true,['admin'],[],null),false);
});
Deno.test('resposta financeira inválida nunca passa ao navegador',async()=>{assertEquals((await consultar('setubal','fixture-apenas-teste',()=>Promise.resolve(Response.json({estado:'ok',ultima_conferencia:'data-invalida',desatualizado:false,indicadores:[]})))).estado,'resposta_invalida');});
