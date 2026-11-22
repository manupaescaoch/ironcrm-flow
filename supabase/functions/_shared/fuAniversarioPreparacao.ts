import { telefoneFuTecnico, recifeTecnicoDia } from './fuTecnicoRules.ts';
import { tecladoFuMatriculados } from './fuMatriculadosRules.ts';
import { recoverFuTelegramVisual } from './fuTelegramVisualRecovery.ts';

/** Candidate only. Not imported by any active scheduler or webhook. */
export const FU_ANIVERSARIO_ATIVO = false;
export const AGENDAMENTO_ANIVERSARIO = { horario: '14:30', fuso: 'America/Recife', cronUTC: '30 17 * * *' } as const;
export const UNIDADES_ANIVERSARIO = [
  { crm: '00000000-0000-0000-0000-000000000000', os: 'fab23884-583b-483a-a40c-fa5161d6f710' },
  { crm: 'f3d048da-31d7-48df-b1f1-7e2a809c9a9a', os: '26a78d7b-74c5-4685-a472-573ff4d1b235' },
  { crm: 'b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6', os: 'c2011c2f-5f1a-4231-b649-02eaa8d55805' },
] as const;
const html = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type AniversarianteDia = { student_uid: string; nome: string | null; aniversario_em: string | null; telefone: string | null };
export type ContextoAniversario = { unidadeId: string; unidadeNome: string; hoje: string; coberturaCompleta: boolean; gruposComerciaisValidos: number };

/** Uses only the official birthday occurrence, never guesses from age or a display date. */
export function prepararAniversarios(itens: readonly AniversarianteDia[], ctx: ContextoAniversario) {
  const par = UNIDADES_ANIVERSARIO.find(p => p.crm === ctx.unidadeId);
  if (!par || !ctx.coberturaCompleta || ctx.gruposComerciaisValidos !== 1) return { status: 'bloqueado' as const, avisos: [] };
  if (new Set(itens.map(i => i.student_uid)).size !== itens.length || itens.some(i => !i.student_uid.startsWith(`${par.os}:`) || !i.student_uid.slice(par.os.length + 1))) return { status: 'bloqueado' as const, avisos: [] };
  const avisos = itens.filter(i => i.aniversario_em === ctx.hoje && i.nome?.trim()).map(i => {
    const nome = i.nome?.trim() ?? '';
    const primeiro = nome.split(/\s+/)[0].toLocaleLowerCase('pt-BR').replace(/^\p{L}/u, c => c.toLocaleUpperCase('pt-BR'));
    const mensagem = `Feliz aniversário, ${primeiro}! 💙\n\nQue seu novo ciclo seja cheio de saúde, conquistas e bons momentos!\n\nÉ muito bom ter você fazendo parte da EVO. Aproveite seu dia!`;
    const numero = telefoneFuTecnico(i.telefone);
    return {
      chave: JSON.stringify(['fu_aniversario', ctx.unidadeId, i.student_uid, ctx.hoje]), alunoId: i.student_uid, unidadeId: ctx.unidadeId, aniversario: ctx.hoje,
      mensagem, link: numero ? `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}` : null,
      text: `<b>FU | ANIVERSÁRIO | HOJE</b>\n\n📍 <b>Unidade:</b> ${html(ctx.unidadeNome.replace(/^EVO\s+/i, ''))}\n\n👤 <b>Aluno:</b> ${html(nome)}\n\n👤 <b>Responsável:</b> Comercial\n\n📞 <b>Contato:</b> ${html(numero ?? i.telefone ?? 'Não informado')}\n\n<b>Mensagem proposta:</b>\n\n${html(mensagem)}`,
    };
  });
  return { status: 'preparado' as const, avisos };
}
export function tecladoAniversario(taskId: string, link: string | null) {
  if (!uuid.test(taskId)) throw new Error('identidade_tarefa_invalida');
  // Reuse Nina's exact button structure, with an isolated namespace (never call enrollment RPC).
  const teclado = tecladoFuMatriculados(taskId, link);
  return { inline_keyboard: teclado.inline_keyboard.map(linha => linha.map(b => 'callback_data' in b ? { ...b, callback_data: `fac:${taskId}` } : b)) };
}
export type ConfirmacaoAniversario = { ok: boolean; duplicado?: boolean; confirmadoEm?: string; responsavel?: string; unidade?: string; aluno?: string };
export type CallbackAniversario = { id: string; data: string; from: { id: number }; message: { chat: { id: number }; message_id: number } };
export type DependenciasAniversario = {
  /** Future service-only atomic adapter validates real user/role/unit/original message and stamps server time. */
  confirmar: (alvo: { taskId: string; telegramUserId: number; chatId: number; messageId: number }) => Promise<ConfirmacaoAniversario>;
  api: (metodo: string, corpo: Record<string, unknown>) => Promise<{ ok: boolean; description?: string }>;
};
/** Isolated injectable candidate, not registered in telegram-webhook. No real writer exists here. */
export async function receberBotaoAniversario(cq: CallbackAniversario, deps: DependenciasAniversario) {
  if (!cq.data?.startsWith('fac:')) return false;
  const taskId = cq.data.slice(4);
  const answer = (text: string) => recoverFuTelegramVisual(() => deps.api('answerCallbackQuery', { callback_query_id: cq.id, text }));
  if (!uuid.test(taskId) || !Number.isSafeInteger(cq.from?.id) || !Number.isSafeInteger(cq.message?.chat?.id) || !Number.isSafeInteger(cq.message?.message_id)) { await answer('Confirmação inválida.'); return true; }
  let r: ConfirmacaoAniversario;
  try { r = await deps.confirmar({ taskId, telegramUserId: cq.from.id, chatId: cq.message.chat.id, messageId: cq.message.message_id }); }
  catch { await answer('Não consegui registrar agora. Tente novamente.'); return true; }
  if (!r.ok || !r.confirmadoEm || !r.responsavel || !r.unidade || !r.aluno) { await answer('Não foi possível confirmar o envio.'); return true; }
  const edit = await recoverFuTelegramVisual(() => deps.api('editMessageText', {
    chat_id: cq.message.chat.id, message_id: cq.message.message_id, parse_mode: 'HTML',
    text: `<b>✅ Envio confirmado | ANIVERSÁRIO</b>\n\n📍 <b>Unidade:</b> ${html(r.unidade ?? '')}\n👤 <b>Aluno:</b> ${html(r.aluno ?? '')}\n🕒 <b>Confirmado:</b> ${html(new Date(r.confirmadoEm ?? '').toLocaleString('pt-BR', { timeZone: 'America/Recife' }))}\n👤 <b>Responsável:</b> ${html(r.responsavel ?? '')}\n\nConfirmação manual de envio; entrega e leitura pelo aluno não comprovadas.`,
    reply_markup: { inline_keyboard: [] },
  }));
  await answer(!edit.ok ? 'Registrado. Clique novamente para atualizar o aviso.' : r.duplicado ? 'Envio já confirmado.' : 'Envio confirmado.');
  return true;
}
export function horarioAniversario(agora: Date) {
  const hora = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Recife', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(agora);
  return { dia: recifeTecnicoDia(agora), horario: hora, previsto: hora === AGENDAMENTO_ANIVERSARIO.horario, ativo: FU_ANIVERSARIO_ATIVO };
}