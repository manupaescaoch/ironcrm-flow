import { avisoComercial, enviarAvisosComerciais, receberBotaoComercial, identidadeGrupoComercial, grupoComercialUnico } from './fuComercialIndividual.ts';
const assert = (v: unknown) => { if (!v) throw new Error('Regra comercial violada'); };
const unit='f3d048da-31d7-48df-b1f1-7e2a809c9a9a', id='00000000-0000-0000-0000-000000000001';
const row={id,lead_id:id,unidade_id:unit,tipo:'D+7',status:'pendente',leads:{nome:'ALUNO TESTE',telefone:'81999991234',cadastrado_por:'COMERCIAL TESTE',unidade_id:unit,ativo:true,is_matriculado:false,pausado_fu:false}};
const cq={id:'query',data:`fcc:${id}`,from:{id:123},message:{chat:{id:-1},message_id:7}};
function fake(options: {wrongMessage?:boolean;denied?:boolean;ambiguous?:boolean;suspended?:boolean}={}) {
 const claims=new Set<string>(), writes:any[]=[], rpcs:any[]=[], apiCalls:any[]=[];
 const admin:any={auth:{admin:{getUserById:async()=>({data:{user:{id}},error:null})}},rpc:async(name:string,args:any)=>{if(name==='termo_situacao')return{data:{revogado:options.suspended??false,bloqueadas:[]}};rpcs.push({name,args});return options.denied?{error:{message:'denied'}}:{data:{row:{concluido_em:'2026-11-23T12:00:00Z',concluido_por:'COMERCIAL TESTE'}}};},from(table:string){
  const q:any={select:()=>q,eq:()=>q,not:()=>q,
   insert:async(v:any)=>{assert(table==='formulario_envios_log');writes.push(v);if(claims.has(v.idempotency_key))return{error:{code:'23505'}};claims.add(v.idempotency_key);return{error:null};},
   update:(v:any)=>{writes.push(v);return q;},
   maybeSingle:async()=>({data: table==='app_config'?null:table==='follow_ups'?row:table==='telegram_users'?{user_id:id}:{status:'enviado',telegram_message_id:options.wrongMessage?8:7,destino_grupo_hash:await identidadeGrupoComercial(-1)}}),
   then:(resolve:any)=>Promise.resolve({data:table==='telegram_groups'?Array(options.ambiguous?2:1).fill({id:'g',group_type:'comercial',telegram_chat_id:-1}):null,error:null}).then(resolve)};return q;}};
 return {admin,claims,writes,rpcs,apiCalls,api:async(method:string,body:any)=>{apiCalls.push({method,body});return{ok:method!=='editMessageText'};}};
}
Deno.test('D+1 D+7 D+15 manual links and callbacks retain their own FU identity',()=>{
 for(const tipo of ['D+1','D+7','D+15']){
  const p=avisoComercial({...row,tipo},'BOA VIAGEM');assert(p);
  const buttons=p?.reply_markup.inline_keyboard[0]??[];
  assert('url' in buttons[0] && !('callback_data' in buttons[0]));
  assert('callback_data' in buttons[1] && buttons[1].callback_data===`fcc:${id}`);
 }
 assert(avisoComercial({...row,tipo:'M+3'},'BV')===null);
});
Deno.test('incomplete contact or responsible never reserves or sends',async()=>{
 const f=fake();let sends=0;
 const r=await enviarAvisosComerciais(f.admin,unit,[{...row,leads:{...row.leads,telefone:null}}],{id:'g',telegram_chat_id:-1},new Date('2026-11-23T12:00:00Z'),async()=>{sends++;return{ok:true,message_id:7};});
 assert(r[0].status==='dados_incompletos' && sends===0 && f.writes.length===0);
 assert(avisoComercial({...row,leads:{...row.leads,cadastrado_por:''}},'BV')===null);
});
Deno.test('reservation is per FU not day and uncertain transport is never repeated',async()=>{
 const f=fake();let sends=0;const send=async()=>{sends++;return{ok:false};};
 const args=[f.admin,unit,[row],{id:'g',telegram_chat_id:-1},new Date('2026-11-23T12:00:00Z'),send] as const;
 await Promise.all([enviarAvisosComerciais(...args),enviarAvisosComerciais(...args)]);
 await enviarAvisosComerciais(f.admin,unit,[row],{id:'g',telegram_chat_id:-1},new Date('2026-11-24T12:00:00Z'),send);
 assert(sends===1 && f.claims.size===1);
});
Deno.test('weekend never reserves or sends',async()=>{
 const f=fake();const r=await enviarAvisosComerciais(f.admin,unit,[row],{id:'g',telegram_chat_id:-1},new Date('2026-11-22T12:00:00Z'),async()=>{throw new Error('unexpected');});
 assert(r[0].status==='aguardando_janela' && f.writes.length===0);
});
Deno.test('original group/message must match before transactional confirmation',async()=>{
 for(const option of [{wrongMessage:true},{ambiguous:true}]){
  const f=fake(option);await receberBotaoComercial(f.admin,cq,f.api);assert(f.rpcs.length===0);
 }
 const f=fake();await receberBotaoComercial(f.admin,cq,f.api);
 assert(f.rpcs.length===1 && f.rpcs[0].name==='fu_comercial_confirmar_transacional' && f.rpcs[0].args.p_unidade===unit);
 assert(f.apiCalls.some(c=>c.method==='editMessageText'));
 // Visual failure never calls the confirmation twice or rolls it back.
 assert(f.writes.length===0 && f.rpcs.length===1);
});
Deno.test('server permission denial never edits or confirms a message',async()=>{
 const f=fake({denied:true});await receberBotaoComercial(f.admin,cq,f.api);
 assert(f.rpcs.length===1 && !f.apiCalls.some(c=>c.method==='editMessageText'));
});
Deno.test('ambiguous group never selects first row',async()=>assert(await grupoComercialUnico(fake({ambiguous:true}).admin,unit)===null));
Deno.test('suspended account never invokes commercial confirmation',async()=>{
 const f=fake({suspended:true});await receberBotaoComercial(f.admin,cq,f.api);assert(f.rpcs.length===0);
});
