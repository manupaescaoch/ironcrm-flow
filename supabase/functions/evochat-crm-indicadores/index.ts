// EVO Intelligence — indicadores comerciais e cruzamento de leads para o EVO Chat.
// Somente leitura. Autenticação: header x-evo-token = secret EVO_CHAT_CRM_TOKEN (exclusivo).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders as sdkCors } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { safeEqual } from '../_shared/telegram.ts';
import { calcularIndicadores, DEFINICOES, MATURACAO_COORTE_DIAS, type DadosIndicadores } from './indicadores.ts';
import { cruzarItem, resumoCruzamento, MAX_ITENS, type BaseCruzamento, type LeadCrm, type InteracaoCrm, type FollowupCrm } from './cruzamento.ts';
import { PeriodoInvalido, resolverPeriodo, addDays, type Periodo } from './periodo.ts';
import { canonicalPhone } from './telefone.ts';
import { CHAVES, UNIDADES, type UnidadeChave } from './unidades.ts';
import { permitir } from './limites.ts';
import { comRegistro } from './registro.ts';
import type { AttendanceEvidence } from '../_shared/comercialRegras.ts';

const headers = { ...sdkCors, 'Access-Control-Allow-Headers': `${sdkCors['Access-Control-Allow-Headers']}, x-evo-token`, 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (body: unknown, status = 200, extra: Record<string, string> = {}) => Response.json(body, { status, headers: { ...headers, ...extra } });
const PAGE = 1000;
const VERSAO = '1';

const dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const RecorteSchema = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('dia'), data: dia.optional() }).strict(),
  z.object({ tipo: z.literal('ultimos_7_dias') }).strict(),
  z.object({ tipo: z.literal('ultimos_30_dias') }).strict(),
  z.object({ tipo: z.literal('mes_atual') }).strict(),
  z.object({ tipo: z.literal('personalizado'), inicio: dia, fim: dia }).strict(),
]);
const Corte = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const IndicadoresSchema = z.object({
  modo: z.literal('indicadores'),
  unidade: z.enum(['madalena', 'boa_viagem', 'setubal', 'rede']),
  recorte: RecorteSchema,
  corte: Corte.optional(),
}).strict();
const ItemSchema = z.object({
  evochat_lead_id: z.string().trim().min(1).max(100).optional(),
  crm_lead_id: z.string().uuid().optional(),
  telefone: z.string().trim().min(8).max(30).optional(),
  unidade: z.enum(['madalena', 'boa_viagem', 'setubal']).optional(),
}).strict();
const CruzamentoSchema = z.object({
  modo: z.literal('cruzamento'),
  itens: z.array(ItemSchema).min(1).max(MAX_ITENS),
  incluir_historico: z.boolean().optional(),
}).strict();
const BodySchema = z.discriminatedUnion('modo', [IndicadoresSchema, CruzamentoSchema]);

const log = (o: Record<string, unknown>) => console.log(JSON.stringify({ fn: 'evochat-crm-indicadores', ...o }));
const chunk = <T,>(a: T[], n: number) => { const o: T[][] = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };

async function hashToken(t: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return Array.from(new Uint8Array(b)).slice(0, 8).map((x) => x.toString(16).padStart(2, '0')).join('');
}

export async function handle(req: Request, admin: any, now = new Date(), secret = Deno.env.get('EVO_CHAT_CRM_TOKEN')) {
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  const t0 = Date.now();
  if (!secret || secret.length < 16) { log({ evento: 'acesso_nao_configurado' }); return json({ error: 'acesso_nao_configurado' }, 503); }
  const token = req.headers.get('x-evo-token');
  if (!token || !safeEqual(token, secret)) { log({ evento: 'nao_autorizado', status: 401 }); return json({ error: 'unauthorized' }, 401); }
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  const lim = permitir(await hashToken(token), now.getTime());
  if (!lim.ok) { log({ evento: 'limite_excedido', status: 429 }); return json({ error: 'muitas_requisicoes', retry_after_s: lim.retry_after_s }, 429, { 'Retry-After': String(lim.retry_after_s) }); }

  let raw: unknown;
  try { raw = await req.json(); } catch { return json({ error: 'json_invalido' }, 400); }
  const parsed = BodySchema.safeParse(raw);
  if (!parsed.success) return json({ error: 'parametros_invalidos', detalhes: parsed.error.issues.map((i) => ({ campo: i.path.join('.'), erro: i.message })) }, 400);
  const body = parsed.data;

  try {
    const units = await verificarUnidades(admin);
    if (body.modo === 'indicadores') {
      let periodo: Periodo;
      try { periodo = resolverPeriodo(body.recorte, body.corte ?? null, now); } catch (e) {
        if (e instanceof PeriodoInvalido) return json({ error: 'periodo_invalido', detalhes: e.message }, 400);
        throw e;
      }
      const chaves: UnidadeChave[] = body.unidade === 'rede' ? CHAVES : [body.unidade];
      const dados = await carregarIndicadores(admin, periodo, chaves.map((k) => UNIDADES[k]), units, now);
      const unidades: Record<string, unknown> = {};
      for (const k of chaves) unidades[k] = { unidade: { chave: k, id: UNIDADES[k], nome: units.get(UNIDADES[k]) }, ...calcularIndicadores(dados, [UNIDADES[k]]) };
      const out = {
        api: 'evochat-crm-indicadores', versao: VERSAO, modo: 'indicadores', gerado_em: now.toISOString(), fuso_horario: 'America/Recife',
        periodo, unidades,
        rede: body.unidade === 'rede' ? { unidades_incluidas: CHAVES, ...calcularIndicadores(dados, CHAVES.map((k) => UNIDADES[k])) } : undefined,
        definicoes: DEFINICOES,
        limitacoes: limitacoes(periodo),
      };
      log({ evento: 'ok', modo: 'indicadores', unidade: body.unidade, recorte: periodo.tipo, dias: periodo.dias, corte: !!periodo.corte, ms: Date.now() - t0 });
      return json(out);
    }
    const base = await carregarCruzamento(admin, body.itens);
    const resultados = body.itens.map((it, i) => cruzarItem(it, i, base, now, body.incluir_historico !== false));
    log({ evento: 'ok', modo: 'cruzamento', itens: body.itens.length, ms: Date.now() - t0 });
    return json({
      api: 'evochat-crm-indicadores', versao: VERSAO, modo: 'cruzamento', gerado_em: now.toISOString(), fuso_horario: 'America/Recife',
      resumo: resumoCruzamento(resultados), resultados,
      definicoes: {
        identificadores: 'evochat_lead_id é o ID do lead no EVO Chat (só devolvido, nunca gravado). crm_lead_id é o ID do lead no CRM.',
        pendente_validacao: 'true em qualquer conflito, ausência ou múltiplos candidatos. Só confirmado_por_id e telefone_unico vêm sem pendência.',
        telefone: 'Normalizado pela mesma regra do banco (canonical_phone). Usado como correspondência auxiliar.',
        historico_experimentais: 'Estados pelas mesmas regras de presença do resumo comercial; datas atuais divergentes do lead levam a revisão.',
        privacidade: 'Nome, telefone, e-mail e observações não são retornados.',
      },
    });
  } catch (e) {
    log({ evento: 'erro', status: 500, tipo: e instanceof Error ? e.name : 'desconhecido' });
    return json({ error: 'nao_foi_possivel_consultar' }, 500);
  }
}

async function verificarUnidades(admin: any) {
  const { data, error } = await admin.from('unidades').select('id,nome');
  if (error) throw error;
  const units = new Map<string, string>((data ?? []).map((u: any) => [u.id, u.nome]));
  for (const k of CHAVES) if (!units.has(UNIDADES[k])) throw new Error(`unidade ${k} ausente`);
  return units;
}

async function loadAll<T = any>(build: () => any): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await build().order('id').range(from, from + PAGE - 1);
    if (error) throw error;
    out.push(...(data ?? []));
    if ((data?.length ?? 0) < PAGE) break;
  }
  return out;
}
async function count(build: () => any): Promise<number> {
  const { count, error } = await build(); if (error) throw error; return count ?? 0;
}

async function carregarIndicadores(admin: any, p: Periodo, ids: string[], units: Map<string, string>, now: Date): Promise<DadosIndicadores> {
  const [leads, agendamentos, eventos, evidencias, matriculas, followups, metas] = await Promise.all([
    loadAll(() => admin.from('leads').select('id,unidade_id,telefone_normalizado,origem,ativo,is_matriculado,created_at,updated_at')),
    loadAll(() => admin.from('interacoes').select('id,unidade_id,created_at').eq('agendou_experimental', true).in('unidade_id', ids).gte('created_at', p.inicio_ts).lt('created_at', p.fim_ts)),
    loadAll(() => admin.from('interacoes').select('id,lead_id,unidade_id,agendou_experimental,data_experimental,hora_experimental,compareceu,cancelado,reagendou,leads(data_aula_experimental)').eq('agendou_experimental', true).gte('data_experimental', p.inicio).lt('data_experimental', p.fim_exclusivo)),
    loadAll<AttendanceEvidence>(() => admin.from('experimental_presenca_telegram').select('id,interacao_id,lead_id,unidade_id,data_aula,hora_aula,status,resultado,respondido_em').gte('data_aula', p.inicio).lt('data_aula', p.fim_exclusivo)),
    loadAll(() => admin.from('interacoes').select('id,lead_id,unidade_id,data_fechamento,valor_plano,plano_escolhido').eq('fechou_matricula', true).in('unidade_id', ids).gte('data_fechamento', p.inicio).lt('data_fechamento', p.fim_exclusivo)),
    loadAll(() => admin.from('follow_ups').select('id,unidade_id,tipo,status').like('tipo', 'D+%').in('unidade_id', ids).gte('data_prevista', p.inicio_ts).lt('data_prevista', p.fim_ts)),
    loadAll(() => admin.from('gestao_metas').select('id,unidade_id,alunos_ativos_manual,updated_at').in('unidade_id', ids)),
  ]);
  // experimentais e confirmações de presença dos leads matriculados no período (qualquer data)
  const leadIdsMat = [...new Set(matriculas.map((m: any) => m.lead_id).filter(Boolean))] as string[];
  const experimentaisDosMatriculados: any[] = [];
  for (const part of chunk(leadIdsMat, 200)) experimentaisDosMatriculados.push(...await loadAll(() => admin.from('interacoes').select('id,lead_id,unidade_id,data_experimental,compareceu,cancelado').eq('agendou_experimental', true).in('lead_id', part)));
  const presencasConfirmadas = new Set<string>();
  for (const part of chunk(experimentaisDosMatriculados.map((e) => e.id), 200)) {
    const rows = await loadAll(() => admin.from('experimental_presenca_telegram').select('id,interacao_id').eq('status', 'respondido').eq('resultado', 'compareceu').in('interacao_id', part));
    for (const r of rows) presencasConfirmadas.add(r.interacao_id);
  }
  // coorte: leads do período com maturação completa
  const corteMat = now.getTime() - MATURACAO_COORTE_DIAS * 86400000;
  const coorteIds = leads.filter((l: any) => ids.includes(l.unidade_id) && Date.parse(l.created_at) >= Date.parse(p.inicio_ts) && Date.parse(l.created_at) < Date.parse(p.fim_ts) && Date.parse(l.created_at) <= corteMat).map((l: any) => l.id);
  const coorteInteracoes: any[] = [];
  for (const part of chunk(coorteIds, 200)) coorteInteracoes.push(...await loadAll(() => admin.from('interacoes').select('id,lead_id,unidade_id,created_at,agendou_experimental,compareceu,fechou_matricula,data_fechamento').in('lead_id', part)));

  const followupsAtrasados = new Map<string, number>();
  const matriculasSemDataHistorico = new Map<string, number>();
  const interacoesSemLead = new Map<string, number>();
  const ultimaInteracao = new Map<string, string | null>();
  await Promise.all(ids.map(async (id) => {
    const [atr, semData, semLead, ult] = await Promise.all([
      count(() => admin.from('follow_ups').select('id', { count: 'exact', head: true }).eq('unidade_id', id).like('tipo', 'D+%').in('status', ['pendente', 'enviando']).lt('data_prevista', now.toISOString())),
      count(() => admin.from('interacoes').select('id', { count: 'exact', head: true }).eq('unidade_id', id).eq('fechou_matricula', true).is('data_fechamento', null)),
      count(() => admin.from('interacoes').select('id', { count: 'exact', head: true }).eq('unidade_id', id).is('lead_id', null)),
      admin.from('interacoes').select('created_at').eq('unidade_id', id).order('created_at', { ascending: false }).limit(1),
    ]);
    if (ult.error) throw ult.error;
    followupsAtrasados.set(id, atr); matriculasSemDataHistorico.set(id, semData); interacoesSemLead.set(id, semLead);
    ultimaInteracao.set(id, ult.data?.[0]?.created_at ?? null);
  }));
  return {
    periodo: p, agora: now, unidadesConhecidas: new Set(units.keys()),
    leads, agendamentos, eventos, evidencias, matriculas, experimentaisDosMatriculados, presencasConfirmadas,
    followups, followupsAtrasados, metas, matriculasSemDataHistorico, interacoesSemLead, ultimaInteracao, coorteInteracoes,
  };
}

async function carregarCruzamento(admin: any, itens: z.infer<typeof ItemSchema>[]): Promise<BaseCruzamento> {
  const ids = [...new Set(itens.map((i) => i.crm_lead_id).filter(Boolean))] as string[];
  const tels = [...new Set(itens.map((i) => canonicalPhone(i.telefone ?? null)).filter(Boolean))] as string[];
  const cols = 'id,unidade_id,telefone_normalizado,ativo,created_at,origem,status_funil,motivo_perda,data_perda,is_matriculado,data_aula_experimental';
  const leads = new Map<string, LeadCrm>();
  for (const part of chunk(ids, 200)) for (const l of await loadAll<LeadCrm>(() => admin.from('leads').select(cols).in('id', part))) leads.set(l.id, l);
  for (const part of chunk(tels, 200)) for (const l of await loadAll<LeadCrm>(() => admin.from('leads').select(cols).in('telefone_normalizado', part))) leads.set(l.id, l);
  const leadsPorTelefone = new Map<string, LeadCrm[]>();
  for (const l of leads.values()) if (l.telefone_normalizado) leadsPorTelefone.set(l.telefone_normalizado, [...(leadsPorTelefone.get(l.telefone_normalizado) ?? []), l]);
  const leadIds = [...leads.keys()];
  const interacoesPorLead = new Map<string, InteracaoCrm[]>();
  const evidenciasPorLead = new Map<string, AttendanceEvidence[]>();
  const followupsPorLead = new Map<string, FollowupCrm[]>();
  for (const part of chunk(leadIds, 200)) {
    const [ints, evs, fus] = await Promise.all([
      loadAll<InteracaoCrm>(() => admin.from('interacoes').select('id,lead_id,unidade_id,created_at,agendou_experimental,data_experimental,hora_experimental,compareceu,cancelado,reagendou,data_reagendamento,fechou_matricula,data_fechamento,valor_plano,plano_escolhido').in('lead_id', part)),
      loadAll<AttendanceEvidence>(() => admin.from('experimental_presenca_telegram').select('id,interacao_id,lead_id,unidade_id,data_aula,hora_aula,status,resultado,respondido_em').in('lead_id', part)),
      loadAll<FollowupCrm>(() => admin.from('follow_ups').select('id,lead_id,tipo,status,data_prevista,concluido_em').like('tipo', 'D+%').in('lead_id', part)),
    ]);
    for (const i of ints) if (i.lead_id) interacoesPorLead.set(i.lead_id, [...(interacoesPorLead.get(i.lead_id) ?? []), i]);
    for (const e of evs) evidenciasPorLead.set(e.lead_id, [...(evidenciasPorLead.get(e.lead_id) ?? []), e]);
    for (const f of fus) followupsPorLead.set(f.lead_id, [...(followupsPorLead.get(f.lead_id) ?? []), f]);
  }
  return { leadsPorId: leads, leadsPorTelefone, interacoesPorLead, evidenciasPorLead, followupsPorLead };
}

function limitacoes(p: Periodo) {
  const l = [
    'Matrículas usam data_fechamento, que só tem data (sem horário).',
    'Marcações de presença, cancelamento e reagendamento refletem o estado atual dos registros, não uma trilha histórica imutável.',
    'Limite de requisições aplicado por instância do servidor (melhor esforço).',
  ];
  if (p.corte) l.unshift(`Corte ${p.corte} aplicado a cadastro de leads, registro de agendamentos e follow-ups do último dia (${p.fim}) e à classificação de pendências. Matrículas do último dia entram completas, porque não têm horário.`);
  if (p.fim > addDays(p.inicio, -1) && p.tipo === 'personalizado' && p.dias > 31) l.push('Períodos longos podem levar mais tempo para responder.');
  return l;
}

if (import.meta.main) {
  const url = Deno.env.get('SUPABASE_URL'); const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  Deno.serve((req: Request) => { if (!url || !key) return json({ error: 'nao_foi_possivel_consultar' }, 500); const admin = createClient(url, key, { auth: { persistSession: false } }); return comRegistro(req, admin, (r) => handle(r, admin)); });
}
