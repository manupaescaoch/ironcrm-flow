// Limite de requisições em memória por instância (sem tabela nova nesta fase).
// É uma proteção de melhor esforço: instâncias paralelas têm contadores próprios.
export const LIMITE_POR_MINUTO = 30;
const janela = new Map<string, number[]>();
export function permitir(chave: string, agora = Date.now(), limite = LIMITE_POR_MINUTO): { ok: boolean; retry_after_s: number } {
  const desde = agora - 60_000;
  const lista = (janela.get(chave) ?? []).filter((t) => t > desde);
  if (lista.length >= limite) { janela.set(chave, lista); return { ok: false, retry_after_s: Math.max(1, Math.ceil((lista[0] + 60_000 - agora) / 1000)) }; }
  lista.push(agora); janela.set(chave, lista);
  return { ok: true, retry_after_s: 0 };
}
export const _resetLimites = () => janela.clear();
