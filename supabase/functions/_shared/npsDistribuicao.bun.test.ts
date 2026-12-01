import { expect, test } from 'bun:test';
import { cotaTurnoNps, dividirConvitesNps, prioridadeNps, turnoNpsPrevisto } from './npsDistribuicao';

const alunos = (n: number) => Array.from({ length: n }, (_, i) => ({ alunoId: `aluno-${i}`, unidadeId: 'setubal' }));
const datas = ['2026-12-01', '2026-12-03'];
const ativacao = new Date('2026-12-01T12:00:00Z');

test('50% às 10h e 50% às 15h para uma lista de 32 alunos', () => {
  const [manha, tarde] = dividirConvitesNps('setubal', alunos(32));
  expect([manha.horario, manha.alunos.length]).toEqual(['10:00', 16]);
  expect([tarde.horario, tarde.alunos.length]).toEqual(['15:00', 16]);
});
test('total ímpar fica 17/16, sem repetir nem perder alunos', () => {
  const lista = alunos(33);
  const [manha, tarde] = dividirConvitesNps('setubal', lista);
  expect([manha.alunos.length, tarde.alunos.length]).toEqual([17, 16]);
  expect([...manha.alunos, ...tarde.alunos]).toEqual(lista);
  expect(new Set([...manha.alunos, ...tarde.alunos].map(a => a.alunoId)).size).toBe(33);
});
test('destino é somente Comercial da mesma unidade', () => {
  const lotes = dividirConvitesNps('setubal', alunos(2));
  expect(lotes.map(l => [l.grupo, l.unidadeId])).toEqual([['comercial', 'setubal'], ['comercial', 'setubal']]);
  expect(() => dividirConvitesNps('setubal', [{ alunoId: 'aluno', unidadeId: 'madalena' }])).toThrow('outra unidade');
});
test('identidade repetida não pode ocupar os dois turnos', () => {
  expect(() => dividirConvitesNps('setubal', [alunos(1)[0], alunos(1)[0]])).toThrow('duplicado');
});
test('10h e 15h são Recife, nos dias aprovados', () => {
  expect(turnoNpsPrevisto(new Date('2026-12-01T13:00:00Z'), datas, ativacao, false)).toBe('10:00');
  expect(turnoNpsPrevisto(new Date('2026-12-03T18:00:00Z'), datas, ativacao, false)).toBe('15:00');
  expect(turnoNpsPrevisto(new Date('2026-12-02T13:00:00Z'), datas, ativacao, false)).toBeNull();
  expect(turnoNpsPrevisto(new Date('2026-12-01T13:30:00Z'), datas, ativacao, false)).toBeNull();
});
test('pausas das unidades impedem ambos os turnos', () => {
  expect(turnoNpsPrevisto(new Date('2026-12-01T13:00:00Z'), datas, ativacao, true)).toBeNull();
  expect(turnoNpsPrevisto(new Date('2026-12-01T18:00:00Z'), datas, ativacao, true)).toBeNull();
});
test('não ativa por configuração ausente nem recupera turno perdido', () => {
  expect(turnoNpsPrevisto(new Date('2026-12-01T13:00:00Z'), datas, null, false)).toBeNull();
  const depoisDasDez = new Date('2026-12-01T13:01:00Z');
  expect(turnoNpsPrevisto(new Date('2026-12-01T13:00:20Z'), datas, depoisDasDez, false)).toBeNull();
  expect(turnoNpsPrevisto(new Date('2026-12-01T18:00:00Z'), datas, depoisDasDez, false)).toBe('15:00');
});
test('turno aceita atraso de até 4 minutos do agendador', () => {
  expect(turnoNpsPrevisto(new Date('2026-12-01T18:03:00Z'), datas, ativacao, false)).toBe('15:00');
  expect(turnoNpsPrevisto(new Date('2026-12-01T18:05:00Z'), datas, ativacao, false)).toBeNull();
});
test('cota do dia divide pendentes pelas datas restantes; 10h e 15h somam a cota', () => {
  expect(cotaTurnoNps(193, 0, 8, '10:00') + cotaTurnoNps(193 - 13, 13, 8, '15:00')).toBe(25);
  expect(cotaTurnoNps(193, 0, 8, '15:00')).toBe(12); // 10h perdido não é recuperado às 15h
  expect(cotaTurnoNps(3, 0, 1, '15:00')).toBe(1);
  expect(cotaTurnoNps(0, 5, 2, '10:00')).toBe(0);
});
test('prioridade por tempo de matrícula; menos de 7 dias não é elegível', () => {
  expect(prioridadeNps(6)).toBeNull();
  expect([7, 15, 16, 30, 31, 60, 61, 90, 91].map(d => prioridadeNps(d)!.ordem)).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4]);
});
