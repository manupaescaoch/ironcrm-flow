import { envioUnidadePausado } from './pausaFuUnidade.ts';
import { telefoneFuTecnico } from './fuTecnicoRules.ts';
import { sendTelegramMessage, telegramApi } from './telegram.ts';
import { recoverFuTelegramVisual } from './fuTelegramVisualRecovery.ts';
import { janelaEnvioFu } from './fuJanelaEnvio.ts';
const html = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const chaveAvisoComercial = (unidade: string, fu: string) => `fu-comercial-individual|${unidade}|${fu}`;
export async function identidadeGrupoComercial(chat: number | string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(chat)));
  return Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2, '0')).join('');
}
export async function grupoComercialUnico(admin: any, unit: string) {
  const { data, error } = await admin.from('telegram_groups').select('id,group_type,telegram_chat_id,telegram_title')
    .eq('unidade_id', unit).eq('group_type', 'comercial').eq('status', 'conectado').not('telegram_chat_id', 'is', null);
  if (error) throw new Error('leitura_grupo_indisponivel');
  if (!Array.isArray(data) || data.length !== 1 || !Number.isSafeInteger(Number(data[0].telegram_chat_id))) return null;
  return { ...data[0], telegram_chat_id: Number(data[0].telegram_chat_id) };
}
export function avisoComercial(row: any, unidade: string) {
  const numero = telefoneFuTecnico(row.leads?.telefone);
  const nome = row.leads?.nome?.trim();
  const responsavel = row.leads?.cadastrado_por?.trim();
  if (!numero || !nome || !responsavel) return null;
  const primeiro = nome.split(/\s+/)[0];
  const mensagens: Record<string, string> = {
    'D+1': `Oi, ${primeiro}! Como você está se sentindo depois da experimental?\n\nFicou alguma dúvida sobre os planos ou sobre como funciona o acompanhamento na EVO? Posso ajudar você a escolher a melhor opção para sua rotina.`,
    'D+7': `Oi, ${primeiro}! Tudo bem?\n\nQueria saber se você ainda tem interesse em começar a treinar na EVO.\n\nSe quiser, posso verificar os horários disponíveis e ajudar com sua matrícula.`,
    'D+15': `Oi, ${primeiro}! Tudo bem?\n\nVou encerrar nosso acompanhamento por enquanto, mas deixo o convite aberto para quando quiser começar a treinar na EVO.\n\nSe ficar alguma dúvida, pode me chamar por aqui.`,
  };
  const mensagem = mensagens[row.tipo];
  if (!mensagem) return null;
  return { text: `<b>FU | COMERCIAL | ${html(row.tipo)}</b>\n\n📍 <b>Unidade:</b> ${html(unidade)}\n👤 <b>Aluno:</b> ${html(nome)}\n👤 <b>Responsável:</b> ${html(responsavel)}\n📞 <b>Contato:</b> ${html(numero)}\n\n<b>Mensagem proposta:</b>\n\n${html(mensagem)}`,
    reply_markup: { inline_keyboard: [[{ text: '💬 Abrir', url: `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}` }, { text: '✅ Enviado', callback_data: `fcc:${row.id}` }]] } };
}
export async function enviarAvisosComerciais(admin: any, unit: string, rows: readonly any[], group: any, now?: Date, send = sendTelegramMessage) {
  const results: {status: string; fu?: string}[] = [];
  const unidade = unit === 'f3d048da-31d7-48df-b1f1-7e2a809c9a9a' ? 'EVO BOA VIAGEM' : 'EVO MADALENA';
  for (const row of rows) {
    if (await envioUnidadePausado(admin, unit, 'fu')) { results.push({status:'pausado_unidade'}); break; }
    if (!janelaEnvioFu(now ?? new Date()).permitido) { results.push({status:'aguardando_janela'}); break; }
    const payload = avisoComercial(row, unidade);
    if (!payload || payload.text.length > 3800) { results.push({ status: 'dados_incompletos', fu: row.id }); continue; }
    const key = chaveAvisoComercial(unit, row.id);
    const { error } = await admin.from('formulario_envios_log').insert({ idempotency_key: key, resposta_id: row.id,
      tipo_formulario: 'fu_comercial_individual', unidade_id: unit, unidade, origem: 'crm_auth', status: 'enviando',
      destino_grupo_hash: await identidadeGrupoComercial(group.telegram_chat_id) });
    if (error?.code === '23505') { results.push({ status: 'duplicado', fu: row.id }); continue; }
    if (error) throw new Error('reserva_fu_indisponivel');
    let sent: Awaited<ReturnType<typeof send>> = { ok: false };
    try { sent = await send({ chat_id: group.telegram_chat_id, ...payload, recipient_type: 'grupo', recipient_id: group.id, message_type: 'fu_comercial_individual' }, admin); } catch { /* Delivery uncertainty retains the claim. */ }
    const ok = sent.ok && Number.isSafeInteger(sent.message_id);
    const { error: saveError } = await admin.from('formulario_envios_log').update({ status: ok ? 'enviado' : 'erro',
      telegram_message_id: ok ? sent.message_id : null, sent_at: ok ? (now ?? new Date()).toISOString() : null,
      error_message: ok ? null : 'entrega_incerta_sem_reenvio' }).eq('idempotency_key', key);
    if (saveError) throw new Error('persistencia_aviso_indisponivel');
    results.push({ fu: row.id, status: ok ? 'enviado' : 'entrega_nao_confirmada' });
  }
  return results;
}
export async function receberBotaoComercial(admin: any, cq: any, api = telegramApi) {
  if (typeof cq?.data !== 'string' || !cq.data.startsWith('fcc:')) return false;
  const answer = (text: string) => recoverFuTelegramVisual(() => api('answerCallbackQuery', { callback_query_id: cq.id, text }));
  const fu = cq.data.slice(4), chat = cq.message?.chat?.id, message = cq.message?.message_id;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(fu) || !Number.isSafeInteger(chat) || !Number.isSafeInteger(message) || !Number.isSafeInteger(cq.from?.id)) { await answer('Confirmação inválida.'); return true; }
  try {
    const { data: row, error: rowError } = await admin.from('follow_ups').select('id,lead_id,unidade_id,tipo,status,leads(nome,unidade_id,ativo,is_matriculado,pausado_fu,status_funil)').eq('id', fu).maybeSingle();
    if (rowError || !row || !['f3d048da-31d7-48df-b1f1-7e2a809c9a9a','b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6'].includes(row.unidade_id) || !row.leads?.ativo || row.leads.unidade_id !== row.unidade_id || row.leads.is_matriculado || row.leads.pausado_fu || ['perdido','convertido'].includes(row.leads.status_funil)) throw new Error('Aviso não confirmável.');
    const { data: log, error: logError } = await admin.from('formulario_envios_log').select('telegram_message_id,destino_grupo_hash,status').eq('idempotency_key', chaveAvisoComercial(row.unidade_id, fu)).maybeSingle();
    const group = await grupoComercialUnico(admin, row.unidade_id);
    if (logError || !group || Number(group.telegram_chat_id) !== chat || log?.status !== 'enviado' || Number(log.telegram_message_id) !== message || log.destino_grupo_hash !== await identidadeGrupoComercial(chat)) throw new Error('Utilize o aviso original do COMERCIAL da unidade.');
    const { data: linked, error: userError } = await admin.from('telegram_users').select('user_id').eq('telegram_user_id', cq.from.id).eq('status', 'conectado').maybeSingle();
    if (userError || !linked?.user_id) throw new Error('Vincule seu Telegram ao CRM.');
    const { data: account, error: accountError } = await admin.auth.admin.getUserById(linked.user_id);
    if (accountError || !account?.user || (account.user.banned_until && new Date(account.user.banned_until) > new Date())) throw new Error('Usuário indisponível.');
    const { data: protection, error: protectionError } = await admin.rpc('termo_situacao', { _uid: linked.user_id });
    if (protectionError || !protection || protection.revogado || !Array.isArray(protection.bloqueadas) || protection.bloqueadas.includes(row.unidade_id)) throw new Error('Acesso à unidade não autorizado.');
    // Telegram-only overload revalidates employee identity and original message atomically.
    // The five-argument CRM operation and Setúbal remain unchanged.
    const { data: result, error } = await admin.rpc('fu_comercial_confirmar_transacional', { p_fu: fu, p_actor: linked.user_id, p_lead: row.lead_id, p_unidade: row.unidade_id, p_etapa: row.tipo,
      p_telegram_user: cq.from.id, p_chat: chat, p_message: message });
    if (error || !result?.row?.concluido_em) throw new Error('Não foi possível confirmar para seu perfil e unidade.');
    const confirmed = result.row;
    const text = `<b>✅ ENVIO CONFIRMADO | COMERCIAL | ${html(row.tipo)}</b>\n\n📍 <b>Unidade:</b> ${html(row.unidade_id === 'f3d048da-31d7-48df-b1f1-7e2a809c9a9a' ? 'EVO BOA VIAGEM' : 'EVO MADALENA')}\n👤 <b>Aluno:</b> ${html(row.leads.nome)}\n👤 <b>Responsável:</b> ${html(confirmed.concluido_por)}\n🕒 <b>Confirmado:</b> ${html(new Date(confirmed.concluido_em).toLocaleString('pt-BR', { timeZone: 'America/Recife' }))}\n\nConfirmação manual; não comprova entrega ou leitura pelo aluno.`;
    const edited = await recoverFuTelegramVisual(() => api('editMessageText', { chat_id: chat, message_id: message, parse_mode: 'HTML', text, reply_markup: { inline_keyboard: [] } }));
    await answer(edited.ok ? 'Envio confirmado no CRM.' : 'Registrado. Clique novamente para atualizar o aviso.');
  } catch (e) { await answer(e instanceof Error ? e.message : 'Não consegui registrar agora.'); }
  return true;
}
