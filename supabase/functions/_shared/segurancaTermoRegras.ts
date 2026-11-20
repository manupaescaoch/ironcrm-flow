// Regras puras do aviso de propriedade intelectual (sem rede), testadas isoladamente.

/** Eventos que o navegador pode informar. Abrir DevTools/F12/inspecionar nunca é um evento. */
export const EVENTOS_NAVEGADOR = ['rota_nao_autorizada', 'exportacao_dados', 'acesso_suspenso', 'tentativa_contornar_aviso'] as const;
export type EventoNavegador = (typeof EVENTOS_NAVEGADOR)[number];

export function eventoNavegadorValido(tipo: unknown): tipo is EventoNavegador {
  return typeof tipo === 'string' && (EVENTOS_NAVEGADOR as readonly string[]).includes(tipo);
}

/** Limite de eventos informados pelo navegador por conta e por hora (excesso é descartado). */
export const LIMITE_EVENTOS_NAVEGADOR_HORA = 60;
/** A partir de quantas exportações em uma hora o padrão vira alerta ao administrador geral. */
export const LIMITE_EXPORTACOES_HORA = 5;

export function exportacaoAnormal(exportacoesNaUltimaHora: number): boolean {
  return exportacoesNaUltimaHora >= LIMITE_EXPORTACOES_HORA;
}

/** IP do cliente a partir dos cabeçalhos do proxy; null quando não há valor confiável. */
export function ipDoCliente(headers: Headers): string | null {
  const bruto =
    headers.get('cf-connecting-ip') ||
    headers.get('x-real-ip') ||
    (headers.get('x-forwarded-for') || '').split(',')[0];
  const ip = (bruto || '').trim();
  if (!ip || ip.length > 64) return null;
  return /^[0-9a-fA-F:.]+$/.test(ip) ? ip : null;
}

export function navegador(headers: Headers): string | null {
  const ua = (headers.get('user-agent') || '').trim();
  return ua ? ua.slice(0, 500) : null;
}

/** Detalhes informados pelo navegador: só texto/números curtos, sem objetos aninhados. */
export function detalhesSeguros(valor: unknown): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return out;
  for (const [k, v] of Object.entries(valor as Record<string, unknown>).slice(0, 10)) {
    if (!/^[a-z_]{1,40}$/.test(k)) continue;
    if (typeof v === 'string') out[k] = v.slice(0, 200);
    else if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
    else if (typeof v === 'boolean') out[k] = v;
  }
  return out;
}

export type AcaoControle = 'revogar' | 'liberar';
export interface PedidoControle {
  escopo: 'usuario' | 'unidade';
  alvo: string;
  acao: AcaoControle;
  motivo: string | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function lerPedidoControle(body: Record<string, unknown>): PedidoControle | null {
  const escopo = body.escopo;
  const acao = body.acao_controle;
  const alvo = body.alvo;
  if (escopo !== 'usuario' && escopo !== 'unidade') return null;
  if (acao !== 'revogar' && acao !== 'liberar') return null;
  if (typeof alvo !== 'string' || !UUID.test(alvo)) return null;
  const motivo = typeof body.motivo === 'string' && body.motivo.trim() ? body.motivo.trim().slice(0, 500) : null;
  return { escopo, alvo, acao, motivo };
}

export function uuidValido(v: unknown): v is string {
  return typeof v === 'string' && UUID.test(v);
}
