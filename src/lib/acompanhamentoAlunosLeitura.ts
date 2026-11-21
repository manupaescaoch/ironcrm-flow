import { z } from 'zod';
import { abasAcompanhamento } from './acompanhamentoAlunosTeste';

export type AbaAcompanhamento = typeof abasAcompanhamento[number]['id'];
export type LeitorOS = 'E1' | 'E2' | 'E3' | 'E4' | 'E5';
export type EscopoLeitura = { usuarioId: string; unidadeId: string };
export type PedidoLeitura = EscopoLeitura & { aba: AbaAcompanhamento; cursor: string | null };

// Internal presentation envelope only. This is NOT the unavailable EVO OS v2 payload.
// A future server reader must authorize the caller and normalize the verified OS contract.
const envelope = z.object({
  unidadeId: z.string().min(1),
  aba: z.enum(['central', 'renovacoes', 'frequencia', 'treinos', 'vencidos', 'aniversariantes', 'experiencia', 'comercial', 'operacao']),
  leitor: z.enum(['E1', 'E2', 'E3', 'E4', 'E5']),
  atualizadoEm: z.string().datetime({ offset: true }).nullable(),
  parcial: z.boolean(),
  indicadores: z.record(z.union([z.number().finite(), z.string().max(200), z.null()])),
  registros: z.array(z.object({ id: z.string().min(1), celulas: z.array(z.string().max(2000).nullable()) }).strict()),
  proximoCursor: z.string().min(1).max(4096).nullable(),
}).strict();

export type PaginaAcompanhamento = z.infer<typeof envelope>;
export type ResultadoLeitura =
  | { estado: 'ok'; pagina: PaginaAcompanhamento }
  | { estado: 'indisponivel' | 'sem_acesso' | 'erro'; motivo: 'contrato_pendente' | 'sem_cobertura' | 'autorizacao' | 'resposta_invalida' | 'falha_leitura' };

// No tokens, endpoints, privilege decisions or browser-supplied delegation assertions.
// The configured transport must call a caller-authenticated CRM server reader, never OS directly.
export type TransporteLeitura = (pedido: PedidoLeitura, signal: AbortSignal) => Promise<unknown>;
export type CoberturaLeitura = Partial<Record<AbaAcompanhamento, LeitorOS>>;

export function normalizarPagina(valor: unknown, pedido: PedidoLeitura, leitor: LeitorOS): PaginaAcompanhamento | null {
  const parsed = envelope.safeParse(valor);
  if (!parsed.success) return null;
  const pagina = parsed.data;
  const aba = abasAcompanhamento.find(item => item.id === pedido.aba);
  if (!aba || pagina.unidadeId !== pedido.unidadeId || pagina.aba !== pedido.aba || pagina.leitor !== leitor) return null;
  if (new Set(pagina.registros.map(item => item.id)).size !== pagina.registros.length) return null;
  if (pagina.registros.some(item => item.celulas.length !== aba.colunas.length)) return null;
  if (Object.keys(pagina.indicadores).some(key => !aba.indicadores.some(label => label === key))) return null;
  if (pagina.proximoCursor !== null && pagina.proximoCursor === pedido.cursor) return null;
  // Omitted metrics mean unavailable, not zero; no totals inferred from a page of rows.
  return { ...pagina, indicadores: Object.fromEntries(aba.indicadores.map(key => [key, pagina.indicadores[key] ?? null])) };
}

export function criarLeituraAcompanhamento(cobertura: Readonly<CoberturaLeitura>, transporte?: TransporteLeitura) {
  const coberturaConfirmada = { ...cobertura };
  return async (pedido: PedidoLeitura, signal: AbortSignal): Promise<ResultadoLeitura> => {
    if (!pedido.usuarioId || !pedido.unidadeId) return { estado: 'sem_acesso', motivo: 'autorizacao' };
    if (!transporte) return { estado: 'indisponivel', motivo: 'contrato_pendente' };
    const leitor = coberturaConfirmada[pedido.aba];
    // E0 has no verified Setúbal mapping/homologation and cannot enter this catalog.
    if (!leitor || !['E1', 'E2', 'E3', 'E4', 'E5'].includes(leitor)) return { estado: 'indisponivel', motivo: 'sem_cobertura' };
    try {
      if (signal.aborted) return { estado: 'erro', motivo: 'falha_leitura' };
      const valor = await transporte(pedido, signal);
      if (signal.aborted) return { estado: 'erro', motivo: 'falha_leitura' };
      const pagina = normalizarPagina(valor, pedido, leitor);
      return pagina ? { estado: 'ok', pagina } : { estado: 'erro', motivo: 'resposta_invalida' };
    } catch {
      // Never expose raw errors that may contain URLs, tokens or student payloads.
      return { estado: 'erro', motivo: 'falha_leitura' };
    }
  };
}

// Fail closed until actual E1–E5 coverage and delegated auth are verified.
export const lerAcompanhamento = criarLeituraAcompanhamento({});