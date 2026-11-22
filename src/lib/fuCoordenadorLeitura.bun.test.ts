import { describe, expect, test } from 'bun:test';
import { pendenciasCoordenador, type FuCoordenadorItem } from './fuCoordenadorLeitura';
const base: FuCoordenadorItem = { id: 'task-1', titulo: 'FU técnico', responsavel: 'Coordenador', unidade_id: 'unidade-a', prazo: null, status: 'a_fazer', arquivada: false, fu_tecnico_etapa: 'M+7', fu_tecnico_status: 'pendente', fu_tecnico_confirmado_em: null, fu_tecnico_lead_id: 'aluno-1' };
describe('pendências reais do FU Coordenador', () => {
  test('isola a unidade selecionada', () => {
    expect(pendenciasCoordenador([base, { ...base, id: 'outro', unidade_id: 'unidade-b' }], 'unidade-a').map(t => t.id)).toEqual(['task-1']);
  });
  test('conta somente etapas técnicas pendentes ou em andamento', () => {
    expect(pendenciasCoordenador([base, { ...base, id: 'm21', fu_tecnico_etapa: 'M+21', fu_tecnico_status: 'em_andamento' }, { ...base, id: 'gerente', fu_tecnico_etapa: 'M+30' }, { ...base, id: 'cancelado', fu_tecnico_status: 'cancelado' }], 'unidade-a').map(t => t.id)).toEqual(['task-1', 'm21']);
  });
  test('contato confirmado não aparece como aguardando contato', () => {
    expect(pendenciasCoordenador([{ ...base, fu_tecnico_confirmado_em: '2026-11-22T20:00:00Z' }], 'unidade-a')).toEqual([]);
  });
  test('tarefas concluídas e arquivadas não contam', () => {
    expect(pendenciasCoordenador([{ ...base, status: 'concluida' }, { ...base, arquivada: true }], 'unidade-a')).toEqual([]);
  });
  test('não duplica registros', () => {
    expect(pendenciasCoordenador([base, base], 'unidade-a')).toHaveLength(1);
  });
});