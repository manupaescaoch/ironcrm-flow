import { expect, test } from 'bun:test';
import { criarCacheLeitura, TTL_LEITURA_MS } from './acompanhamentoCache';
import { lerPaginasHorario } from './acompanhamentoHorarioPaginas';
import type { ResultadoLeitura } from './acompanhamentoAlunosLeitura';

const pedido = { usuarioId: 'u1', unidadeId: 'a', aba: 'renovacoes', dias: 7 };
test('cache de 60 segundos separa usuário, unidade, aba e filtros; atualizar ignora retrato', async () => {
  let tempo = 0, chamadas = 0;
  const c = criarCacheLeitura(async () => ++chamadas, p => JSON.stringify(p), () => true, () => tempo);
  const sinal = new AbortController().signal;
  expect(await c.ler(pedido, sinal)).toBe(1);
  expect(await c.ler(pedido, sinal)).toBe(1);
  tempo = TTL_LEITURA_MS;
  expect(await c.ler(pedido, sinal)).toBe(2);
  expect(await c.ler({ ...pedido, unidadeId: 'b' }, sinal)).toBe(3);
  expect(await c.ler({ ...pedido, aba: 'treinos' }, sinal)).toBe(4);
  expect(await c.ler({ ...pedido, dias: 15 }, sinal)).toBe(5);
  expect(await c.ler(pedido, sinal, true)).toBe(6);
  expect(await c.ler({ ...pedido, usuarioId: 'u2' }, sinal)).toBe(7);
  expect(await c.ler(pedido, sinal)).toBe(8);
});
test('duplicatas compartilham pedido; somente último cancelamento aborta transporte e não salva', async () => {
  let chamadas = 0; let sinal: AbortSignal | undefined;
  let concluir: (r: number) => void = () => {};
  const c = criarCacheLeitura(async (_p: typeof pedido, s) => { chamadas++; sinal = s; return new Promise<number>(r => { concluir = r; }); }, JSON.stringify, () => true);
  const a = new AbortController(), b = new AbortController();
  const pa = c.ler(pedido, a.signal).catch(() => -1), pb = c.ler(pedido, b.signal).catch(() => -1);
  await Promise.resolve();
  expect(chamadas).toBe(1);
  a.abort(); expect(sinal?.aborted).toBe(false);
  b.abort(); expect(sinal?.aborted).toBe(true);
  concluir(8); expect(await pa).toBe(-1); expect(await pb).toBe(-1);
  await new Promise(r => setTimeout(r, 0));
  const proxima = c.ler(pedido, new AbortController().signal);
  await Promise.resolve(); expect(chamadas).toBe(2); concluir(9); expect(await proxima).toBe(9);
});
test('falhas não ficam em cache', async () => {
  let chamadas = 0;
  const c = criarCacheLeitura(async () => { chamadas++; return false; }, JSON.stringify, r => r);
  await c.ler(pedido, new AbortController().signal); await c.ler(pedido, new AbortController().signal);
  expect(chamadas).toBe(2);
});
test('mapa segue quatro páginas, publica progresso, deduplica faixas e não soma total', async () => {
  let chamadas = 0;
  const estados: { resultado: ResultadoLeitura; paginasFaltando: boolean }[] = [];
  await lerPaginasHorario({ usuarioId: 'u', unidadeId: 'a', aba: 'operacao', cursor: null }, new AbortController().signal, async p => {
    chamadas++; const n = Number(p.cursor ?? 0);
    return { estado: 'ok', pagina: { atualizadoEm: null, parcial: false, indicadores: {}, registros: [], proximoCursor: n < 3 ? String(n + 1) : null,
      horario: { itens: [{ dia: 0, hora: n, entradas: n, media: n, ocorrencias: 1 }], totalEntradas: 100, diasEsperados: 7, diasCobertos: 7 } } };
  }, e => estados.push(e));
  expect(chamadas).toBe(4); expect(estados[0].paginasFaltando).toBe(true);
  const fim = estados.at(-1); expect(fim?.paginasFaltando).toBe(false);
  if (fim?.resultado.estado !== 'ok') throw new Error('faltou resultado');
  expect(fim.resultado.pagina.horario?.itens.length).toBe(4);
  expect(fim.resultado.pagina.horario?.totalEntradas).toBe(100);
});
test('cancelar mapa interrompe a próxima página', async () => {
  const c = new AbortController(); let chamadas = 0;
  await lerPaginasHorario({ usuarioId: 'u', unidadeId: 'a', aba: 'operacao', cursor: null }, c.signal, async () => {
    chamadas++; return { estado: 'ok', pagina: { atualizadoEm: null, parcial: false, indicadores: {}, registros: [], proximoCursor: '1' } };
  }, () => c.abort());
  expect(chamadas).toBe(1);
});