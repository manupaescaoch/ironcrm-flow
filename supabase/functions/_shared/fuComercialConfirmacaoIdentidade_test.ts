import { receberBotaoComercial, identidadeGrupoComercial } from './fuComercialIndividual.ts';
Deno.test('botão comercial envia identidade original à sobrecarga sem alteração de outra categoria',async()=>{
 const unit='b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6',fu='00000000-0000-0000-0000-000000000002',actor='00000000-0000-0000-0000-000000000001';
 const calls:{name:string,args:any}[]=[];
 const admin:any={auth:{admin:{getUserById:async()=>({data:{user:{id:actor}}})}},
 rpc:async(name:string,args:any)=>{if(name==='termo_situacao')return{data:{revogado:false,bloqueadas:[]}};calls.push({name,args});return{data:{row:{concluido_em:'2026-11-23T12:00:00Z',concluido_por:'EQUIPE TESTE'}}};},
 from(table:string){const q:any={select:()=>q,eq:()=>q,not:()=>q,maybeSingle:async()=>({data:table==='follow_ups'?{id:fu,lead_id:fu,unidade_id:unit,tipo:'D+7',leads:{nome:'ALUNO TESTE',unidade_id:unit,ativo:true,is_matriculado:false,pausado_fu:false}}:table==='telegram_users'?{user_id:actor}:{status:'enviado',telegram_message_id:7,destino_grupo_hash:await identidadeGrupoComercial(-1)}}),then:(resolve:any)=>Promise.resolve({data:[{id:'grupo',telegram_chat_id:-1}]}).then(resolve)};return q;}};
 const api=async()=>({ok:true});
 await receberBotaoComercial(admin,{id:'query',data:`fcc:${fu}`,from:{id:123},message:{chat:{id:-1},message_id:7}},api);
 if(calls.length!==1 || calls[0].args.p_actor!==actor || calls[0].args.p_telegram_user!==123 || calls[0].args.p_chat!==-1 || calls[0].args.p_message!==7 || calls[0].args.p_unidade!==unit || calls[0].args.p_etapa!=='D+7')throw new Error('Identidade original não preservada');
 const handled=await receberBotaoComercial(admin,{data:'fm:outro'},api);
 if(handled!==false || calls.length!==1)throw new Error('Outra categoria invocou a confirmação comercial');
});