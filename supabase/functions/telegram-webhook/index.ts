// Webhook do Telegram: vincula colaboradores via /start <token> e detecta grupos.
// Valida o header X-Telegram-Bot-Api-Secret-Token. Público (verify_jwt = false).

import { adminClient, safeEqual, sendTelegramMessage, webhookSecretToken } from '../_shared/telegram.ts';
import { receberCallbackContasPagar, receberMensagemContasPagar } from '../_shared/contasPagarTelegram.ts';
import { receberBotaoCobranca } from '../_shared/contasPagarBotoes.ts';
import { receberPerguntaFinanceira } from '../_shared/contasPagarAssistente.ts';
import { receberBotaoConferencia, receberRespostaEdicao } from '../_shared/contasPagarConferenciaTelegram.ts';
import { receberBotaoPresenca } from '../_shared/experimentalPresencaBotoes.ts';
import { receberBotaoFuTecnico } from '../_shared/fuTecnicoBotoes.ts';
import { receberBotaoFuGerencial } from '../_shared/fuGerencialBotoes.ts';
import { receberBotaoFuMatriculados } from '../_shared/fuMatriculadosBotoes.ts';
import { receberBotaoComercial } from '../_shared/fuComercialIndividual.ts';
import { receberBotaoRetencao } from '../_shared/retencaoBotoes.ts';
import { receberBotaoNps, receberBotaoNpsResposta } from '../_shared/npsBotoes.ts';
import { unidadeOperacional } from '../_shared/unidadeOperacional.ts';

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  try {
    const expected = await webhookSecretToken();
    const received = req.headers.get('X-Telegram-Bot-Api-Secret-Token');
    if (!safeEqual(received, expected)) {
      console.warn('telegram-webhook: secret inválido');
      return new Response('Unauthorized', { status: 401 });
    }

    const update = await req.json().catch(() => null);
    if (!update) return new Response(JSON.stringify({ ok: true, ignored: true }), { status: 200 });

    const admin = adminClient();
    const chatInicial = update.callback_query?.message?.chat ?? update.message?.chat ?? update.edited_message?.chat ?? update.my_chat_member?.chat ?? null;
    if (chatInicial?.type === 'group' || chatInicial?.type === 'supergroup') {
      const { data: gruposVinculados, error: grupoErro } = await admin
        .from('telegram_groups').select('unidade_id').eq('telegram_chat_id', chatInicial.id).limit(1);
      if (grupoErro) return new Response(JSON.stringify({ ok: true, ignored: true, motivo: 'verificacao_unidade_indisponivel' }), { status: 200 });
      const unidadeId = gruposVinculados?.[0]?.unidade_id;
      if (unidadeId && !(await unidadeOperacional(admin, unidadeId))) {
        return new Response(JSON.stringify({ ok: true, ignored: true, motivo: 'unidade_inativa' }), { status: 200 });
      }
    }

    // --- Contas a Pagar: botões de unidade e documentos enviados ao grupo ---
    if (update.callback_query) {
      const cq = update.callback_query;
      if (await receberBotaoComercial(admin, cq)) {
        return new Response(JSON.stringify({ ok: true, fu_comercial: true }), { status: 200 });
      }
      if (await receberBotaoFuMatriculados(admin, cq)) {
        return new Response(JSON.stringify({ ok: true, fu_matriculados: true }), { status: 200 });
      }
      if (await receberBotaoFuGerencial(admin, cq)) {
        return new Response(JSON.stringify({ ok: true, fu_gerencial: true }), { status: 200 });
      }
      if (await receberBotaoFuTecnico(admin, cq)) {
        return new Response(JSON.stringify({ ok: true, fu_tecnico: true }), { status: 200 });
      }
      if (await receberBotaoRetencao(admin, cq)) {
        return new Response(JSON.stringify({ ok: true, retencao: true }), { status: 200 });
      }
      if (await receberBotaoNps(admin, cq)) {
        return new Response(JSON.stringify({ ok: true, nps_convite: true }), { status: 200 });
      }
      if (await receberBotaoNpsResposta(admin, cq)) {
        return new Response(JSON.stringify({ ok: true, nps_resposta: true }), { status: 200 });
      }
      if (await receberBotaoPresenca(admin, cq)) {
        return new Response(JSON.stringify({ ok: true, presenca_experimental: true }), { status: 200 });
      }
      if (!(await receberBotaoConferencia(admin, cq)) && !(await receberBotaoCobranca(admin, cq))) await receberCallbackContasPagar(admin, cq);
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (update.message && (update.message.document || update.message.photo)) {
      try {
        if (await receberMensagemContasPagar(admin, update)) {
          return new Response(JSON.stringify({ ok: true, contas_pagar: true }), { status: 200 });
        }
      } catch (e) {
        console.error('contas-pagar telegram', e);
      }
    }

    // --- Contas a Pagar: resposta a um campo em edição, depois assistente financeiro ---
    if (update.message?.text && (update.message.chat?.type === 'group' || update.message.chat?.type === 'supergroup')) {
      try {
        if (await receberRespostaEdicao(admin, update)) {
          return new Response(JSON.stringify({ ok: true, edicao: true }), { status: 200 });
        }
      } catch (e) {
        console.error('edição contas a pagar', e);
      }
      try {
        if (await receberPerguntaFinanceira(admin, update)) {
          return new Response(JSON.stringify({ ok: true, assistente: true }), { status: 200 });
        }
      } catch (e) {
        console.error('assistente financeiro', e);
      }
    }

    const msg = update.message ?? update.edited_message ?? null;
    const chat = msg?.chat ?? update.my_chat_member?.chat ?? null;

    if (!chat) return new Response(JSON.stringify({ ok: true, ignored: true }), { status: 200 });

    // --- Grupos: registra/atualiza chats detectados ---
    if (chat.type === 'group' || chat.type === 'supergroup') {
      await admin.from('telegram_detected_chats').upsert({
        telegram_chat_id: chat.id,
        title: chat.title ?? null,
        chat_type: chat.type,
        last_seen_at: new Date().toISOString(),
      }, { onConflict: 'telegram_chat_id' });

      // Mantém o título atualizado nos grupos já vinculados
      await admin.from('telegram_groups')
        .update({ telegram_title: chat.title ?? null })
        .eq('telegram_chat_id', chat.id);

      return new Response(JSON.stringify({ ok: true, grupo: true }), { status: 200 });
    }

    // --- Privado: comando /start com token de conexão ---
    const text: string = msg?.text ?? '';
    const from = msg?.from;
    if (!from || !text.startsWith('/start')) {
      return new Response(JSON.stringify({ ok: true, ignored: true }), { status: 200 });
    }

    const token = text.split(/\s+/)[1]?.trim();
    if (!token) {
      await sendTelegramMessage({
        chat_id: chat.id,
        text: 'Olá! Para conectar seu Telegram à EVO, use o link de conexão enviado pelo administrador.',
        message_type: 'start_sem_token',
      }, admin);
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }

    const nowIso = new Date().toISOString();
    const { data: tokenRow } = await admin
      .from('telegram_connection_tokens')
      .select('id, user_id, funcionario_id, expires_at, used_at')
      .eq('token', token)
      .maybeSingle();

    if (!tokenRow || tokenRow.used_at || new Date(tokenRow.expires_at) < new Date()) {
      await sendTelegramMessage({
        chat_id: chat.id,
        text: 'Este link de conexão é inválido ou expirou. Peça um novo link ao administrador.',
        message_type: 'start_token_invalido',
      }, admin);
      return new Response(JSON.stringify({ ok: true, invalid_token: true }), { status: 200 });
    }

    // Colaborador com conta no CRM → telegram_users.
    // Funcionário do cronograma (sem conta) → telegram_funcionarios.
    let upsertErr: { message: string } | null = null;
    let recipientId: string = tokenRow.user_id ?? tokenRow.funcionario_id;

    if (tokenRow.user_id) {
      const { error } = await admin.from('telegram_users').upsert({
        user_id: tokenRow.user_id,
        telegram_user_id: from.id,
        telegram_username: from.username ?? null,
        telegram_first_name: from.first_name ?? null,
        telegram_last_name: from.last_name ?? null,
        connected_at: nowIso,
        status: 'conectado',
      }, { onConflict: 'user_id' });
      upsertErr = error;
    } else if (tokenRow.funcionario_id) {
      const { data: func } = await admin
        .from('cronograma_funcionarios')
        .select('nome, telefone')
        .eq('id', tokenRow.funcionario_id)
        .maybeSingle();
      const { error } = await admin.from('telegram_funcionarios').upsert({
        funcionario_id: tokenRow.funcionario_id,
        nome: func?.nome ?? null,
        telefone: func?.telefone ?? null,
        telegram_user_id: from.id,
        telegram_username: from.username ?? null,
        telegram_first_name: from.first_name ?? null,
        telegram_last_name: from.last_name ?? null,
        connected_at: nowIso,
        status: 'conectado',
      }, { onConflict: 'funcionario_id' });
      upsertErr = error;
    } else {
      upsertErr = { message: 'token sem destino' };
    }

    if (upsertErr) {
      console.error('telegram-webhook upsert erro', upsertErr);
      await sendTelegramMessage({
        chat_id: chat.id,
        text: 'Não foi possível concluir a conexão agora. Tente novamente em instantes.',
        message_type: 'erro_conexao',
      }, admin);
      return new Response(JSON.stringify({ ok: false }), { status: 200 });
    }

    await admin.from('telegram_connection_tokens').update({ used_at: nowIso }).eq('id', tokenRow.id);

    await sendTelegramMessage({
      chat_id: chat.id,
      text: 'Telegram conectado com sucesso à EVO. A partir de agora seus formulários e avisos chegam por aqui.',
      recipient_type: 'usuario',
      recipient_id: recipientId,
      message_type: 'conexao_confirmada',
    }, admin);

    return new Response(JSON.stringify({ ok: true, connected: true }), { status: 200 });
  } catch (e) {
    console.error('telegram-webhook error', e);
    return new Response(JSON.stringify({ ok: false }), { status: 200 });
  }
});
