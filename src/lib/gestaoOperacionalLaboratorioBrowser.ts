import { criarLaboratorio } from './gestaoOperacionalLaboratorio';

// Invoked by the mounted screen's effect only. Static engine files stay outside
// source bundles; URLs are same-origin assets, never database endpoints.
export async function abrirLaboratorioBrowser() {
  if (typeof window === 'undefined') throw new Error('Laboratório disponível somente no navegador.');
  const base = `${import.meta.env.BASE_URL}wasm/`;
  async function carregar(url: string) {
    const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error('Arquivo local indisponível.');
    return response.arrayBuffer();
  }
  const [wasm, init, data] = await Promise.all([carregar(`${base}pglite.wasm`), carregar(`${base}initdb.wasm`), carregar(`${base}pglite.data`)]);
  const [pgliteWasmModule, initdbWasmModule] = await Promise.all([WebAssembly.compile(wasm), WebAssembly.compile(init)]);
  return criarLaboratorio({ pgliteWasmModule, initdbWasmModule, fsBundle: new Blob([data]) });
}