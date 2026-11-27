import { createClient } from 'npm:@supabase/supabase-js@2';
import { authorizeCronOrRole } from './auth.ts';
import { resolveGrupoUnidade, sendTelegramMessage } from '../_shared/telegram.ts';
import { sendManagerFuDigest } from '../_shared/fuGerenteDigest.ts';
import { sendTechnicalFu } from '../_shared/fuTecnicoDigest.ts';
import { sendManagerExperienceFu } from '../_shared/fuGerencialDigest.ts';
import { observeEnrollmentLegacyRoster } from '../_shared/fuTransitionRoster.ts';
import { z } from 'npm:zod@3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
};

const ZN_ID = 'b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6';
const ZS_ID = 'f3d048da-31d7-48df-b1f1-7e2a809c9a9a';
const STB_ID = '00000000-0000-0000-0000-000000000000';
// Destinatário do resumo: telefone do gestor (o envio é feito pelo Telegram).
const DEFAULT_DEST_PHONE = '81996392285';

function getBrasiliaDate(): Date {
  const now = new Date();
  const str = now.toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' });
  return new Date(str);
}

function fmtBRL(n: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n);
}

function pct(num: number, den: number): string {
  if (!den) return '0%';
  return `${Math.round((num / den) * 100)}%`;
}

function diffPct(current: number, previous: number): string {
  if (previous === 0) return previous === current ? '0%' : '—';
  const diff = ((current - previous) / previous) * 100;
  const sign = diff > 0 ? '+' : '';
  return `${sign}${Math.round(diff)}%`;
}

async function getStats(supabase: any, unidadeId: string | null) {
  const now = getBrasiliaDate();
  
  // Current Week (Sunday to Saturday)
  const sunday = new Date(now);
  sunday.setDate(now.getDate() - now.getDay());
  sunday.setHours(0, 0, 0, 0);
  
  const lastSunday = new Date(sunday);
  lastSunday.setDate(sunday.getDate() - 7);
  
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  yesterday.setHours(23, 59, 59, 999);

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

  // 1. Metas & Fixed Stats
  let metaQuery = supabase.from('gestao_metas').select('*');
  if (unidadeId) metaQuery = metaQuery.eq('unidade_id', unidadeId);
  const { data: metas } = await metaQuery;
  
  const totalAtivos = (metas || []).reduce((acc: number, m: any) => acc + (m.alunos_ativos_manual || 0), 0);
  const totalAtivosAnterior = (metas || []).reduce((acc: number, m: any) => acc + (m.alunos_ativos_semana_anterior || 0), 0);
  const totalMetaAlunos = (metas || []).reduce((acc: number, m: any) => acc + (m.meta_alunos_mes || 0), 0);
  const totalSupermetaAlunos = (metas || []).reduce((acc: number, m: any) => acc + (m.supermeta_alunos_mes || 0), 0);
  const avgTicket = (metas || []).reduce((acc: number, m: any) => acc + (m.ticket_medio_real || 0), 0) / (metas?.length || 1);
  const avgEvasao = (metas || []).reduce((acc: number, m: any) => acc + (m.evasao_pct_manual || 0), 0) / (metas?.length || 1);
  const totalRecorrente = (metas || []).reduce((acc: number, m: any) => acc + ((m.alunos_ativos_manual || 0) * (m.ticket_medio_real || 0)), 0);

  // 2. Matrículas (Current Week vs Last Week)
  let matQuery = supabase.from('interacoes')
    .select('id, data_fechamento')
    .eq('fechou_matricula', true);
  if (unidadeId) matQuery = matQuery.eq('unidade_id', unidadeId);
  
  const { data: allMats } = await matQuery;
  const matsThisWeek = (allMats || []).filter((m: any) => new Date(m.data_fechamento + 'T12:00:00') >= sunday).length;
  const matsLastWeek = (allMats || []).filter((m: any) => {
    const d = new Date(m.data_fechamento + 'T12:00:00');
    return d >= lastSunday && d < sunday;
  }).length;
  const matsThisMonth = (allMats || []).filter((m: any) => {
    const d = new Date(m.data_fechamento + 'T12:00:00');
    return d >= monthStart;
  }).length;
  const matsLastMonth = (allMats || []).filter((m: any) => {
    const d = new Date(m.data_fechamento + 'T12:00:00');
    return d >= prevMonthStart && d <= prevMonthEnd;
  }).length;

  // 3. Comparecimento (Experimentais)
  let expQuery = supabase.from('interacoes')
    .select('id, compareceu, data_experimental')
    .not('data_experimental', 'is', null);
  if (unidadeId) expQuery = expQuery.eq('unidade_id', unidadeId);
  
  const { data: allExps } = await expQuery;
  const expsThisWeek = (allExps || []).filter((e: any) => new Date(e.data_experimental + 'T12:00:00') >= sunday);
  const expsLastWeek = (allExps || []).filter((e: any) => {
    const d = new Date(e.data_experimental + 'T12:00:00');
    return d >= lastSunday && d < sunday;
  });

  const compThisWeek = pct(expsThisWeek.filter((e: any) => e.compareceu).length, expsThisWeek.length);
  const compLastWeek = pct(expsLastWeek.filter((e: any) => e.compareceu).length, expsLastWeek.length);

  // 4. Conversão EXP -> MAT
  // (Matrículas fechadas que tiveram experimental no período OU Matrículas no período / Experimentais no período)
  // O usuário no exemplo parece usar Matrículas no período / Experimentais Realizadas no período.
  const convThisWeek = pct(matsThisWeek, expsThisWeek.filter((e: any) => e.compareceu).length);
  const convLastWeek = pct(matsLastWeek, expsLastWeek.filter((e: any) => e.compareceu).length);

  // 5. Receita
  let recQuery = supabase.from('interacoes')
    .select('valor_plano, data_fechamento')
    .eq('fechou_matricula', true);
  if (unidadeId) recQuery = recQuery.eq('unidade_id', unidadeId);
  
  const { data: allRecs } = await recQuery;
  const recMonth = (allRecs || []).filter((r: any) => new Date(r.data_fechamento + 'T12:00:00') >= monthStart)
    .reduce((acc: number, r: any) => acc + Number(r.valor_plano || 0), 0);
  const recLastMonth = (allRecs || []).filter((r: any) => {
    const d = new Date(r.data_fechamento + 'T12:00:00');
    return d >= prevMonthStart && d <= prevMonthEnd;
  }).reduce((acc: number, r: any) => acc + Number(r.valor_plano || 0), 0);

  // 6. Follow-ups
  let fuQuery = supabase.from('follow_ups')
    .select('id, status, data_prevista')
    .eq('status', 'pendente');
  if (unidadeId) fuQuery = fuQuery.eq('unidade_id', unidadeId);
  
  const { data: fus } = await fuQuery;
  const totalFus = fus?.length || 0;
  const atrasados = (fus || []).filter((f: any) => new Date(f.data_prevista) < now).length;

  return {
    ativos: totalAtivos,
    ativosAnterior: totalAtivosAnterior,
    meta: totalMetaAlunos,
    supermeta: totalSupermetaAlunos,
    matsWeek: matsThisWeek,
    matsPrev: matsLastWeek,
    matsMonth: matsThisMonth,
    matsPrevMonth: matsLastMonth,
    fuAtrasados: atrasados,
    fuTotal: totalFus,
    comp: compThisWeek,
    compPrev: compLastWeek,
    conv: convThisWeek,
    convPrev: convLastWeek,
    receita: recMonth,
    receitaPrev: recLastMonth,
    ticket: avgTicket,
    recorrente: totalRecorrente,
    evasao: avgEvasao
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  const __auth = await authorizeCronOrRole(req);
  if (!__auth.ok) {
    return new Response(JSON.stringify({ error: __auth.error }), { status: __auth.status, headers: corsHeaders });
  }

  let pendingFollowUps: (() => Promise<void>) | null = null;
  try {
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    
    let body: any = {};
    try { body = await req.json(); } catch { /* body opcional */ }
    const parsed = z.object({ phone: z.string().regex(/^\+?[\d\s()-]{8,20}$/).optional(), mode: z.enum(['fu_gerente_only', 'fu_tecnico_setubal', 'fu_gerente_setubal']).optional(), dry_run: z.boolean().optional() }).safeParse(body);
    if (!parsed.success) return Response.json({ error: 'Parâmetros inválidos' }, { status: 400, headers: corsHeaders });
    const destPhone = parsed.data.phone || DEFAULT_DEST_PHONE;
    // Keep the existing unmanaged callback/authentication unchanged. Only cron may
    // dispatch the manager digest; authenticated staff cannot broadcast it.
    const isCron = __auth.method === 'cron';
    const dryRun = parsed.data.dry_run === true;
    // Short per-step logs: name, outcome and duration only (no personal data or secrets).
    const runStep = async <T>(name: string, fn: () => Promise<T>): Promise<T | null> => {
      const t0 = Date.now();
      console.log(`[resumo-gestao] etapa=${name} inicio`);
      try {
        const out = await fn();
        console.log(`[resumo-gestao] etapa=${name} concluida ms=${Date.now() - t0}`);
        return out;
      } catch (error) {
        console.error(`[resumo-gestao] etapa=${name} erro ms=${Date.now() - t0}`, error instanceof Error ? error.message.slice(0, 120) : 'erro desconhecido');
        return null;
      }
    };
    if (parsed.data.mode === 'fu_gerente_only') {
      if (!isCron) return Response.json({ error: 'Cron only' }, { status: 403, headers: corsHeaders });
      const managerFu = await runStep('fu_gerente_legado', () => sendManagerFuDigest(supabase, dryRun));
      if (!managerFu) return Response.json({ error: 'Falha na rotina gerencial' }, { status: 502, headers: corsHeaders });
      return Response.json(managerFu, { headers: corsHeaders, status: managerFu.success ? 200 : 502 });
    }
    if (parsed.data.mode === 'fu_tecnico_setubal') {
      const result = await sendTechnicalFu(supabase, dryRun, undefined, STB_ID);
      return Response.json(result, { headers: corsHeaders, status: result.success ? 200 : 502 });
    }
    if (parsed.data.mode === 'fu_gerente_setubal') {
      const result = await sendManagerExperienceFu(supabase, dryRun, undefined, STB_ID);
      return Response.json(result, { headers: corsHeaders, status: result.success ? 200 : 502 });
    }
    const managerFu = isCron ? await runStep('fu_gerente_legado', () => sendManagerFuDigest(supabase, dryRun)) : null;
    // Follow-up steps run only AFTER the daily summary is sent, each isolated.
    const runFollowUpSteps = async () => {
      if (!isCron) return;
      if (!dryRun) await runStep('observacao_transicao', () => observeEnrollmentLegacyRoster(supabase));
      await runStep('fu_gerencial', () => sendManagerExperienceFu(supabase, dryRun));
      await runStep('fu_tecnico', () => sendTechnicalFu(supabase, dryRun));
    };
    pendingFollowUps = runFollowUpSteps;
    const tResumo = Date.now();
    console.log('[resumo-gestao] etapa=resumo inicio');

    const zn = await getStats(supabase, ZN_ID);
    const zs = await getStats(supabase, ZS_ID);
    const stb = await getStats(supabase, STB_ID);

    // Exibição no horário de Recife (UTC-3, igual a America/Sao_Paulo).
    // Usa o relógio real do servidor para não aplicar o fuso duas vezes.
    const dataHora = new Date().toLocaleString('pt-BR', { timeZone: 'America/Recife' }).replace(',', '');

    const focoDaUnidade = (dados: any): string => {
      const focos: string[] = [];
      if (dados.fuAtrasados > 0 || dados.fuTotal > 50) focos.push('Revisar follow-ups pendentes');
      if (parseFloat(dados.comp) < 60) focos.push('Recuperar o comparecimento');
      if (dados.meta > 0 && dados.ativos < dados.meta) focos.push(`Avançar na Meta Mínima de ${dados.meta} alunos`);
      else if (dados.supermeta > 0 && dados.ativos < dados.supermeta) focos.push(`Avançar na Supermeta de ${dados.supermeta} alunos`);
      if (focos.length === 0) focos.push('Manter o ritmo de matrículas e follow-ups');
      return focos.map((foco) => `• ${foco}`).join('\n');
    };

    const montarMensagem = (nome: string, dados: any): string => {
      const vendasMes = dados.matsMonth * dados.ticket;
      const vendasMesAnterior = dados.matsPrevMonth * dados.ticket;
      const recorrenteMesAnterior = dados.ativosAnterior * dados.ticket;

      return `📊 *GESTÃO OPERACIONAL EVO CLUB*
Atualização: ${dataHora}

📍 *${nome}*

👥 *ALUNOS*
Ativos: ${dados.ativos}
Meta Mínima: ${dados.meta} | Realizado: ${pct(dados.ativos, dados.meta)}
Supermeta: ${dados.supermeta || 'Não definida'}${dados.supermeta ? ` | Realizado: ${pct(dados.ativos, dados.supermeta)}` : ''}
Faltam: ${Math.max(0, (dados.ativos < dados.meta ? dados.meta : (dados.supermeta || dados.meta)) - dados.ativos)} alunos

📈 *COMERCIAL*
Matrículas: ${dados.matsWeek}
Semana anterior: ${dados.matsPrev} | Variação: ${diffPct(dados.matsWeek, dados.matsPrev)}

Comparecimento: ${dados.comp}
Semana anterior: ${dados.compPrev}

Conversão EXP → MAT: ${dados.conv}
Semana anterior: ${dados.convPrev}

💰 *VENDAS*
Mês: ${fmtBRL(vendasMes)}
Mês anterior: ${fmtBRL(vendasMesAnterior)} | Variação: ${diffPct(vendasMes, vendasMesAnterior)}

Ticket médio: ${fmtBRL(dados.ticket)}

Receita recorrente projetada: ${fmtBRL(dados.recorrente)}
Receita recorrente mês anterior: ${fmtBRL(recorrenteMesAnterior)}

✅ *FOCO DO DIA*
${focoDaUnidade(dados)}`;
    };

    const messages = [
      { unidade: 'EVO MADALENA', unidadeId: ZN_ID, text: montarMensagem('EVO MADALENA', zn) },
      { unidade: 'EVO BOA VIAGEM', unidadeId: ZS_ID, text: montarMensagem('EVO BOA VIAGEM', zs) },
      { unidade: 'EVO SETÚBAL', unidadeId: STB_ID, text: montarMensagem('EVO SETÚBAL', stb) },
    ];


    // Destino: cada unidade vai SOMENTE ao grupo de Gerência da própria unidade, em mensagem individual.
    const results = [];
    for (const message of messages) {
      const grupo = await resolveGrupoUnidade(supabase, message.unidadeId, ['gerencia']);
      if (!grupo?.telegram_chat_id) {
        results.push({ unidade: message.unidade, success: false, error: 'grupo_nao_conectado', message_id: null });
        continue;
      }
      const base = {
        chat_id: grupo.telegram_chat_id,
        recipient_type: 'grupo',
        recipient_id: grupo.id,
        message_type: 'resumo_gestao_operacional',
      };
      let resp = await sendTelegramMessage({ ...base, text: message.text, parse_mode: 'Markdown' } as any, supabase);
      if (!resp.ok) resp = await sendTelegramMessage({ ...base, text: message.text.replace(/\*/g, '') } as any, supabase);
      results.push({
        unidade: message.unidade,
        success: resp.ok,
        error: resp.error ?? null,
        message_id: resp.message_id ?? null,
      });
    }

    const success = results.every((result) => result.success);
    console.log(`[resumo-gestao] etapa=resumo concluida ms=${Date.now() - tResumo} enviados=${results.filter((r) => r.success).length}/${results.length}`);
    pendingFollowUps = null;
    await runFollowUpSteps();
    return new Response(JSON.stringify({ success, results, messages, managerFu }), {
      status: success ? 200 : 502,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error: any) {
    console.error('[resumo-gestao] etapa=resumo erro', error?.message ? String(error.message).slice(0, 120) : 'erro desconhecido');
    // Summary failure must not block the follow-up steps.
    if (pendingFollowUps) { const run = pendingFollowUps; pendingFollowUps = null; await run(); }
    return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: corsHeaders });
  }
});
