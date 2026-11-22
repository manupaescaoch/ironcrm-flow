/** Short-lived, bounded in-memory read cache. Never stores data on disk. */
export const TTL_LEITURA_MS = 60_000;
export function criarCacheLeitura<P extends { usuarioId: string; unidadeId: string }, R>(
  transporte: (pedido: P, signal: AbortSignal) => Promise<R>,
  chavePedido: (pedido: P) => string,
  guardar: (resultado: R) => boolean,
  agora = Date.now,
) {
  const cache = new Map<string, { salvoEm: number; resultado: R }>();
  const pendentes = new Map<string, { controller: AbortController; promise: Promise<R>; clientes: number }>();
  let usuario: string | null = null;
  const limpar = () => {
    cache.clear();
    for (const p of pendentes.values()) p.controller.abort();
    pendentes.clear();
    usuario = null;
  };
  const ler = (pedido: P, signal: AbortSignal, forcar = false): Promise<R> => {
    if (signal.aborted) return Promise.reject(new DOMException('Cancelado', 'AbortError'));
    if (usuario !== pedido.usuarioId) { limpar(); usuario = pedido.usuarioId; }
    const chave = JSON.stringify([pedido.usuarioId, pedido.unidadeId, chavePedido(pedido)]);
    if (forcar) cache.delete(chave);
    const salvo = cache.get(chave);
    if (salvo && agora() - salvo.salvoEm < TTL_LEITURA_MS) return Promise.resolve(salvo.resultado);
    cache.delete(chave);
    let p = pendentes.get(chave);
    if (!p) {
      const controller = new AbortController();
      const novo = { controller, clientes: 0, promise: Promise.resolve().then(() => transporte(pedido, controller.signal)) };
      novo.promise = novo.promise.then(resultado => {
        if (!controller.signal.aborted && guardar(resultado)) {
          cache.set(chave, { salvoEm: agora(), resultado });
          while (cache.size > 40) {
            const primeira = cache.keys().next().value;
            if (primeira === undefined) break;
            cache.delete(primeira);
          }
        }
        return resultado;
      }).finally(() => { if (pendentes.get(chave) === novo) pendentes.delete(chave); });
      pendentes.set(chave, novo);
      p = novo;
    }
    const compartilhado = p;
    compartilhado.clientes++;
    return new Promise<R>((resolve, reject) => {
      let encerrado = false;
      const terminar = () => {
        if (encerrado) return false;
        encerrado = true;
        signal.removeEventListener('abort', cancelar);
        compartilhado.clientes--;
        return true;
      };
      const cancelar = () => {
        if (!terminar()) return;
        if (compartilhado.clientes === 0) {
          compartilhado.controller.abort();
          if (pendentes.get(chave) === compartilhado) pendentes.delete(chave);
        }
        reject(new DOMException('Cancelado', 'AbortError'));
      };
      signal.addEventListener('abort', cancelar, { once: true });
      compartilhado.promise.then(r => { if (terminar()) resolve(r); }, e => { if (terminar()) reject(e); });
    });
  };
  return { ler, limpar };
}