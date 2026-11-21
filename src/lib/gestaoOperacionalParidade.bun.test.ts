import { expect, test } from 'bun:test';
import { criarLaboratorio, type LaboratorioOperacional } from './gestaoOperacionalLaboratorio';
import type { FormularioLab } from './operacionalLabContratos';
const unidade = 'lab:boa-viagem';
const entrada = { unidade, origem: 'tarefa' as const, titulo: 'FICTÍCIA', responsavel: 'PESSOA A', prazo: '2026-11-21', frequencia: 'diaria' };
async function local(run: (db: LaboratorioOperacional) => Promise<void>) { const db = await criarLaboratorio(); try { await run(db); } finally { await db.encerrar(); } }
const tecnico: FormularioLab = { tipo: 'tecnico', etapa: 'M+7', status: 'concluido', registro: { data: '2026-11-21', coordenador: 'PESSOA A', canal: 'presencial', observacoes: 'ADAPTAÇÃO FICTÍCIA', dificuldades: '', ajustes: '', encaminhamentos: '' } };
test('arquivo lê os mesmos bytes apenas pela ocorrência e unidade vinculadas', () => local(async db => {
  const a = await db.criar(entrada), b = await db.criar(entrada); const bytes = new Uint8Array([37,80,68,70]);
  const saved = await db.anexar(a.id, unidade, 'ficticio.pdf', 'application/pdf', bytes);
  const id = saved.arquivos[0]?.id; if (!id) throw new Error('Arquivo ausente');
  expect(Array.from(await db.lerArquivo(a.id, unidade, id))).toEqual([37,80,68,70]);
  await expect(db.lerArquivo(b.id, unidade, id)).rejects.toThrow('não encontrado');
  await expect(db.lerArquivo(a.id, 'lab:madalena', id)).rejects.toThrow('não encontrado');
  await db.concluir(a.id, unidade); const next = await db.gerarProxima(a.id, unidade);
  expect(next.arquivos).toEqual([]);
  await expect(db.lerArquivo(next.id, unidade, id)).rejects.toThrow('não encontrado');
}));
test('arquivo inválido não grava metadados nem histórico', () => local(async db => {
  const i = await db.criar(entrada);
  await expect(db.anexar(i.id, unidade, 'f.pdf', 'application/pdf', new Uint8Array(15 * 1024 * 1024 + 1))).rejects.toThrow('15MB');
  await expect(db.anexar(i.id, unidade, 'f.html', 'text/html', new Uint8Array([1]))).rejects.toThrow('Use foto');
  expect((await db.listar(unidade))[0]?.arquivos).toEqual([]); expect(await db.historico(i.id, unidade)).toHaveLength(1);
}));
test('lote conclui duas recorrentes com uma sucessora por identidade mesmo com ids repetidos', () => local(async db => {
  const a = await db.criar(entrada), b = await db.criar(entrada);
  await db.lote([a.id, b.id, a.id], unidade, { tipo: 'concluir' });
  await db.lote([a.id, b.id], unidade, { tipo: 'concluir' });
  const rows = await db.listar(unidade); expect(rows).toHaveLength(4);
  expect(rows.filter(i => i.anterior === a.id)).toHaveLength(1); expect(rows.filter(i => i.anterior === b.id)).toHaveLength(1);
}));
test('lote com registro de outra unidade reverte mudanças, histórico e sucessora', () => local(async db => {
  const a = await db.criar(entrada), b = await db.criar({ ...entrada, unidade: 'lab:madalena' });
  await expect(db.lote([a.id, b.id], unidade, { tipo: 'concluir' })).rejects.toThrow('não encontrado');
  expect(await db.listar(unidade)).toHaveLength(1); expect((await db.listar(unidade))[0]?.status).toBe('a_fazer');
  expect(await db.historico(a.id, unidade)).toHaveLength(1);
}));
test('reatribuição, arquivo e restauração em lote preservam histórico individual', () => local(async db => {
  const a = await db.criar(entrada), b = await db.criar(entrada);
  await db.lote([a.id,b.id], unidade, { tipo: 'reatribuir', responsavel: 'pessoa b' });
  await db.lote([a.id,b.id], unidade, { tipo: 'arquivar', valor: true });
  await db.lote([a.id,b.id], unidade, { tipo: 'arquivar', valor: false });
  expect((await db.listar(unidade)).every(i => i.responsavel === 'PESSOA B' && !i.arquivada)).toBe(true);
  expect(await db.historico(a.id, unidade)).toHaveLength(4); expect(await db.historico(b.id, unidade)).toHaveLength(4);
}));
test('cancelamento de atividade exige motivo e não cria recorrência', () => local(async db => {
  const a = await db.criar({ ...entrada, origem: 'atividade' });
  await expect(db.lote([a.id], unidade, { tipo: 'cancelar', motivo: ' ' })).rejects.toThrow('motivo');
  await db.lote([a.id], unidade, { tipo: 'cancelar', motivo: 'teste cancelado' });
  const i = (await db.listar(unidade))[0]; expect(i?.status).toBe('cancelada'); expect(i?.motivoCancelamento).toBe('TESTE CANCELADO'); expect(i?.arquivada).toBe(true);
  expect(await db.listar(unidade)).toHaveLength(1);
}));
test('formulário técnico usa validação existente e salvar não conclui tarefa', () => local(async db => {
  const a = await db.criar(entrada);
  expect(() => db.formulario(a.id, unidade, { ...tecnico, registro: { ...tecnico.registro, observacoes: '' } })).toThrow('obrigatório');
  const salvo = await db.formulario(a.id, unidade, tecnico); expect(salvo.status).toBe('a_fazer'); expect(salvo.formulario).toEqual(tecnico);
  await db.concluir(a.id, unidade); expect((await db.gerarProxima(a.id, unidade)).formulario).toBeNull();
}));
test('formulário gerencial persiste percepção e providências sem confirmar envio', () => local(async db => {
  const a = await db.criar(entrada);
  const f: FormularioLab = { tipo: 'gerencial', etapa: 'M+15', status: 'concluido', registro: { data: '2026-11-21', gerente: 'PESSOA B', canal: 'presencial', percepcao: 'SATISFEITO FICTÍCIO', reclamacoes: '', melhorias: '', providencias: 'REGISTRO LOCAL' } };
  const salvo = await db.formulario(a.id, unidade, f); expect(salvo.formulario).toEqual(f); expect(salvo.status).toBe('a_fazer');
  expect(Object.keys(salvo).some(k => k.includes('confirmado'))).toBe(false);
}));
test('lote não contorna formulário específico incompleto nem conclui parcialmente', () => local(async db => {
  const a = await db.criar(entrada), b = await db.criar(entrada);
  await db.formulario(b.id, unidade, { ...tecnico, status: 'pendente' });
  await expect(db.lote([a.id,b.id], unidade, { tipo: 'concluir' })).rejects.toThrow('Finalize');
  expect(await db.listar(unidade)).toHaveLength(2); expect((await db.listar(unidade)).every(i => i.status === 'a_fazer')).toBe(true);
}));
test('formulário não muda identidade de tipo/etapa já vinculada', () => local(async db => {
  const a = await db.criar(entrada); await db.formulario(a.id, unidade, tecnico);
  await expect(db.formulario(a.id, unidade, { ...tecnico, etapa: 'M+21' })).rejects.toThrow('vinculados');
  expect((await db.listar(unidade))[0]?.formulario?.etapa).toBe('M+7');
}));