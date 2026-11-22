import { z } from 'zod';
import { abasAcompanhamento } from './acompanhamentoAlunosTeste';
import { leitoresPorAba, metadadosLeitura, unidadeOSDoCatalogo, type VinculoUnidadeOS } from './acompanhamentoAlunosContrato';
import { criarConsumidorDireto, type FiltrosDiretos } from './acompanhamentoAlunosDireto';
import { supabase } from '@/integrations/supabase/client';
import { criarCacheLeitura } from './acompanhamentoCache';

export type AbaAcompanhamento = typeof abasAcompanhamento[number]['id'];
export type LeitorOS = 'E1' | 'E2' | 'E3' | 'E4' | 'E5';
export type EscopoLeitura = { usuarioId: string; unidadeId: string };
export type PedidoLeitura = EscopoLeitura & { aba: AbaAcompanhamento; cursor: string | null } & FiltrosDiretos;

// Presentation cells remain CRM-only; `fonte` follows the documented logical OS v2 envelope.
// A future server reader must verify delegated authorization and compose the existing readers.
const envelope = z.object({
  unidadeId: z.string().min(1),
  aba: z.enum(['central', 'renovacoes', 'frequencia', 'treinos', 'vencidos', 'aniversariantes', 'experiencia', 'comercial', 'operacao']),
  leitor: z.enum(['E1', 'E2', 'E3', 'E4', 'E5']),
  fonte: metadadosLeitura,
  atualizadoEm: z.string().datetime({ offset: true }).nullable(),
  parcial: z.boolean(),
  indicadores: z.record(z.union([z.number().finite(), z.string().max(200), z.null()])),
  registros: z.array(z.object({ id: z.string().min(1), celulas: z.array(z.string().max(2000).nullable()) }).strict()),
  proximoCursor: z.string().min(1).max(4096).nullable(),
}).strict();

export type PaginaAcompanhamento = z.infer<typeof envelope>;
export type PaginaVisual = Pick<PaginaAcompanhamento, 'atualizadoEm' | 'parcial' | 'indicadores' | 'registros' | 'proximoCursor'> & {
  detalhes?: { titulo: string; colunas: string[]; registros: PaginaAcompanhamento['registros'] }[];
  /** Structured "operacao" reply; values stay null when EVO OS does not publish them. */
  horario?: { itens: { dia: number; hora: number; entradas: number | null; media: number | null; ocorrencias: number | null }[]; totalEntradas: number | null; diasEsperados: number | null; diasCobertos: number | null; datasCobertas?: string[] | null };
};
export type ResultadoLeitura =
  | { estado: 'ok'; pagina: PaginaVisual }
  | { estado: 'indisponivel' | 'sem_acesso' | 'erro'; motivo: 'delegacao_pendente' | 'sem_cobertura' | 'autorizacao' | 'resposta_invalida' | 'falha_leitura' | 'periodo_nao_fechado' };

// No tokens, endpoints, privilege decisions or browser-supplied delegation assertions.
// The configured transport must call a caller-authenticated CRM server reader, never OS directly.
export type TransporteLeitura = (pedido: PedidoLeitura, signal: AbortSignal) => Promise<unknown>;
export type CoberturaLeitura = Partial<Record<AbaAcompanhamento, LeitorOS>>;

export function normalizarPagina(valor: unknown, pedido: PedidoLeitura, leitor: LeitorOS, catalogo: readonly VinculoUnidadeOS[] = []): PaginaAcompanhamento | null {
  const parsed = envelope.safeParse(valor);
  if (!parsed.success) return null;
  const pagina = parsed.data;
  const aba = abasAcompanhamento.find(item => item.id === pedido.aba);
  if (!aba || pagina.unidadeId !== pedido.unidadeId || pagina.aba !== pedido.aba || pagina.leitor !== leitor) return null;
  if (!(leitoresPorAba[pedido.aba] as readonly string[]).includes(leitor)) return null;
  const fonte = pagina.fonte;
  const unidadeOS = unidadeOSDoCatalogo(pedido.unidadeId, catalogo);
  // Presentation scope is CRM; source coverage is OS. Even equal UUIDs need an explicit pair.
  if (!unidadeOS || fonte.resource !== pedido.aba || fonte.coverage.authorized_unit_ids.length !== 1 || fonte.coverage.authorized_unit_ids[0] !== unidadeOS ||
    (fonte.status !== 'unavailable' && !fonte.coverage.covered_unit_ids.includes(unidadeOS)) ||
    pagina.atualizadoEm !== fonte.updated_at || pagina.parcial !== (fonte.status !== 'available') ||
    pagina.proximoCursor !== fonte.pagination.next_cursor || pagina.registros.length > fonte.pagination.limit ||
    (fonte.pagination.total !== null && fonte.pagination.total < pagina.registros.length) ||
    (fonte.status === 'unavailable' && pagina.registros.length > 0)) return null;
  if (new Set(pagina.registros.map(item => item.id)).size !== pagina.registros.length) return null;
  if (pagina.registros.some(item => item.celulas.length !== aba.colunas.length)) return null;
  if (Object.keys(pagina.indicadores).some(key => !aba.indicadores.some(label => label === key))) return null;
  if (pagina.proximoCursor !== null && pagina.proximoCursor === pedido.cursor) return null;
  // Omitted metrics mean unavailable, not zero; no totals inferred from a page of rows.
  return { ...pagina, indicadores: Object.fromEntries(aba.indicadores.map(key => [key,
    fonte.stale || !fonte.coverage.complete || fonte.status !== 'available' ? null : pagina.indicadores[key] ?? null])) };
}

export function criarLeituraAcompanhamento(cobertura: Readonly<CoberturaLeitura>, transporte?: TransporteLeitura, catalogo: readonly VinculoUnidadeOS[] = []) {
  const coberturaConfirmada = { ...cobertura };
  const vinculos = catalogo.map(v => ({ ...v }));
  return async (pedido: PedidoLeitura, signal: AbortSignal): Promise<ResultadoLeitura> => {
    if (!pedido.usuarioId || !pedido.unidadeId) return { estado: 'sem_acesso', motivo: 'autorizacao' };
    if (!transporte) return { estado: 'indisponivel', motivo: 'delegacao_pendente' };
    const leitor = coberturaConfirmada[pedido.aba];
    // E0 has no verified Setúbal mapping/homologation and cannot enter this catalog.
    if (!leitor || !['E1', 'E2', 'E3', 'E4', 'E5'].includes(leitor)) return { estado: 'indisponivel', motivo: 'sem_cobertura' };
    try {
      if (signal.aborted) return { estado: 'erro', motivo: 'falha_leitura' };
      const valor = await transporte(pedido, signal);
      if (signal.aborted) return { estado: 'erro', motivo: 'falha_leitura' };
      const pagina = normalizarPagina(valor, pedido, leitor, vinculos);
      if (!pagina) return { estado: 'erro', motivo: 'resposta_invalida' };
      if (pagina.fonte.status === 'unavailable') return { estado: 'indisponivel', motivo: 'sem_cobertura' };
      return { estado: 'ok', pagina };
    } catch {
      // Never expose raw errors that may contain URLs, tokens or student payloads.
      return { estado: 'erro', motivo: 'falha_leitura' };
    }
  };
}

// CRM authenticates and signs on the server; its default-off switch remains authoritative.
const consultarAcompanhamento = criarConsumidorDireto(async (body, signal) => {
  const { data, error } = await supabase.functions.invoke('acompanhamento-oauth', { body, signal });
  if (body.aba === 'operacao') {
    console.info('[frequencia-horario] consulta', { inicio: body.inicio, fim: body.fim, status: error?.context instanceof Response ? error.context.status : error ? 'erro' : 200 });
    if (error?.context instanceof Response) {
      const respostaErro = await error.context.clone().json().catch(() => null);
      if (respostaErro?.motivo === 'dias_ainda_nao_fechados' || respostaErro?.reason_code === 'dias_ainda_nao_fechados' || respostaErro?.error === 'dias_ainda_nao_fechados') return { estado: 'erro', motivo: 'dias_ainda_nao_fechados' };
    }
  }
  if (error) {
    const context = error.context;
    if (context instanceof Response) {
      if (context.status === 401 || context.status === 403) return { estado: 'sem_acesso' };
      if (context.status === 409) return { estado: 'indisponivel' };
      if (context.status === 503) return { estado: 'indisponivel' };
    }
    throw new Error('leitura_recusada');
  }
  return data;
});

const cacheLeitura = criarCacheLeitura<PedidoLeitura, ResultadoLeitura>(consultarAcompanhamento,
  p => JSON.stringify([p.aba, p.cursor, p.dias ?? null, p.inicio ?? null, p.fim ?? null, p.grupo ?? null]),
  r => r.estado === 'ok');
supabase.auth.onAuthStateChange((evento) => {
  if (evento === 'SIGNED_OUT' || evento === 'USER_UPDATED' || evento === 'PASSWORD_RECOVERY') cacheLeitura.limpar();
});
export const lerAcompanhamento = cacheLeitura.ler;