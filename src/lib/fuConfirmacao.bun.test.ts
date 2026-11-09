import { test, expect } from 'bun:test';
import { FuConfirmados, createLatestGate, createCoalescedRefresh, exigirGravado, fuChave, responsavelFu } from './fuConfirmacao';

const itens = [{ lead: 'a', tipo: 'G+7' }, { lead: 'b', tipo: 'G+7' }];
const chave = (i: { lead: string; tipo: string }) => fuChave(i.lead, i.tipo);

test('leitura iniciada antes da confirmação não traz o aluno de volta', () => {
  const c = new FuConfirmados();
  c.marcar(fuChave('b', 'G+7'), 1000);
  expect(c.aplicar(itens, chave, 900).map((i) => i.lead)).toEqual(['a']);
});

test('leitura iniciada depois da confirmação volta a valer o servidor', () => {
  const c = new FuConfirmados();
  c.marcar(fuChave('b', 'G+7'), 1000);
  expect(c.aplicar(itens, chave, 1001).map((i) => i.lead)).toEqual(['a', 'b']);
  expect(c.tem(fuChave('b', 'G+7'))).toBe(false);
});

test('resposta de leitura antiga é descartada quando outra mais nova começou', () => {
  const gate = createLatestGate();
  const antiga = gate.begin();
  const nova = gate.begin();
  expect(gate.isLatest(antiga)).toBe(false);
  expect(gate.isLatest(nova)).toBe(true);
});

test('vários avisos em tempo real geram uma leitura só, sem leituras simultâneas', async () => {
  let rodando = 0, maximo = 0, total = 0;
  const r = createCoalescedRefresh(async () => { rodando++; total++; maximo = Math.max(maximo, rodando); await new Promise((ok) => setTimeout(ok, 30)); rodando--; }, 10);
  for (let i = 0; i < 5; i++) r.schedule();
  await new Promise((ok) => setTimeout(ok, 20));
  r.schedule(); r.schedule();
  await new Promise((ok) => setTimeout(ok, 120));
  expect(maximo).toBe(1);
  expect(total).toBe(2);
});

test('"Enviado" exige o registro concluído devolvido pelo servidor', () => {
  expect(() => exigirGravado([])).toThrow();
  expect(() => exigirGravado([{ id: 'x', status: 'pendente', concluido_em: null }])).toThrow();
  expect(exigirGravado([{ id: 'x', status: 'concluido', concluido_em: '2026-11-09T14:00:00Z', concluido_por: 'ANA (gerente)' }]).id).toBe('x');
});

test('reagendamento sem registro devolvido (D+30 bloqueado) não é tratado como sucesso', () => {
  expect(() => exigirGravado([], 'pendente')).toThrow();
});

test('responsável registra nome e perfil de quem confirmou', () => {
  expect(responsavelFu({ full_name: 'Ana Souza' }, 'ana@x.com', 'gerente')).toBe('ANA SOUZA (gerente)');
  expect(responsavelFu(undefined, 'joao@x.com', 'recepção')).toBe('JOAO (recepção)');
});
