// Valida a conexão com o bot do Telegram via getMe e registra o estado em public.integracoes.
// Restrito a admins. O TELEGRAM_BOT_TOKEN nunca é retornado ao cliente.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {telegramRequest} from '../_shared/telegramRequest.ts';
import { confirmadoEm, decidirVerificacao, lerRetratos, registrarFalhaComunicacao, registrarVerificacao, reservarVerificacao } from '../_shared/retratoIntegracao.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json({ error: 'unauthorized' }, 401);

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );
    const userClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return json({ error: 'unauthorized' }, 401);

    const { data: isAdmin } = await admin.rpc('has_role', { _user_id: user.id, _role: 'admin' });
    if (!isAdmin) return json({ error: 'forbidden' }, 403);

    const token = Deno.env.get('TELEGRAM_BOT_TOKEN');
    if (!token) {
      await admin.from('integracoes').upsert({
        provider: 'telegram',
        status: 'nao_configurado',
        active: false,
      }, { onConflict: 'provider' });
      return json({ status: 'nao_configurado', configured: false, checkedAt: new Date().toISOString() });
    }

    // {"forcar": true} = botão "Verificar conexão" (intervalo mínimo de 30 s).
    let forcar = false;
    try { forcar = (await req.json())?.forcar === true; } catch { forcar = false; }
    const retrato = (await lerRetratos(admin, ['telegram'])).get('telegram') ?? null;
    const doRetrato = (falhou: boolean, detail: string | null) => json({
      status: retrato!.status,
      configured: true,
      checkedAt: confirmadoEm(retrato!),
      bot: retrato!.status === 'conectado'
        ? { id: retrato!.external_id ? Number(retrato!.external_id) : undefined, name: retrato!.external_name ?? undefined, username: retrato!.external_username ?? undefined }
        : null,
      detail,
      origem: 'retrato',
      falhou,
    });
    // Retrato válido, intervalo mínimo, espera por falhas ou verificação em andamento: nenhuma chamada ao Telegram.
    const decisao = decidirVerificacao(retrato, Date.now(), forcar);
    if (!decisao.consultar && retrato) {
      const semResposta = (retrato.falhas_seguidas ?? 0) > 0 && retrato.status === 'conectado';
      return doRetrato(semResposta, semResposta ? 'Telegram indisponível temporariamente' : null);
    }
    if (retrato && !(await reservarVerificacao(admin, 'telegram'))) return doRetrato(false, null);
    const falhasAntes = retrato?.falhas_seguidas ?? 0;

    let ok = false;
    let bot: { id?: number; first_name?: string; username?: string } = {};
    let detail = '';
    const t0 = performance.now();
    try {
      const body = await telegramRequest(`https://api.telegram.org/bot${token}/getMe`,{});
      ok = body.ok === true;
      if (ok) bot = body.result ?? {};
      else detail = body.description ?? 'Telegram indisponível temporariamente';
    } catch (e) {
      detail = 'Telegram indisponível temporariamente';
    }
    const duracao = performance.now() - t0;
    const modo = forcar ? 'verificacao_forcada' : 'verificacao';
    // Sem resposta do Telegram (rede/prazo): mantém o último estado válido, sem gravar "erro".
    const semComunicacao = !ok && /indispon/i.test(detail);
    if (semComunicacao && retrato?.status === 'conectado') {
      await registrarFalhaComunicacao(admin, 'telegram', falhasAntes);
      await registrarVerificacao(admin, { integracao: 'telegram-health', modo, configurada: true, status_http: 502, motivo: 'falha_externa', duracao_ms: duracao });
      return doRetrato(true, detail);
    }

    const now = new Date().toISOString();
    const status = ok ? 'conectado' : 'erro';

    await admin.from('integracoes').upsert({
      provider: 'telegram',
      status,
      active: ok,
      external_id: ok ? String(bot.id ?? '') : null,
      external_name: ok ? (bot.first_name ?? null) : null,
      external_username: ok ? (bot.username ?? null) : null,
      connected_at: ok ? (retrato?.connected_at ?? now) : null,
      verificado_em: now,
      tentativa_em: now,
      falhas_seguidas: ok ? 0 : falhasAntes + 1,
      reservada_ate: null,
    }, { onConflict: 'provider' });
    await registrarVerificacao(admin, { integracao: 'telegram-health', modo, configurada: true, status_http: ok ? 200 : 502, motivo: ok ? null : (semComunicacao ? 'falha_externa' : 'recusado_pelo_telegram'), duracao_ms: duracao });

    return json({
      status,
      configured: true,
      checkedAt: now,
      bot: ok ? { id: bot.id, name: bot.first_name, username: bot.username } : null,
      detail: ok ? null : detail,
      origem: 'verificacao',
      falhou: !ok,
    });
  } catch (e) {
    console.error('telegram-health error', e);
    return json({ error: 'internal_error' }, 500);
  }
});
