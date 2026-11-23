import { telegramApi } from './telegram.ts';
import { recoverFuTelegramVisual } from './fuTelegramVisualRecovery.ts';
const html = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** "Enviado" for birthday notices; confirmation never sends anything to the student. */
export async function receberBotaoRetencao(admin: any, cq: any, api = telegramApi): Promise<boolean> {
  if (typeof cq?.data !== 'string' || !cq.data.startsWith('rac:')) return false;
  const answer = (text: string, show_alert = false) => recoverFuTelegramVisual(() => api('answerCallbackQuery', { callback_query_id: cq.id, text, show_alert }));
  const id = cq.data.slice(4), chat = cq.message?.chat?.id, message = cq.message?.message_id;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) || !Number.isSafeInteger(chat) || !Number.isSafeInteger(message) || !Number.isSafeInteger(cq.from?.id)) { await answer('Confirmação inválida.', true); return true; }
  const { data, error } = await admin.rpc('retencao_aniversario_confirmar', { p_id: id, p_telegram_user: cq.from.id, p_chat: chat, p_message: message });
  if (error || !data?.ok) { await answer(data?.erro ?? 'Não consegui registrar agora. Tente novamente.', true); return true; }
  const quando = new Date(data.confirmado_em).toLocaleString('pt-BR', { timeZone: 'America/Recife' });
  const edited = await recoverFuTelegramVisual(() => api('editMessageText', { chat_id: chat, message_id: message, parse_mode: 'HTML', reply_markup: { inline_keyboard: [] },
    text: `<b>✅ Envio confirmado | ANIVERSÁRIO</b>\n\n📍 <b>Unidade:</b> ${html(data.unidade ?? '')}\n👤 <b>Aluno:</b> ${html(data.aluno ?? '')}\n🕒 <b>Confirmado:</b> ${html(quando)}\n👤 <b>Responsável:</b> ${html(data.responsavel ?? '')}\n\nConfirmação manual de envio; entrega pelo aluno não comprovada.` }));
  if (!edited.ok && !edited.description?.includes('message is not modified')) await answer('Registrado. Clique novamente para atualizar o aviso.', true);
  else await answer(data.duplicado ? 'Envio já confirmado.' : 'Envio confirmado.');
  return true;
}
