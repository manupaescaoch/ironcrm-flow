// Ações administrativas da integração com o Telegram.
// Somente administradores. O token do bot nunca é retornado.

import { adminCorsHeaders } from '../_shared/cors.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import { adminClient, sendTelegramMessage, telegramApi, webhookSecretToken } from '../_shared/telegram.ts';

function randomToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

Deno.serve(async (req) => {
  const corsHeaders = adminCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) return json({ error: 'unauthorized' }, 401);

    const admin = adminClient();
    const userClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } }, auth: { persistSession: false } },
    );
    const { data: userData } = await userClient.auth.getUser();
    const user = userData?.user;
    if (!user) return json({ error: 'unauthorized' }, 401);

    const { data: isAdmin } = await admin.rpc('seguranca_admin_geral', { _uid: user.id });
    if (!isAdmin) return json({ error: 'forbidden' }, 403);

    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? '');

    switch (action) {
      // Gera link exclusivo de conexão para um colaborador
      case 'generate_link': {
        const targetUserId = String(body?.user_id ?? '');
        if (!targetUserId) return json({ error: 'user_id obrigatório' }, 400);

        const me = await telegramApi('getMe', {});
        if (!me.ok) return json({ error: 'bot_indisponivel', details: me.description }, 502);

        const { data: funcionario, error: funcionarioError } = await admin.from('cronograma_funcionarios')
          .select('id,nome,telefone,ativo').eq('id', targetUserId).maybeSingle();
        if (funcionarioError) return json({ error: funcionarioError.message }, 400);
        if (funcionario && !funcionario.ativo) return json({ error: 'funcionario_inativo' }, 400);

        const token = randomToken();
        const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
        const { error } = await admin.from('telegram_connection_tokens')
          .insert(funcionario
            ? { funcionario_id: targetUserId, token, expires_at: expiresAt }
            : { user_id: targetUserId, token, expires_at: expiresAt });
        if (error) return json({ error: error.message }, 400);

        if (funcionario) {
          await admin.from('telegram_funcionarios').upsert(
            { funcionario_id: targetUserId, nome: funcionario.nome, telefone: funcionario.telefone, status: 'nao_conectado' },
            { onConflict: 'funcionario_id', ignoreDuplicates: true },
          );
        } else {
          await admin.from('telegram_users').upsert(
            { user_id: targetUserId, status: 'nao_conectado' },
            { onConflict: 'user_id', ignoreDuplicates: true },
          );
        }

        return json({
          link: `https://t.me/${me.result.username}?start=${token}`,
          expires_at: expiresAt,
          bot_username: me.result.username,
        });
      }

      case 'disconnect_user': {
        const targetUserId = String(body?.user_id ?? '');
        if (!targetUserId) return json({ error: 'user_id obrigatório' }, 400);
        const { error } = await admin.from('telegram_users').update({
          telegram_user_id: null,
          telegram_username: null,
          telegram_first_name: null,
          telegram_last_name: null,
          connected_at: null,
          status: 'nao_conectado',
        }).eq('user_id', targetUserId);
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true });
      }

      // Vincula um chat detectado a um grupo (linha específica: tipo + unidade)
      case 'assign_group': {
        const groupId = String(body?.group_id ?? '');
        const chatId = Number(body?.telegram_chat_id);
        if (!groupId || !Number.isFinite(chatId)) return json({ error: 'dados inválidos' }, 400);

        const { data: chat } = await admin.from('telegram_detected_chats')
          .select('title').eq('telegram_chat_id', chatId).maybeSingle();

        const { error } = await admin.from('telegram_groups').update({
          telegram_chat_id: chatId,
          telegram_title: chat?.title ?? null,
          status: 'conectado',
          connected_at: new Date().toISOString(),
        }).eq('id', groupId);
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true });
      }

      case 'disconnect_group': {
        const groupId = String(body?.group_id ?? '');
        if (!groupId) return json({ error: 'group_id obrigatório' }, 400);
        const { error } = await admin.from('telegram_groups').update({
          telegram_chat_id: null,
          telegram_title: null,
          status: 'nao_conectado',
          connected_at: null,
        }).eq('id', groupId);
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true });
      }

      // Envia mensagem de teste ao Telegram do próprio administrador (ou a um grupo)
      case 'test_integration': {
        const groupId = body?.group_id ? String(body.group_id) : null;

        if (groupId) {
          const { data: grupo } = await admin.from('telegram_groups')
            .select('telegram_chat_id, name').eq('id', groupId).maybeSingle();
          if (!grupo?.telegram_chat_id) return json({ error: 'grupo_nao_conectado' }, 400);
          const r = await sendTelegramMessage({
            chat_id: grupo.telegram_chat_id,
            text: `✅ <b>EVO CLUB</b>\nTeste de integração do grupo <b>${grupo.name}</b> realizado com sucesso.`,
            recipient_type: 'grupo',
            message_type: 'teste',
          }, admin);
          return r.ok ? json({ ok: true }) : json({ error: 'falha_envio', details: r.error }, 502);
        }

        const { data: link } = await admin.from('telegram_users')
          .select('telegram_user_id').eq('user_id', user.id).maybeSingle();
        if (!link?.telegram_user_id) return json({ error: 'admin_nao_conectado' }, 400);

        const r = await sendTelegramMessage({
          chat_id: link.telegram_user_id,
          text: '✅ <b>EVO CLUB</b>\nIntegração com o Telegram funcionando corretamente.',
          recipient_type: 'usuario',
          recipient_id: user.id,
          message_type: 'teste',
        }, admin);
        return r.ok ? json({ ok: true }) : json({ error: 'falha_envio', details: r.error }, 502);
      }

      // (Re)registra o webhook do bot
      case 'setup_webhook': {
        const url = `${Deno.env.get('SUPABASE_URL')}/functions/v1/telegram-webhook`;
        const secret = await webhookSecretToken();
        const r = await telegramApi('setWebhook', {
          url,
          secret_token: secret,
          allowed_updates: ['message', 'edited_message', 'my_chat_member', 'callback_query'],
          drop_pending_updates: false,
        });
        if (!r.ok) return json({ error: 'falha_webhook', details: r.description }, 502);
        const info = await telegramApi('getWebhookInfo', {});
        return json({ ok: true, webhook: info.ok ? { url: info.result?.url, pending: info.result?.pending_update_count } : null });
      }

      // Gera (ou exporta) link de convite para cada grupo conectado
      case 'invite_links': {
        const { data: grupos, error } = await admin.from('telegram_groups')
          .select('id, group_type, telegram_chat_id, telegram_title, unidade_id, unidades(nome)')
          .eq('status', 'conectado')
          .not('telegram_chat_id', 'is', null);
        if (error) return json({ error: error.message }, 400);

        const links: Array<Record<string, unknown>> = [];
        for (const g of grupos ?? []) {
          const chatId = g.telegram_chat_id as unknown as number;
          // cria um link de convite novo (membros ilimitados, sem aprovação)
          const r = await telegramApi('createChatInviteLink', { chat_id: chatId });
          if (!r.ok) {
            links.push({ group_id: g.id, group_type: g.group_type, unidade: (g as { unidades?: { nome?: string } | null }).unidades?.nome ?? null, telegram_title: g.telegram_title, error: r.description ?? 'falha' });
            continue;
          }
          links.push({
            group_id: g.id,
            group_type: g.group_type,
            unidade: (g as { unidades?: { nome?: string } | null }).unidades?.nome ?? null,
            telegram_title: g.telegram_title,
            invite_link: r.result?.invite_link ?? null,
          });
        }
        return json({ ok: true, links });
      }

      case 'webhook_info': {
        const info = await telegramApi('getWebhookInfo', {});
        if (!info.ok) return json({ error: 'falha_webhook', details: info.description }, 502);
        return json({
          url: info.result?.url ?? null,
          pending_update_count: info.result?.pending_update_count ?? 0,
          last_error_message: info.result?.last_error_message ?? null,
        });
      }

      default:
        return json({ error: 'acao_invalida' }, 400);
    }
  } catch (e) {
    console.error('telegram-admin error', e);
    return json({ error: 'internal_error', details: e instanceof Error ? e.message : String(e) }, 500);
  }
});
