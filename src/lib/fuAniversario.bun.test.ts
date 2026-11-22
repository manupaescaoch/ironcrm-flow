import { expect, test } from 'bun:test';
import { AGENDAMENTO_ANIVERSARIO, FU_ANIVERSARIO_ATIVO, UNIDADES_ANIVERSARIO, prepararAniversarios, tecladoAniversario, receberBotaoAniversario, horarioAniversario } from '../../supabase/functions/_shared/fuAniversarioPreparacao';
const par = UNIDADES_ANIVERSARIO[0];
const aluno = { student_uid: `${par.os}:1`, nome: 'MARIA SILVA', aniversario_em: '2026-11-22', telefone: '81999999999' };
const ctx = { unidadeId: par.crm, unidadeNome: 'EVO SETÚBAL', hoje: '2026-11-22', coberturaCompleta: true, gruposComerciaisValidos: 1 };
const id = '11111111-1111-4111-8111-111111111111';
const cq = { id: 'teste', data: `fac:${id}`, from: { id: 12 }, message: { chat: { id: -23 }, message_id: 34 } };
test('agendamento diário 14h30 Recife preparado e desligado', () => {
  expect(AGENDAMENTO_ANIVERSARIO).toEqual({ horario: '14:30', fuso: 'America/Recife', cronUTC: '30 17 * * *' });
  expect(FU_ANIVERSARIO_ATIVO).toBe(false); expect(horarioAniversario(new Date('2026-11-22T17:30:00Z')).previsto).toBe(true);
  expect(horarioAniversario(new Date('2026-11-22T17:29:00Z')).previsto).toBe(false);
});
test('apenas aniversário de hoje, primeiro nome e WhatsApp codificado', () => {
  const r = prepararAniversarios([aluno, { ...aluno, student_uid: `${par.os}:2`, aniversario_em: '2026-11-23' }], ctx);
  expect(r.avisos.length).toBe(1);
  expect(r.avisos[0].mensagem.startsWith('Feliz aniversário, Maria! 💙')).toBe(true);
  expect(new URL(r.avisos[0].link ?? '').searchParams.get('text')).toBe(r.avisos[0].mensagem);
});
test('telefone ausente ou inválido nunca oferece Abrir', () => {
  for (const telefone of [null, 'abc', '123']) {
    const r = prepararAniversarios([{ ...aluno, telefone }], ctx);
    expect(r.avisos[0].link).toBeNull(); expect(tecladoAniversario(id, r.avisos[0].link).inline_keyboard[0].length).toBe(1);
  }
});
test('Abrir é apenas URL, Enviado usa namespace separado e não grava ao montar', () => {
  const a = prepararAniversarios([aluno], ctx).avisos[0]; const b = tecladoAniversario(id, a.link).inline_keyboard[0];
  expect(b[0]).toEqual({ text: '💬 Abrir', url: a.link }); expect(b[1]).toEqual({ text: '✅ Enviado', callback_data: `fac:${id}` });
});
test('duplicatas e identidades de outra unidade bloqueiam lote', () => {
  expect(prepararAniversarios([aluno, aluno], ctx).status).toBe('bloqueado');
  expect(prepararAniversarios([aluno], { ...ctx, unidadeId: UNIDADES_ANIVERSARIO[1].crm }).status).toBe('bloqueado');
});
test('aluno sem nome não recebe nome inventado', () => {
  expect(prepararAniversarios([{ ...aluno, nome: null }], ctx).avisos.length).toBe(0);
});
test('grupo único e cobertura completa obrigatórios', () => {
  expect(prepararAniversarios([aluno], { ...ctx, coberturaCompleta: false }).status).toBe('bloqueado');
  for (const n of [0,2]) expect(prepararAniversarios([aluno], { ...ctx, gruposComerciaisValidos: n }).status).toBe('bloqueado');
});
for (const p of UNIDADES_ANIVERSARIO) test(`chave aluno/unidade/aniversário na unidade ${UNIDADES_ANIVERSARIO.indexOf(p)+1}`, () => {
  const r = prepararAniversarios([{ ...aluno, student_uid: `${p.os}:1` }], { ...ctx, unidadeId: p.crm });
  expect(r.avisos[0].chave).toBe(JSON.stringify(['fu_aniversario',p.crm,`${p.os}:1`,'2026-11-22']));
});
test('Enviado simulado confirma identidade e edita original, sem enviar nova mensagem', async () => {
  const calls: string[] = []; let alvo: unknown;
  await receberBotaoAniversario(cq, {
    confirmar: async a => { alvo=a;return { ok:true, confirmadoEm:'2026-11-22T17:31:00Z', responsavel:'ANA', unidade:'SETÚBAL', aluno:'MARIA SILVA' }; },
    api: async metodo => { calls.push(metodo);return {ok:true}; },
  });
  expect(alvo).toEqual({ taskId:id,telegramUserId:12,chatId:-23,messageId:34 });
  expect(calls).toEqual(['editMessageText','answerCallbackQuery']);
});
test('confirmação negada não edita mensagem nem presume envio', async () => {
  const calls: string[]=[];
  await receberBotaoAniversario(cq,{ confirmar:async()=>({ok:false}),api:async m=>{calls.push(m);return {ok:true};} });
  expect(calls).toEqual(['answerCallbackQuery']);
});
test('falha visual após confirmação não reverte nem envia novamente', async () => {
  let gravacoes=0;const calls:string[]=[];
  await receberBotaoAniversario(cq,{confirmar:async()=>{gravacoes++;return {ok:true,confirmadoEm:'2026-11-22T17:31:00Z',responsavel:'ANA',unidade:'SETÚBAL',aluno:'MARIA'};},api:async m=>{calls.push(m);if(m==='editMessageText')throw new Error('simulado');return {ok:true};}});
  expect(gravacoes).toBe(1);expect(calls).toEqual(['editMessageText','answerCallbackQuery']);
});
test('outros callbacks e Abrir não chamam confirmação', async () => {
  let gravacoes=0;
  expect(await receberBotaoAniversario({...cq,data:`fmc:${id}`},{confirmar:async()=>{gravacoes++;return {ok:false};},api:async()=>({ok:true})})).toBe(false);
  expect(gravacoes).toBe(0);
});