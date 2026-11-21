import { describe, test, expect } from 'bun:test';
import { consolidarOperacional, itemDeTarefa, resumirItens, unidadesDoEscopo, escopoGestaoTeste, periodoValido, rotinaAplicaNoDia } from './gestaoOperacionalTeste';
import type { Task } from '@/hooks/useTarefasData';
import type { CronogramaAtividade } from '@/hooks/useCronogramaAtividades';
import type { Rotina } from '@/hooks/useRotinasData';
const now = new Date('2026-11-21T19:00:00Z');
const task = { id: 't1', unidade_id: 'a', titulo: 'TAREFA DE TESTE', responsavel: 'RESPONSÁVEL TEXTUAL', setor: 'RECEPÇÃO', status: 'aguardando', prioridade: 'alta', prazo: '2026-11-20', hora_prazo: null, arquivada: false } as Task;
const atividade = { id: 'a1', unidade_id: 'a', titulo: 'ATIVIDADE DE TESTE', ativo: true, dia_semana: 6, horario: '08:00', prazo: null, responsavel_id: 'f1', cronograma_funcionarios: { nome: 'FUNCIONÁRIO DE TESTE' } } as CronogramaAtividade;
const rotina = { id: 'r1', unidade_id: 'a', nome: 'ROTINA DE TESTE', frequencia: 'diaria', ativo: true, arquivada: false, setor: 'RECEPÇÃO', responsavel_principal: 'RESPONSÁVEL TEXTUAL', prioridade: 'media', horario_esperado: '09:00' } as Rotina;
const entrada = () => ({ tasks: [task], atividades: [atividade], rotinas: [rotina], execucoes: [], rotinaExecucoes: [], pendencias: [], inicio: '2026-11-21', fim: '2026-11-21', unidadeIds: ['a'], now });
describe('Gestão Operacional isolada: identidade e cobertura', () => {
  test('mesma atividade em mais de uma apresentação conta uma vez por dia', () => {
    const out = consolidarOperacional({ ...entrada(), atividades: [atividade, atividade] });
    expect(out.itens.filter(i => i.origem === 'atividade')).toHaveLength(1);
    expect(resumirItens([...out.itens, ...out.itens]).total).toBe(3);
  });
  test('uma atividade diária em duas datas mantém duas ocorrências', () => {
    const out = consolidarOperacional({ ...entrada(), tasks: [], rotinas: [], atividades: [{ ...atividade, dia_semana: null }], fim: '2026-11-22' });
    expect(out.itens.map(i => i.chave)).toEqual(['atividade:a1:2026-11-21', 'atividade:a1:2026-11-22']);
  });
  test('checklist concluído não conclui a rotina global', () => {
    const out = consolidarOperacional({ ...entrada(), rotinaExecucoes: [{ id: 'e1', rotina_id: 'r1', atividade_id: 'check1', data_execucao: '2026-11-21', concluida: true, concluida_em: now.toISOString() }] });
    expect(out.itens.find(i => i.origem === 'rotina')?.status).toBe('atrasada');
  });
  test('pendência vinculada não adiciona novamente a atividade ao total', () => {
    const out = consolidarOperacional({ ...entrada(), pendencias: [{ id: 'p1', unidade_id: 'a', descricao: 'PENDÊNCIA DE TESTE', categoria: 'prazo', status: 'aberta', prazo: null, data: '2026-11-21', source_tabela: 'cronograma_atividades', source_id: 'a1' }] });
    expect(out.itens).toHaveLength(3);
    expect(out.alertas).toHaveLength(1);
  });
  test('pendência resolvida na origem não permanece aberta no consolidado', () => {
    const out = consolidarOperacional({ ...entrada(), pendencias: [{ id: 'p1', unidade_id: 'a', descricao: 'PENDÊNCIA RESOLVIDA', categoria: 'prazo', status: 'resolvido', prazo: null, data: '2026-11-21', source_tabela: 'formulario', source_id: 'f1' }] });
    expect(out.alertas).toHaveLength(0);
    expect(out.itens).toHaveLength(3);
  });
  test('homônimos de tarefa e rotina não viram identidade de funcionário', () => {
    const out = consolidarOperacional(entrada());
    expect(out.itens.filter(i => i.responsavel === 'RESPONSÁVEL TEXTUAL').every(i => i.colaborador_id === null)).toBe(true);
    expect(out.itens.find(i => i.origem === 'atividade')?.colaborador_id).toBe('f1');
  });
  test('frequência mensal sem evidência de calendário não produz total definitivo', () => {
    const out = consolidarOperacional({ ...entrada(), tasks: [], atividades: [], rotinas: [{ ...rotina, frequencia: 'mensal' }] });
    expect(resumirItens(out.itens)).toEqual({ total: 0, concluidas: 0, atrasadas: 0, pendentes: 0, aVerificar: 1 });
  });
  test('confirmações globais duplicadas ficam em revisão, sem escolher arbitrariamente', () => {
    const e = { id: 'e1', rotina_id: 'r1', atividade_id: null, data_execucao: '2026-11-21', concluida: true, concluida_em: now.toISOString() };
    const out = consolidarOperacional({ ...entrada(), rotinaExecucoes: [e, { ...e, id: 'e2', concluida: false }] });
    expect(out.itens.find(i => i.origem === 'rotina')?.status).toBe('a_verificar');
  });
  test('programação atual não prova atraso histórico sem execução persistida', () => {
    const out = consolidarOperacional({ ...entrada(), tasks: [], inicio: '2026-11-20', fim: '2026-11-20', atividades: [{ ...atividade, dia_semana: 5 }] });
    expect(resumirItens(out.itens).total).toBe(0);
    expect(resumirItens(out.itens).aVerificar).toBe(2);
  });
  test('estado aguardando continua na origem; atraso é apenas apresentação', () => {
    expect(itemDeTarefa(task, now).status).toBe('atrasada');
    expect(task.status).toBe('aguardando');
    expect(itemDeTarefa({ ...task, prazo: '2026-11-22' }, now).status).toBe('aguardando');
  });
  test('tarefa arquivada permanece armazenada e sai do consolidado', () => {
    expect(consolidarOperacional({ ...entrada(), tasks: [{ ...task, arquivada: true }] }).itens.some(i => i.origem === 'tarefa')).toBe(false);
    expect(task.id).toBe('t1');
  });
});
describe('Gestão Operacional isolada: escopos', () => {
  test('rede agrega somente unidades autorizadas, sem duplicá-las', () => {
    expect(unidadesDoEscopo('rede', ['b', 'a', 'a'])).toEqual(['a', 'b']);
    expect(unidadesDoEscopo('c', ['a', 'b'])).toEqual([]);
  });
  test('dados de outra unidade nunca entram na apresentação', () => {
    const out = consolidarOperacional({ ...entrada(), tasks: [{ ...task, unidade_id: 'b' }], atividades: [{ ...atividade, unidade_id: 'b' }], rotinas: [{ ...rotina, unidade_id: 'b' }] });
    expect(out.itens).toHaveLength(0);
  });
  for (const role of ['admin', 'coordenador', 'gerente', 'comercial', 'recepcao']) {
    test(`${role}: acesso apenas a tarefas não libera fontes operacionais`, () => {
      expect(escopoGestaoTeste(['/tarefas'], role)).toEqual({ tarefas: true, operacional: false, relatorios: false, pendencias: false });
    });
  }
  test('operacional não libera tarefas e indicadores originais permanecem restritos', () => {
    expect(escopoGestaoTeste(['/operacional'], 'comercial')).toEqual({ tarefas: false, operacional: true, relatorios: false, pendencias: false });
    expect(escopoGestaoTeste(['/operacional'], 'admin').relatorios).toBe(true);
  });
  test('lista vazia de páginas não libera nenhuma fonte', () => {
    expect(escopoGestaoTeste([], 'admin').tarefas).toBe(false);
    expect(escopoGestaoTeste([], 'admin').operacional).toBe(false);
  });
  test('datas impossíveis ou intervalo maior que 93 dias não geram ocorrências', () => {
    expect(periodoValido('2026-02-30', '2026-03-01')).toBe(false);
    expect(periodoValido('2026-01-01', '2026-04-03')).toBe(true);
    expect(periodoValido('2026-01-01', '2026-04-04')).toBe(false);
  });
  test('predicado de frequência mantém o comportamento legado sem gerar registros', () => {
    expect(rotinaAplicaNoDia('semanal:seg,sex', 'seg')).toBe(true);
    expect(rotinaAplicaNoDia('semanal:seg,sex', 'sab')).toBe(false);
    expect(rotinaAplicaNoDia('mensal', 'sab')).toBe(true);
  });
});