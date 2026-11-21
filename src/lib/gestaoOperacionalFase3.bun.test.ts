import { expect, test } from 'bun:test';
import { criarLaboratorio, type NovoItemLab } from './gestaoOperacionalLaboratorio';
const entrada: NovoItemLab = { unidade: 'lab:boa-viagem', origem: 'tarefa', titulo: 'RECORRENTE FICTÍCIA', responsavel: 'PESSOA FICTÍCIA A', prazo: '2026-11-21', frequencia: 'diaria' };
async function local(run: (db: Awaited<ReturnType<typeof criarLaboratorio>>) => Promise<void>) {
  const db = await criarLaboratorio();
  try { await run(db); } finally { await db.encerrar(); }
}
test('conclusão pelo modal cria a próxima ocorrência com prazo 22/11', () => local(async db => {
  const i = await db.criar(entrada);
  await db.concluir(i.id, i.unidade);
  const rows = await db.listar(i.unidade);
  expect(rows).toHaveLength(2);
  expect(rows.find(r => r.anterior === i.id)?.prazo).toBe('2026-11-22');
}));
test('próxima ocorrência não herda histórico ou evidências da anterior', () => local(async db => {
  const i = await db.criar(entrada);
  await db.evidencia(i.id, i.unidade, 'EVIDÊNCIA PRIMEIRA');
  await db.concluir(i.id, i.unidade);
  const next = await db.gerarProxima(i.id, i.unidade);
  expect(next.evidencias).toEqual([]);
  expect((await db.historico(next.id, next.unidade))[0]?.antes).toBeNull();
  expect((await db.historico(i.id, i.unidade)).some(e => e.acao === 'evidência textual')).toBe(true);
}));
test('modal e Kanban concorrentes usam a mesma transação sem duplicar ocorrência', () => local(async db => {
  const i = await db.criar(entrada);
  await Promise.all([db.salvarModal(i.id, i.unidade, i.titulo, i.prazo, 'concluida'), db.mudarStatus(i.id, i.unidade, 'concluida')]);
  expect(await db.listar(i.unidade)).toHaveLength(2);
  expect((await db.historico(i.id, i.unidade)).filter(e => e.acao === 'conclusão expressa')).toHaveLength(1);
}));
test('reabrir e concluir novamente não recria a próxima ocorrência', () => local(async db => {
  const i = await db.criar(entrada); await db.concluir(i.id, i.unidade);
  await db.mudarStatus(i.id, i.unidade, 'em_andamento'); await db.concluir(i.id, i.unidade);
  expect(await db.listar(i.unidade)).toHaveLength(2);
}));
test('checklist mantém modelo mas reinicia confirmação por ocorrência', () => local(async db => {
  const i = await db.criar(entrada);
  await db.checklist(i.id, i.unidade, [{ titulo: 'CHECAR SALA', concluido: true }]);
  await db.concluir(i.id, i.unidade);
  const next = await db.gerarProxima(i.id, i.unidade);
  expect(next.checklist).toEqual([{ titulo: 'CHECAR SALA', concluido: false }]);
  await db.evidencia(next.id, next.unidade, 'SEGUNDA');
  expect((await db.listar(i.unidade)).find(r => r.id === i.id)?.evidencias).toEqual([]);
}));
test('fim da recorrência conclui sem inventar próxima data', () => local(async db => {
  const i = await db.criar({ ...entrada, fim: '2026-11-21' }); await db.concluir(i.id, i.unidade);
  expect(await db.listar(i.unidade)).toHaveLength(1);
  expect((await db.listar(i.unidade))[0]?.status).toBe('concluida');
}));
test('status inválido ou unidade estrangeira não escreve', () => local(async db => {
  const i = await db.criar(entrada);
  expect(() => db.mudarStatus(i.id, i.unidade, 'inventado')).toThrow('Status inválido');
  await expect(db.mudarStatus(i.id, 'lab:madalena', 'concluida')).rejects.toThrow('não encontrado');
  expect(await db.listar(i.unidade)).toHaveLength(1);
}));
test('arquivada não conclui nem gera próxima ocorrência', () => local(async db => {
  const i = await db.criar(entrada); await db.arquivar(i.id, i.unidade, true);
  await expect(db.concluir(i.id, i.unidade)).rejects.toThrow('Restaure');
  expect(await db.listar(i.unidade)).toHaveLength(1);
}));