import { expect, mock, test } from 'bun:test';
mock.module('./telegram.ts', () => ({ telegramApi: async () => { throw new Error('Real Telegram forbidden in tests'); } }));
const { receberBotaoRetencao } = await import('./retencaoBotoes.ts');
const cq = { id: 'fake-query', data: 'rac:00000000-0000-0000-0000-000000000003', from: { id: 123 }, message: { chat: { id: -456 }, message_id: 789 } };
test('callback encaminha somente a identidade Telegram e mensagem original ao servidor', async () => {
 const calls: string[] = [];
 const admin = { rpc: async (name: string,args: unknown) => {
  expect(name).toBe('retencao_aniversario_confirmar');
  expect(args).toEqual({p_id:'00000000-0000-0000-0000-000000000003',p_telegram_user:123,p_chat:-456,p_message:789});
  return { data: {ok:true,duplicado:false,confirmado_em:'2026-11-23T17:30:00Z',responsavel:'FICTÍCIO',unidade:'TESTE',aluno:'TESTE'},error:null };
 } };
 await receberBotaoRetencao(admin,cq,async (method,body) => {
  calls.push(method);
  if (method==='editMessageText') {
   expect(body.chat_id).toBe(-456); expect(body.message_id).toBe(789);
   expect(body.reply_markup).toEqual({inline_keyboard:[]});
  }
  return {ok:true};
 });
 expect(calls).toEqual(['editMessageText','answerCallbackQuery']);
});
test('recusa não edita mensagem nem envia contato', async () => {
 const calls: string[]=[];
 await receberBotaoRetencao({rpc:async()=>({data:{ok:false,erro:'Bloqueado'}})},cq,async m=>{calls.push(m);return {ok:true};});
 expect(calls).toEqual(['answerCallbackQuery']);
});
test('identidade malformada não chama RPC', async () => {
 let count=0;
 await receberBotaoRetencao({rpc:async()=>{count++;return {};}},{...cq,from:{id:null}},async()=>({ok:true}));
 expect(count).toBe(0);
});
test('outros FU não são alterados', async () => expect(await receberBotaoRetencao({}, {...cq,data:'ftc:other'})).toBe(false));
test('confirmação duplicada recupera só a mensagem original', async () => {
 const calls: string[]=[];
 await receberBotaoRetencao({rpc:async()=>({data:{ok:true,duplicado:true,confirmado_em:'2026-11-23T17:30:00Z'}})},cq,async m=>{calls.push(m);return {ok:true};});
 expect(calls).toEqual(['editMessageText','answerCallbackQuery']);
});