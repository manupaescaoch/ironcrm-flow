import wasmUrl from '@electric-sql/pglite/pglite.wasm?url';
import initUrl from '@electric-sql/pglite/initdb.wasm?url';
import dataUrl from '@electric-sql/pglite/pglite.data?url';
import { criarLaboratorio } from './gestaoOperacionalLaboratorio';

// Vite explicitly serves bundled local engine files; never a database endpoint.
export async function abrirLaboratorioBrowser() {
  async function carregar(url: string) {
    const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error('Arquivo local indisponível.');
    return response.arrayBuffer();
  }
  const [wasm, init, data] = await Promise.all([carregar(wasmUrl), carregar(initUrl), carregar(dataUrl)]);
  const [pgliteWasmModule, initdbWasmModule] = await Promise.all([WebAssembly.compile(wasm), WebAssembly.compile(init)]);
  return criarLaboratorio({ pgliteWasmModule, initdbWasmModule, fsBundle: new Blob([data]) });
}