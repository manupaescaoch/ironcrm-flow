// Saúde do chip Z-API: status atual + resumo dos envios (24h e 7d).
// Consumido pelo painel /admin/whatsapp-comercial.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getZapiCreds, checkZapiStatus } from '../_shared/zapi.ts';
import {
  comPrazo, confirmadoEm, decidirVerificacao, falhaDeComunicacao, lerRetratos, registrarFalhaComunicacao,
  registrarVerificacao, reservarVerificacao, PRAZO_CONSULTA_MS, VALIDADE_RETRATO_MS,
} from '../_shared/retratoIntegracao.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    // Valida que o caller é admin
    const userClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: 'unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    // SECURITY: logs contêm telefones de leads — restritos a admin (espelha RLS de whatsapp_envios_log).
    const { data: isAdmin } = await supabase.rpc('has_role', { _user_id: user.id, _role: 'admin' });
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: 'forbidden' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Aceita ?channel=comercial|operacional para inspecionar uma instância específica.
    // Sem parâmetro: retorna status das duas instâncias.
    const url = new URL(req.url);
    type Ch = 'comercial' | 'operacional' | 'operacional2';
    const param = url.searchParams.get('channel');
    const channelParam = (param === 'comercial' || param === 'operacional' || param === 'operacional2')
      ? (param as Ch)
      : null;
    const channels: Ch[] = channelParam ? [channelParam] : ['comercial', 'operacional', 'operacional2'];
    const maskInstance = (id: string) => (!id || id.length < 6 ? '***' : id.slice(0, 4) + '***' + id.slice(-3));
    // ?forcar=1 = botão "verificar agora" (intervalo mínimo de 30 s por canal).
    const forcar = url.searchParams.get('forcar') === '1';
    const providerDe = (ch: Ch) => `zapi:${ch}`;
    const retratos = await lerRetratos(supabase, channels.map(providerDe));
    type Saude = { connected: boolean; raw: any; configured: boolean; instanceIdMasked: string | null; checkedAt: string; origem: 'verificacao' | 'retrato'; falhou: boolean };
    const zapiByChannel: Record<string, Saude> = {};
    await Promise.all(channels.map(async (ch) => {
      const creds = getZapiCreds(ch);
      if (!creds) {
        zapiByChannel[ch] = { connected: false, raw: { error: 'sem credenciais' }, configured: false, instanceIdMasked: null, checkedAt: new Date().toISOString(), origem: 'verificacao', falhou: false };
        return;
      }
      const masked = maskInstance(creds.instanceId);
      const retrato = retratos.get(providerDe(ch)) ?? null;
      const doRetrato = (falhou: boolean): Saude => ({
        connected: !!retrato?.active, raw: null, configured: true, instanceIdMasked: masked,
        checkedAt: retrato ? confirmadoEm(retrato) : new Date().toISOString(), origem: 'retrato', falhou,
      });
      // Retrato válido, intervalo mínimo, espera por falhas ou outra verificação em andamento:
      // nenhuma consulta à Z-API/D-API.
      const decisao = decidirVerificacao(retrato, Date.now(), forcar);
      if (!decisao.consultar) {
        zapiByChannel[ch] = doRetrato((retrato?.falhas_seguidas ?? 0) > 0 && retrato?.status === 'conectado');
        return;
      }
      if (!(await reservarVerificacao(supabase, providerDe(ch)))) {
        zapiByChannel[ch] = doRetrato(false);
        return;
      }
      const t0 = performance.now();
      const st = await comPrazo(checkZapiStatus(creds), PRAZO_CONSULTA_MS, { connected: false, raw: { error: 'prazo esgotado' } });
      const duracao = performance.now() - t0;
      const modo = forcar ? 'verificacao_forcada' : 'verificacao';
      const falhasAntes = retrato?.falhas_seguidas ?? 0;
      if (falhaDeComunicacao(st.raw)) {
        // Falhou a comunicação: mantém o último estado válido, sem gravar "desconectado".
        await registrarFalhaComunicacao(supabase, providerDe(ch), falhasAntes);
        await registrarVerificacao(supabase, { integracao: `zapi-health:${ch}`, modo, configurada: true, status_http: 502, motivo: 'falha_externa', duracao_ms: duracao });
        zapiByChannel[ch] = retrato && retrato.verificado_em
          ? doRetrato(true)
          : { connected: false, raw: null, configured: true, instanceIdMasked: masked, checkedAt: new Date().toISOString(), origem: 'verificacao', falhou: true };
        return;
      }
      // Sanitiza qualquer eco de token/secret/password vindo da Z-API.
      const safeRaw = st.raw && typeof st.raw === 'object' && !Array.isArray(st.raw)
        ? Object.fromEntries(Object.entries(st.raw).filter(([k]) => !/token|secret|password|key/i.test(k)))
        : st.raw;
      const agoraIso = new Date().toISOString();
      await supabase.from('integracoes').upsert({
        provider: providerDe(ch),
        status: st.connected ? 'conectado' : 'desconectado',
        active: st.connected,
        external_id: masked,
        external_name: ch,
        connected_at: st.connected ? (retrato?.connected_at ?? agoraIso) : null,
        verificado_em: agoraIso,
        tentativa_em: agoraIso,
        // Chip desconectado também conta como indisponível para a espera progressiva.
        falhas_seguidas: st.connected ? 0 : falhasAntes + 1,
        reservada_ate: null,
      }, { onConflict: 'provider' });
      await registrarVerificacao(supabase, { integracao: `zapi-health:${ch}`, modo, configurada: true, status_http: 200, motivo: st.connected ? null : 'desconectado', duracao_ms: duracao });
      zapiByChannel[ch] = {
        connected: st.connected,
        raw: safeRaw,
        configured: true,
        instanceIdMasked: masked,
        checkedAt: agoraIso,
        origem: 'verificacao',
        falhou: false,
      };
    }));
    // Compatibilidade retro: campo `zapi` espelha a primeira instância pedida.
    const primary = zapiByChannel[channels[0]];
    const status = { connected: primary.connected, raw: primary.raw };


    const since24 = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    // Início do dia em BRT (UTC-3)
    const nowBrt = new Date(Date.now() - 3 * 60 * 60 * 1000);
    const startOfDayBrt = new Date(Date.UTC(nowBrt.getUTCFullYear(), nowBrt.getUTCMonth(), nowBrt.getUTCDate(), 3, 0, 0)).toISOString();

    const [{ data: logs24 }, { data: logs7 }, { data: logsHoje }] = await Promise.all([
      supabase
        .from('whatsapp_envios_log')
        .select('funcao, sucesso, erro_msg, motivo_skip, created_at, tipo_destino, destino')
        .gte('created_at', since24)
        .order('created_at', { ascending: false })
        .limit(500),
      supabase
        .from('whatsapp_envios_log')
        .select('sucesso, created_at')
        .gte('created_at', since7d),
      supabase
        .from('whatsapp_envios_log')
        .select('funcao, sucesso, erro_msg, motivo_skip, created_at, tipo_destino, destino, unidade_id')
        .gte('created_at', startOfDayBrt)
        .order('created_at', { ascending: false })
        .limit(500),
    ]);

    const totais24 = {
      total: logs24?.length ?? 0,
      sucesso: logs24?.filter((l: any) => l.sucesso).length ?? 0,
      erros: logs24?.filter((l: any) => !l.sucesso && !l.motivo_skip).length ?? 0,
      skips: logs24?.filter((l: any) => l.motivo_skip).length ?? 0,
    };

    const porFuncao24: Record<string, { ok: number; err: number; skip: number }> = {};
    for (const l of logs24 || []) {
      const k = l.funcao || 'desconhecida';
      porFuncao24[k] ??= { ok: 0, err: 0, skip: 0 };
      if (l.motivo_skip) porFuncao24[k].skip++;
      else if (l.sucesso) porFuncao24[k].ok++;
      else porFuncao24[k].err++;
    }

    // Série diária dos últimos 7 dias
    const serie7d: Record<string, { ok: number; err: number }> = {};
    for (const l of logs7 || []) {
      const d = new Date(l.created_at).toISOString().slice(0, 10);
      serie7d[d] ??= { ok: 0, err: 0 };
      if (l.sucesso) serie7d[d].ok++;
      else serie7d[d].err++;
    }

    const ultimosErros = (logs24 || [])
      .filter((l: any) => !l.sucesso && !l.motivo_skip)
      .slice(0, 20)
      .map((l: any) => ({
        funcao: l.funcao,
        erro: l.erro_msg,
        destino: l.destino,
        tipo: l.tipo_destino,
        em: l.created_at,
      }));

    // Envios de hoje (BRT) agrupados por origem operacional
    const categorize = (fn: string | null): 'cronograma' | 'rotinas' | 'outros' => {
      const f = (fn || '').toLowerCase();
      if (f.includes('cronograma')) return 'cronograma';
      if (f.includes('rotina')) return 'rotinas';
      return 'outros';
    };
    const enviosHoje: Record<'cronograma' | 'rotinas' | 'outros', any[]> = {
      cronograma: [], rotinas: [], outros: [],
    };
    for (const l of logsHoje || []) {
      const cat = categorize(l.funcao);
      enviosHoje[cat].push({
        funcao: l.funcao,
        destino: l.destino,
        tipo: l.tipo_destino,
        sucesso: l.sucesso,
        skip: l.motivo_skip,
        erro: l.erro_msg,
        em: l.created_at,
        unidade_id: l.unidade_id,
      });
    }
    const resumoHoje = {
      cronograma: { ok: enviosHoje.cronograma.filter((x) => x.sucesso).length, err: enviosHoje.cronograma.filter((x) => !x.sucesso && !x.skip).length, skip: enviosHoje.cronograma.filter((x) => x.skip).length, total: enviosHoje.cronograma.length },
      rotinas:    { ok: enviosHoje.rotinas.filter((x) => x.sucesso).length,    err: enviosHoje.rotinas.filter((x) => !x.sucesso && !x.skip).length,    skip: enviosHoje.rotinas.filter((x) => x.skip).length,    total: enviosHoje.rotinas.length },
      outros:     { ok: enviosHoje.outros.filter((x) => x.sucesso).length,     err: enviosHoje.outros.filter((x) => !x.sucesso && !x.skip).length,     skip: enviosHoje.outros.filter((x) => x.skip).length,     total: enviosHoje.outros.length },
    };

    return new Response(
      JSON.stringify({
        zapi: { connected: status.connected, raw: status.raw },
        zapiByChannel,
        validadeRetratoMs: VALIDADE_RETRATO_MS,
        totais24,
        porFuncao24,
        serie7d,
        ultimosErros,
        enviosHoje,
        resumoHoje,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );

  } catch (e: any) {
    console.error('[zapi-health] erro', e);
    return new Response(JSON.stringify({ error: e?.message ?? 'internal' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
