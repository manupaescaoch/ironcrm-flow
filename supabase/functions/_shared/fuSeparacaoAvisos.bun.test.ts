import { expect, mock, test } from 'bun:test';
mock.module('./telegram.ts',()=>({telegramApi:async()=>{throw new Error('real Telegram forbidden');},sendTelegramMessage:async()=>{throw new Error('real send forbidden');}}));
const { enviarAvisosComerciais, receberBotaoComercial }=await import('./fuComercialIndividual.ts');
const unit='f3d048da-31d7-48df-b1f1-7e2a809c9a9a', id='00000000-0000-0000-0000-000000000003';
const row={id,unidade_id:unit,tipo:'D+7',leads:{nome:'ALUNO FICTÍCIO',telefone:'81999991234',cadastrado_por:'COMERCIAL FICTÍCIO'}};
test('aviso comercial não exige Telegram vinculado ou PI da equipe',async()=>{
 const reads:string[]=[],writes:any[]=[];
 const admin={from:(t:string)=>{
  reads.push(t);if(t==='app_config'){const q:any={select:()=>q,eq:()=>q,maybeSingle:async()=>({data:null,error:null})};return q;}expect(t).toBe('formulario_envios_log');
  return {insert:async(v:any)=>{writes.push(v);return {error:null};},update:()=>({eq:async()=>({error:null})})};
 },rpc:async()=>{throw new Error('PI must not be checked in sending');}};
 let sends=0;
 const r=await enviarAvisosComerciais(admin,unit,[row],{id:'group',telegram_chat_id:-456},new Date('2026-11-23T12:00:00Z'),async()=>{sends++;return {ok:true,message_id:789};});
 expect(sends).toBe(1);expect(r[0].status).toBe('enviado');expect(writes).toHaveLength(1);
});
test('Abrir não confirma; recebedor sem identidade autorizada não registra contato',async()=>{
 let rpcs=0;const methods:string[]=[];
 const q:any={select:()=>q,eq:()=>q,maybeSingle:async()=>({data:null})};
 const admin={from:()=>q,rpc:async()=>{rpcs++;return {data:null};}};
 await receberBotaoComercial(admin,{id:'fake',data:`fcc:${id}`,from:{id:123},message:{chat:{id:-456},message_id:789}},async m=>{methods.push(m);return {ok:true};});
 expect(rpcs).toBe(0);expect(methods).toEqual(['answerCallbackQuery']);
});