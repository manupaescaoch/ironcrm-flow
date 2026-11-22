import { UNIDADES_DIRETAS_OS, pedidoDireto, respostaDiretaV2, erroDireto } from './acompanhamentoDireto.ts';
import { LEITOR_OS } from './acompanhamentoOSContrato.ts';

declare const Deno: { env: { get(name: string): string | undefined } };
export const SECRET_SERVICO_OS = 'EVO_OS_SERVICE_API_KEY';
export const ABAS_SERVICO_OS = ['renovacoes', 'frequencia', 'treinos', 'aniversariantes'] as const;
export type AbaServicoOS = typeof ABAS_SERVICO_OS[number];
export type ConsultaServicoOS = {
  unidadeCRM: string; aba: AbaServicoOS; cursor?: string | null; limite?: number;
  dias?: number; inicio?: string; fim?: string;
};
const cobertura = {
  renovacoes: 'contratos_ativos_status_1_4_5', frequencia: 'acessos_fisicos_janela_retida',
  treinos: 'nova_versao_abc', aniversariantes: 'ativos_oficiais_abc',
} as const;
const fontes = { renovacoes: 'E3', frequencia: 'E5', treinos: 'E1', aniversariantes: 'E2' } as const;
const motivos = new Set(['cobertura_ativos_insuficiente', 'cobertura_insuficiente', 'envelope_invalido', 'leitor_individual_nao_disponivel', 'leitor_nao_homologado']);
const obj = (v: unknown): Record<string, unknown> => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('resposta_invalida');
  return v as Record<string, unknown>;
};
function validarPagina(v: unknown, cursor: string | null, limite: number) {
  const p = obj(v);
  if (p.status === 'indisponivel') return;
  if (!Array.isArray(p.itens) || p.itens.length > limite || !Number.isSafeInteger(p.total) || Number(p.total) < p.itens.length) throw new Error('resposta_invalida');
  const prox = p.proximo_cursor;
  if (prox !== null && (typeof prox !== 'string' || !/^\d+$/.test(prox) || Number(prox) > 100000 || Number(prox) <= Number(cursor ?? 0))) throw new Error('resposta_invalida');
}
/** Separate from the signed-in v2 adapter: service frequency is an individual top-level list. */
function respostaServico(raw: unknown, q: ConsultaServicoOS, unit: string) {
  const r = obj(raw), cursor = q.cursor ?? null, limite = q.limite ?? 100;
  if (r.autenticacao !== 'servico' || r.escopo_cobertura !== cobertura[q.aba] || r.fonte !== fontes[q.aba]) throw new Error('resposta_invalida');
  if (r.status !== 'indisponivel') {
    if (q.aba === 'treinos') { validarPagina(r.vencidos, cursor, limite); validarPagina(r.a_vencer, cursor, limite); }
    else { validarPagina(r, cursor, limite); if (q.aba === 'frequencia' && r.sem_checkin != null) validarPagina(r.sem_checkin, cursor, limite); }
  }
  const normal = respostaDiretaV2(q.aba === 'frequencia' && r.status !== 'indisponivel' ? { ...r, acompanhamento: r } : r, q.aba, unit, cursor, q.dias);
  const meta = { autenticacao: 'servico' as const, escopoCobertura: cobertura[q.aba], fonte: fontes[q.aba],
    coletadoEm: typeof r.coletado_em === 'string' && Number.isFinite(Date.parse(r.coletado_em)) ? r.coletado_em : null };
  if (normal.estado === 'indisponivel') return { ...normal, ...meta, motivo: typeof r.motivo === 'string' && motivos.has(r.motivo) ? r.motivo : 'sem_cobertura' };
  if (q.aba === 'frequencia' && 'acompanhamento' in normal) {
    return { estado: 'ok' as const, ...meta, aba: q.aba, unit_id: unit, respondidoEm: normal.respondidoEm,
      parcial: r.status === 'parcial', dias: normal.dias, atualizado_em: normal.atualizado_em,
      referencia: typeof r.referencia === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.referencia) ? r.referencia : null,
      acompanhamento: normal.acompanhamento };
  }
  return { ...normal, ...meta };
}

/** No endpoint, cron registration, credential parameter or fallback to a user session. */
export function criarLeitorServicoOS(deps: {
  getEnv?: (name: string) => string | undefined; fetcher?: typeof fetch;
} = {}) {
  const getEnv = deps.getEnv ?? ((name: string) => typeof Deno === 'undefined' ? undefined : Deno.env.get(name));
  const fetcher = deps.fetcher ?? fetch;
  return async (q: ConsultaServicoOS) => {
    if ('document' in globalThis) return { estado: 'bloqueado' as const, motivo: 'somente_servidor' };
    let chave: string | undefined;
    try { chave = getEnv(SECRET_SERVICO_OS); } catch { return { estado: 'bloqueado' as const, motivo: 'configuracao_indisponivel' }; }
    if (!chave) return { estado: 'bloqueado' as const, motivo: 'secret_servico_pendente' };
    if (!/^[A-Za-z0-9_-]{64,512}$/.test(chave)) return { estado: 'bloqueado' as const, motivo: 'configuracao_invalida' };
    let unit: string, body: string;
    try {
      if (!q || Object.keys(q).some(k => !['unidadeCRM', 'aba', 'cursor', 'limite', 'dias', 'inicio', 'fim'].includes(k))) throw new Error('pedido_invalido');
      unit = UNIDADES_DIRETAS_OS[q.unidadeCRM];
      if (!unit || !(ABAS_SERVICO_OS as readonly string[]).includes(q.aba)) throw new Error('pedido_invalido');
      const { crm_user_ref: _ref, ...pedido } = pedidoDireto(q.aba, unit, 'crm_service', q.cursor ?? null, q.limite ?? 100, q.dias, q.inicio, q.fim);
      body = JSON.stringify(pedido);
    } catch { return { estado: 'bloqueado' as const, motivo: 'consulta_nao_autorizada' }; }
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetcher(LEITOR_OS, { method: 'POST', redirect: 'error', signal: controller.signal,
        headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json', 'x-crm-auth-mode': 'service' }, body });
      if (response.status !== 200) {
        await response.body?.cancel();
        return erroDireto(response.status, response.headers.get('retry-after')).corpo;
      }
      const reader = response.body?.getReader();
      if (!reader) throw new Error('resposta_invalida');
      let size = 0, text = ''; const decoder = new TextDecoder('utf-8', { fatal: true });
      while (true) {
        const part = await reader.read(); if (part.done) break;
        size += part.value.length;
        if (size > 1024 * 1024) { await reader.cancel(); throw new Error('resposta_excessiva'); }
        text += decoder.decode(part.value, { stream: true });
      }
      return respostaServico(JSON.parse(text + decoder.decode()), q, unit);
    } catch { return { estado: 'indisponivel' as const, motivo: controller.signal.aborted ? 'tempo_limite' : 'falha_leitura' }; }
    finally { clearTimeout(timer); }
  };
}

/** Twelve read-only cases; executing this is an explicit action, never secret-triggered. */
export const CONSULTAS_HOMOLOGACAO_SERVICO: readonly ConsultaServicoOS[] = Object.keys(UNIDADES_DIRETAS_OS).flatMap(unidadeCRM =>
  ABAS_SERVICO_OS.map(aba => ({ unidadeCRM, aba, limite: 100, ...(['renovacoes', 'frequencia', 'treinos'].includes(aba) ? { dias: 30 } : {}) })));