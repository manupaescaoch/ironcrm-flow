import { controlledSend } from '../_shared/contactControl.ts';
import { unidadeOperacional } from '../_shared/unidadeOperacional.ts';
import { evaluateTransition } from '../_shared/fuTransition.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { authorizeFollowUp, FollowUpError } from '../_shared/followUpAuthorization.ts';
import { followUpBodySchema } from './bodySchema.ts';
import { avisarFuComercialGrupo, fuComercialNoGrupo, lerUnidadesFuGrupo } from '../_shared/fuComercialGrupos.ts';
import {
  RATE_LIMIT_MS,
  checkZapiStatus,
  getZapiCreds,
  logEnvio,
  phoneExists,
  buildIdempotencyKey,
  sendTextIdempotent,
  sleep,
} from '../_shared/zapi.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
};

function normalizePhone(phone: string): string {
  let normalized = (phone || '').replace(/\D/g, '');
  if (!normalized) return '';
  if (!normalized.startsWith('55')) normalized = '55' + normalized;
  return normalized;
}

function firstName(full: string): string {
  return (full || '').trim().split(/\s+/)[0] || full;
}

function getBrasiliaParts() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(new Date());
  const v = Object.fromEntries(parts.map(p => [p.type, p.value]));
  const dateStr = `${v.year}-${v.month}-${v.day}`;
  const brasiliaDate = new Date(`${dateStr}T12:00:00Z`);
  return { dateStr, dayOfWeek: brasiliaDate.getUTCDay(), hour: Number(v.hour), minute: Number(v.minute) };
}

const TEMPLATES: Record<string, (nome: string) => string> = {
  'D+1': (nome) => `Oi, ${nome}! Como você está se sentindo depois da experimental?

Ficou alguma dúvida sobre os planos ou sobre como funciona o acompanhamento na EVO? Posso ajudar você a escolher a melhor opção para sua rotina.`,
  'D+7': (nome) => `Oi, ${nome}! Tudo bem?

Queria saber se você ainda tem interesse em começar a treinar na EVO.

Se quiser, posso verificar os horários disponíveis e ajudar com sua matrícula.`,
  'D+15': (nome) => `Oi, ${nome}! Tudo bem?

Vou encerrar nosso acompanhamento por enquanto, mas deixo o convite aberto para quando quiser começar a treinar na EVO.

Se ficar alguma dúvida, pode me chamar por aqui.`,
  'D+30': (nome) => `Oi, ${nome}! Tudo bem?

Passando para deixar nosso contato aberto. Se quiser retomar a ideia de treinar com acompanhamento próximo, teremos prazer em receber você na EVO.

É só me chamar por aqui.`,
  'M+7': (nome) => `Olá, ${nome}! Tudo bem? 💙

Já faz alguns dias que você começou sua experiência com a gente na EVO, e queremos saber como está sendo para você até aqui.

Você conseguiu se adaptar bem aos agendamentos, à rotina de treino e ao acompanhamento da equipe?

Lembrando que, sempre que precisar, a recepção está à disposição por aqui para ajudar com dúvidas, avaliação física ou qualquer orientação sobre sua experiência na EVO.

Estamos felizes em ter você com a gente.`,
  'M+30': (nome) => `Oi, ${nome}! Tudo bem?

Você está chegando ao primeiro mês na EVO, e este é um ótimo momento para acompanhar sua evolução com a avaliação física mensal.

Se quiser, posso ajudar a agendar sua avaliação por aqui.`,
};

const FUNC = 'send-follow-ups-automaticos';

export async function handleFollowUps(req: Request) {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const raw = await req.text();
    const parsed = followUpBodySchema.safeParse(raw ? JSON.parse(raw) : {});
    if (!parsed.success) throw new FollowUpError(400, 'Solicitação inválida');
    const body = parsed.data;
    const scope = await authorizeFollowUp(req, 'send', body.unidade_id);
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );


    const dryRun = body.dry_run === true;
    const force = body.force === true;
    const manual = !scope.automatic;

    // Delay aleatório entre envios (modo manual). Defaults: 20s–36s.
    // Validado entre 5s e 120s para evitar rajada ou espera absurda.
    const clampDelay = (v: any, def: number) => {
      const n = Number(v);
      if (!Number.isFinite(n)) return def;
      return Math.min(120000, Math.max(5000, Math.floor(n)));
    };
    let minDelayMs = clampDelay(body?.min_delay_ms, 20000);
    let maxDelayMs = clampDelay(body?.max_delay_ms, 36000);
    if (maxDelayMs < minDelayMs) maxDelayMs = minDelayMs;

    const { dateStr: todayStr, dayOfWeek } = getBrasiliaParts();

    if (!force && (dayOfWeek === 0 || dayOfWeek === 6)) {
      return new Response(
        JSON.stringify({ success: true, sent: 0, message: 'Fim de semana, envio pulado' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Modo manual: valida permissão (admin ou comercial) via JWT do usuário
    let manualCallerName = 'MANUAL';
    if (manual) {
      manualCallerName = scope.caller;

      // Lock anti-concorrência: só uma execução manual por vez (janela de 5 min)
      const lockSince = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      const { data: recentLock } = await supabase
        .from('whatsapp_envios_log')
        .select('id, created_at')
        .eq('funcao', FUNC)
        .eq('motivo_skip', 'manual_run_started')
        .gte('created_at', lockSince)
        .limit(1);
      if (recentLock && recentLock.length > 0) {
        return new Response(
          JSON.stringify({ error: 'Já existe uma execução manual em andamento. Aguarde alguns minutos.' }),
          { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    const groupUnits = await lerUnidadesFuGrupo(supabase);
    if (manual && body.unidade_id && groupUnits.has(body.unidade_id)) {
      return new Response(JSON.stringify({
        success: true, sent: 0, direcionamento: 'telegram_comercial', automatico_zapi: false,
        message: 'FU Comercial sem execução Z-API; notificações Telegram aguardam homologação integral.',
      }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    // Only trusted automation emits group notices; a manual Z-API run cannot bypass routing.
    const groupResults = !manual ? await avisarFuComercialGrupo(supabase, groupUnits, scope.units, dryRun) : [];

    let followUpsQuery = supabase
      .from('follow_ups')
      .select(`
        id, lead_id, tipo, data_prevista, data_referencia, unidade_id,
        leads (id, nome, telefone, unidade_id, ativo, status_funil, is_matriculado, pausado_fu, data_aula_experimental)
      `)
      .eq('status', 'pendente')
      .lte('data_prevista', `${todayStr}T23:59:59-03:00`)
      .in('tipo', ['D+1', 'D+7', 'D+15', 'M+7', 'M+30']) // D+30 automático desativado; registros preservados;
    if (scope.units) followUpsQuery = followUpsQuery.in('unidade_id', scope.units).in('leads.unidade_id', scope.units);
    const { data: loadedFollowUps, error: fuErr } = await followUpsQuery;
    const followUps = (loadedFollowUps ?? []).filter(fu => !fuComercialNoGrupo(groupUnits, fu.unidade_id, fu.tipo));

    if (fuErr) {
      return new Response(
        JSON.stringify({ error: fuErr.message }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
      );
    }

    if (!followUps || followUps.length === 0) {
      if (!dryRun) {
        await logEnvio(supabase, {
          funcao: FUNC,
          tipo_destino: 'interno',
          sucesso: true,
          motivo_skip: 'auto_run_finished',
          canal: 'comercial',
          erro_msg: 'elegiveis=0 enviados=0',
        });
      }
      return new Response(
        JSON.stringify({ success: true, sent: 0, message: 'Nenhum follow-up vencido para Z-API', grupos: groupResults }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const creds = getZapiCreds('comercial');
    if (!creds) return new Response(JSON.stringify({ error: 'ZAPI credentials not configured' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 });
    if (!dryRun) {
      const st = await checkZapiStatus(creds);
      if (!st.connected) {
        await logEnvio(supabase, { funcao: FUNC, sucesso: false, motivo_skip: 'zapi_offline', erro_msg: JSON.stringify(st.raw).slice(0, 500), canal: 'comercial' });
        return new Response(JSON.stringify({ error: 'WhatsApp comercial desconectado' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 503 });
      }
    }

    // Modo manual: grava lock e responde 202 imediatamente; processamento em background
    if (manual && !dryRun) {
      await logEnvio(supabase, {
        funcao: FUNC,
        tipo_destino: 'interno',
        sucesso: true,
        motivo_skip: 'manual_run_started',
        canal: 'comercial',
        erro_msg: `elegiveis=${followUps.length} por=${manualCallerName} delay=${minDelayMs}-${maxDelayMs}ms`,
      });

      const avgDelay = (minDelayMs + maxDelayMs) / 2;
      const estimatedSeconds = Math.round((followUps.length * avgDelay) / 1000);

      // Roda o loop em background sem prender a resposta
      // @ts-ignore EdgeRuntime existe no runtime do Supabase
      EdgeRuntime.waitUntil(
        processFollowUps(supabase, creds, followUps as any[], {
          dryRun: false,
          manual: true,
          minDelayMs,
          maxDelayMs,
          callerName: manualCallerName,
        }).catch(async (e) => {
          console.error('[send-follow-ups-automaticos] erro no background', e);
          await logEnvio(supabase, {
            funcao: FUNC,
            tipo_destino: 'interno',
            sucesso: false,
            motivo_skip: 'manual_run_error',
            canal: 'comercial',
            erro_msg: (e?.message || String(e)).slice(0, 500),
          });
        })
      );

      return new Response(
        JSON.stringify({
          queued: true,
          total_eligible: followUps.length,
          estimated_seconds: estimatedSeconds,
          delay_range_ms: [minDelayMs, maxDelayMs],
        }),
        { status: 202, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fluxo síncrono (cron automático ou dry_run)
    const result = await processFollowUps(supabase, creds, followUps as any[], {
      dryRun,
      manual: false,
      minDelayMs: RATE_LIMIT_MS,
      maxDelayMs: RATE_LIMIT_MS,
      callerName: 'SISTEMA (automático)',
    });

    // Sempre grava um log de execução (mesmo que 0 envios) para o health-check
    // saber que a função rodou. Sem isso, quando todos os FUs pendentes têm
    // leads inelegíveis (perdido/convertido), o healthcheck alarma falsamente.
    if (!dryRun) {
      await logEnvio(supabase, {
        funcao: FUNC,
        tipo_destino: 'interno',
        sucesso: true,
        motivo_skip: 'auto_run_finished',
        canal: 'comercial',
        erro_msg: `elegiveis=${followUps.length} enviados=${result.sent} erros=${result.errors.length}`,
      });
    }

    return new Response(
      JSON.stringify({ success: true, ...result, total_eligible: followUps.length, dry_run: dryRun }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err instanceof FollowUpError ? err.message : 'Falha interna' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: err instanceof FollowUpError ? err.status : err instanceof SyntaxError ? 400 : 500 }
    );
  }
}
if (import.meta.main) Deno.serve(handleFollowUps);

interface ProcessOptions {
  dryRun: boolean;
  manual: boolean;
  minDelayMs: number;
  maxDelayMs: number;
  callerName: string;
}

async function processFollowUps(
  supabase: any,
  creds: any,
  followUps: any[],
  opts: ProcessOptions,
) {
  let sent = 0;
  const errors: string[] = [];
  const results: any[] = [];
  let isFirst = true;

  const pickDelay = () => {
    if (opts.maxDelayMs <= opts.minDelayMs) return opts.minDelayMs;
    return Math.floor(opts.minDelayMs + Math.random() * (opts.maxDelayMs - opts.minDelayMs));
  };

  const concluidoPor = opts.manual
    ? `MANUAL (${opts.callerName})`
    : 'SISTEMA (automático)';
  const descBase = opts.manual ? 'manualmente' : 'automaticamente';

  for (const fu of followUps) {
    if (!(await unidadeOperacional(supabase, fu.unidade_id))) continue;
    // Recheck the persisted route before mutation/claim, including background and health-check retries.
    if (fuComercialNoGrupo(await lerUnidadesFuGrupo(supabase), fu.unidade_id, fu.tipo)) continue;
    const lead = fu.leads;
    if (lead && lead.unidade_id !== fu.unidade_id) continue;
    if (!lead) {
      await supabase.from('follow_ups')
        .update({ status: 'cancelado', cancelado_motivo: 'lead_inexistente', updated_at: new Date().toISOString() })
        .eq('id', fu.id);
      continue;
    }
    if (lead.pausado_fu === true) {
      console.log(`[fu] lead com FU pausado, mantendo pendente`);
      continue;
    }
    const isPostMatricula = fu.tipo === 'M+7' || fu.tipo === 'M+30';

    if (isPostMatricula) {
      if (!lead.ativo || !lead.is_matriculado) {
        await supabase.from('follow_ups')
          .update({ status: 'cancelado', cancelado_motivo: 'lead_inelegivel', updated_at: new Date().toISOString() })
          .eq('id', fu.id);
        continue;
      }
    } else {
      if (!lead.ativo || lead.is_matriculado || lead.status_funil === 'convertido' || lead.status_funil === 'perdido') {
        await supabase.from('follow_ups')
          .update({ status: 'cancelado', cancelado_motivo: 'lead_inelegivel', updated_at: new Date().toISOString() })
          .eq('id', fu.id);
        continue;
      }
    }

    // GUARD REAGENDAMENTO: nunca enviar FU comercial se a experimental foi
    // reagendada (aula futura/hoje ainda por acontecer, ou aula posterior à
    // data de referência do FU). Novos FUs são gerados no comparecimento.
    if (!isPostMatricula && lead.data_aula_experimental) {
      const hojeBrt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
      const aula = String(lead.data_aula_experimental).slice(0, 10);
      const ref = fu.data_referencia
        ? new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(fu.data_referencia as string))
        : null;
      const aulaFutura = aula >= hojeBrt;
      const aulaPosteriorAoRef = ref ? aula > ref : false;
      if (aulaFutura || aulaPosteriorAoRef) {
        console.log(`[fu] reagendado, cancelando ${fu.tipo} de ${lead.nome} (aula ${aula}, ref ${ref})`);
        await supabase.from('follow_ups')
          .update({
            status: 'cancelado',
            cancelado_motivo: 'reagendado',
            concluido_em: new Date().toISOString(),
            concluido_por: 'SISTEMA (reagendado)',
            updated_at: new Date().toISOString(),
          })
          .eq('id', fu.id);
        continue;
      }
    }
    if (!lead.telefone) {
      await logEnvio(supabase, { funcao: FUNC, tipo_destino: 'lead', unidade_id: fu.unidade_id, sucesso: false, motivo_skip: 'sem_telefone', canal: 'comercial' });
      errors.push(`Sem telefone: ${lead.nome}`);
      continue;
    }

    const tmpl = TEMPLATES[fu.tipo];
    if (!tmpl) continue;

    const message = tmpl(firstName(lead.nome));
    const phone = normalizePhone(lead.telefone);

    if (isPostMatricula) {
      try {
        const transition = await evaluateTransition(supabase, {familia:'R02',etapa:fu.tipo,lead_id:lead.id,unidade_id:fu.unidade_id,legado_id:fu.id,referencia:fu.data_referencia}, !opts.dryRun);
        if (transition.suprimir) {
          results.push({tipo:fu.tipo,lead:lead.nome,status:'suprimido_transicao',motivo:transition.motivo});
          continue; // Preserve pending status, deadline, completion and all historical results.
        }
      } catch {
        errors.push('Decisão de transição indisponível; contato M+ mantido pendente');
        continue; // Never send redundantly when the protected server decision is unavailable.
      }
    }

    if (opts.dryRun) {
      results.push({ tipo: fu.tipo, lead: lead.nome, phone, preview: message });
      continue;
    }

    // Sleep entre envios (aleatório em modo manual, fixo em automático).
    // Nunca aplica antes do primeiro envio.
    if (!isFirst) {
      const d = pickDelay();
      await sleep(d);
    }
    isFirst = false;

    const exists = await phoneExists(creds, phone);
    if (exists === false) {
      await logEnvio(supabase, { funcao: FUNC, destino: phone, tipo_destino: 'lead', unidade_id: fu.unidade_id, sucesso: false, motivo_skip: 'phone_nao_existe', canal: 'comercial' });
      await supabase.from('follow_ups')
        .update({ status: 'cancelado', cancelado_motivo: 'phone_invalido', updated_at: new Date().toISOString() })
        .eq('id', fu.id);
      errors.push(`Telefone sem WhatsApp: ${lead.nome}`);
      continue;
    }

    if (fuComercialNoGrupo(await lerUnidadesFuGrupo(supabase), fu.unidade_id, fu.tipo)) continue;

    // Claim atômico — impede envio duplicado mesmo com execuções concorrentes
    const { data: claimed, error: claimErr } = await supabase
      .from('follow_ups')
      .update({ status: 'enviando', updated_at: new Date().toISOString() })
      .eq('id', fu.id)
      .eq('status', 'pendente')
      .select('id');
    if (claimErr || !claimed || claimed.length === 0) {
      results.push({ tipo: fu.tipo, lead: lead.nome, status: 'skipped_already_claimed' });
      continue;
    }

    try {
      const chave = buildIdempotencyKey([FUNC, fu.id, lead.id, fu.tipo, fu.data_prevista, phone]);
      const r = await controlledSend(supabase, { lead_id: lead.id, unidade_id: fu.unidade_id, chave, fluxo: isPostMatricula ? 'recepcao_legado' : 'comercial_d', objetivo: isPostMatricula ? 'experiencia' : 'conversao', tipo_fu: fu.tipo, setor: isPostMatricula ? 'recepcao' : 'comercial', canal: 'whatsapp', prioridade: isPostMatricula ? 3 : 4, nao_urgente: true, responsavel: opts.callerName, prazo_original: fu.data_prevista }, () => sendTextIdempotent(supabase, creds, phone, message, { chave, funcao: FUNC }));
      if (r.deferred) {
        await supabase.from('follow_ups').update({ status: 'pendente' }).eq('id',fu.id).eq('status','enviando');
        results.push({ tipo: fu.tipo, lead: lead.nome, status: 'adiado', motivo: r.body.motivo });
        continue;
      }
      if (r.skipped) {
        await supabase.from('follow_ups').update({ status: 'concluido', concluido_em: new Date().toISOString(), concluido_por: 'SISTEMA (duplicidade bloqueada)', updated_at: new Date().toISOString() }).eq('id', fu.id);
        results.push({ tipo: fu.tipo, lead: lead.nome, status: 'skipped_idempotency' });
        continue;
      }
      if (r.ok) {
        sent++;
        const nowIso = new Date().toISOString();
        await supabase
          .from('follow_ups')
          .update({ status: 'concluido', concluido_em: nowIso, concluido_por: concluidoPor, updated_at: nowIso })
          .eq('id', fu.id);
        await supabase.from('interacoes').insert({
          lead_id: lead.id,
          unidade_id: fu.unidade_id,
          tipo: 'whatsapp',
          descricao: `Follow-up ${fu.tipo} enviado ${descBase} via WhatsApp`,
          data_interacao: nowIso,
          atendido_por: opts.manual ? opts.callerName : 'SISTEMA',
        });
        await logEnvio(supabase, { funcao: FUNC, destino: phone, tipo_destino: 'lead', unidade_id: fu.unidade_id, sucesso: true, zapi_status_code: r.status, canal: 'comercial' });
        results.push({ tipo: fu.tipo, lead: lead.nome, status: 'sent' });
      } else {
        await supabase.from('follow_ups').update({ status: 'pendente', updated_at: new Date().toISOString() }).eq('id', fu.id).eq('status', 'enviando');
        await logEnvio(supabase, { funcao: FUNC, destino: phone, tipo_destino: 'lead', unidade_id: fu.unidade_id, sucesso: false, zapi_status_code: r.status, erro_msg: JSON.stringify(r.body).slice(0, 500), canal: 'comercial' });
        errors.push(`Z-API ${r.status}: ${fu.tipo} ${lead.nome}`);
      }
    } catch (e: any) {
      await supabase.from('follow_ups').update({ status: 'pendente', updated_at: new Date().toISOString() }).eq('id', fu.id).eq('status', 'enviando');
      await logEnvio(supabase, { funcao: FUNC, destino: phone, tipo_destino: 'lead', unidade_id: fu.unidade_id, sucesso: false, erro_msg: e?.message ?? String(e), canal: 'comercial' });
      errors.push(`Erro envio: ${fu.tipo} ${lead.nome} - ${e?.message ?? e}`);
    }
  }

  if (opts.manual) {
    await logEnvio(supabase, {
      funcao: FUNC,
      tipo_destino: 'interno',
      sucesso: true,
      motivo_skip: 'manual_run_finished',
      canal: 'comercial',
      erro_msg: `enviados=${sent} erros=${errors.length} por=${opts.callerName}`,
    });
  }

  return { sent, errors, results };
}
