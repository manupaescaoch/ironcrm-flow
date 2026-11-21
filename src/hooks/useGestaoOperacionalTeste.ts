import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useUnidade } from '@/contexts/UnidadeContext';
import { fetchAllRows } from '@/lib/fetchAllRows';
import { valoresUnidadesOperacionais, idUnidadeOperacional } from '@/lib/operacionalEscopoRelatorios';
import { escopoGestaoTeste, periodoValido, unidadesDoEscopo } from '@/lib/gestaoOperacionalTeste';
import type { PendenciaOperacional, ExecucaoRotinaLeitura } from '@/lib/gestaoOperacionalTeste';
import type { Task } from './useTarefasData';
import type { CronogramaAtividade } from './useCronogramaAtividades';
import type { Rotina, RotinaAtividade } from './useRotinasData';
import type { OpsExecucao } from './useOpsExecucao';

export interface SubtarefaLeitura { id: string; task_id: string; titulo: string; concluido: boolean; ordem: number }
export interface FuncionarioLeitura { id: string; nome: string; unidade_id: string; user_id: string | null; setor: string | null; turno: string | null }
interface BaseLeitura {
  tasks: Task[]; atividades: Array<CronogramaAtividade & { turno: string | null }>;
  rotinas: Rotina[]; checklist: RotinaAtividade[]; subtarefas: SubtarefaLeitura[];
  funcionarios: FuncionarioLeitura[]; errors: string[];
}
interface PeriodoLeitura {
  execucoes: OpsExecucao[]; rotinaExecucoes: ExecucaoRotinaLeitura[]; pendencias: PendenciaOperacional[]; errors: string[];
}
const baseVazia = (): BaseLeitura => ({ tasks: [], atividades: [], rotinas: [], checklist: [], subtarefas: [], funcionarios: [], errors: [] });
const periodoVazio = (): PeriodoLeitura => ({ execucoes: [], rotinaExecucoes: [], pendencias: [], errors: [] });

async function ler<T>(query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown; count?: number | null }>): Promise<T[]> {
  const r = await fetchAllRows(query);
  if (r.error || !r.data) throw new Error('Leitura indisponível');
  return r.data;
}
async function porIds<T>(ids: string[], query: (ids: string[], from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown; count?: number | null }>) {
  const rows: T[] = [];
  for (let i = 0; i < ids.length; i += 200) rows.push(...await ler((from, to) => query(ids.slice(i, i + 200), from, to)));
  return rows;
}

// Read-only adapter. No mutation handlers, provider calls or automatic generation.
export function useGestaoOperacionalTeste(alvo: string, inicio: string, fim: string) {
  const { user, userRole, paginasPermitidas, papelStatus } = useAuth();
  const { unidadesPermitidas } = useUnidade();
  const scope = escopoGestaoTeste(paginasPermitidas, userRole);
  const ids = unidadesDoEscopo(alvo, unidadesPermitidas.map(u => u.id));
  const unidadesFormulario = valoresUnidadesOperacionais(ids);
  const enabled = !!user && papelStatus === 'ok' && ids.length > 0 && (scope.tarefas || scope.operacional);
  const base = useQuery({
    queryKey: ['gestao-operacional-teste', 'base', user?.id, ids.join(','), scope.tarefas, scope.operacional],
    enabled, staleTime: 30_000, retry: 1,
    queryFn: async (): Promise<BaseLeitura> => {
      const out = baseVazia();
      async function fonte<T>(nome: string, action: () => Promise<T[]>): Promise<T[]> {
        try { return await action(); } catch { out.errors.push(nome); return []; }
      }
      const [tasks, atividades, rotinas, funcionarios] = await Promise.all([
        scope.tarefas ? fonte('Tarefas', () => ler((a, b) => supabase.from('tasks').select('*', { count: 'exact' }).in('unidade_id', ids).order('id').range(a, b))) : [],
        scope.operacional ? fonte('Cronograma', () => ler((a, b) => supabase.from('cronograma_atividades').select('*,cronograma_funcionarios(nome),formularios(titulo)', { count: 'exact' }).in('unidade_id', ids).eq('ativo', true).order('id').range(a, b))) : [],
        scope.operacional ? fonte('Rotinas', () => ler((a, b) => supabase.from('rotinas').select('*', { count: 'exact' }).in('unidade_id', ids).order('id').range(a, b))) : [],
        scope.operacional ? fonte('Equipe', () => ler((a, b) => supabase.from('cronograma_funcionarios').select('id,nome,unidade_id,user_id,setor,turno', { count: 'exact' }).in('unidade_id', ids).eq('ativo', true).order('id').range(a, b))) : [],
      ]);
      out.tasks = tasks as unknown as Task[];
      out.atividades = atividades as unknown as BaseLeitura['atividades'];
      out.rotinas = rotinas as unknown as Rotina[];
      out.funcionarios = funcionarios as FuncionarioLeitura[];
      const [subtarefas, checklist] = await Promise.all([
        fonte('Checklist de tarefas', () => porIds(out.tasks.map(t => t.id), (keys, a, b) => supabase.from('task_subtasks').select('id,task_id,titulo,concluido,ordem', { count: 'exact' }).in('task_id', keys).order('id').range(a, b))),
        fonte('Checklist de rotinas', () => porIds(out.rotinas.map(r => r.id), (keys, a, b) => supabase.from('rotina_atividades').select('*', { count: 'exact' }).in('rotina_id', keys).order('id').range(a, b))),
      ]);
      out.subtarefas = subtarefas;
      out.checklist = checklist as RotinaAtividade[];
      return out;
    },
  });
  const periodo = useQuery({
    queryKey: ['gestao-operacional-teste', 'ocorrencias', user?.id, ids.join(','), inicio, fim, scope.operacional, scope.pendencias],
    enabled: enabled && scope.operacional && periodoValido(inicio, fim), staleTime: 15_000, retry: 1,
    queryFn: async (): Promise<PeriodoLeitura> => {
      const out = periodoVazio();
      async function fonte<T>(nome: string, action: () => Promise<T[]>): Promise<T[]> {
        try { return await action(); } catch { out.errors.push(nome); return []; }
      }
      const [exec, rot, pend] = await Promise.all([
        fonte('Execuções do cronograma', () => ler((a, b) => supabase.from('ops_execucoes').select('*', { count: 'exact' }).in('unidade_id', ids).gte('data_execucao', inicio).lte('data_execucao', fim).order('id').range(a, b))),
        fonte('Confirmações de rotinas', () => ler((a, b) => supabase.from('rotina_execucoes').select('*', { count: 'exact' }).in('unidade_id', ids).gte('data_execucao', inicio).lte('data_execucao', fim).order('id').range(a, b))),
        scope.pendencias && unidadesFormulario.length ? fonte('Pendências', () => ler((a, b) => supabase.from('operacional_pendencias').select('id,unidade,descricao,categoria,status,prazo,data,source_tabela,source_id', { count: 'exact' }).in('unidade', unidadesFormulario).gte('data', inicio).lte('data', fim).order('id').range(a, b))) : [],
      ]);
      out.execucoes = exec as unknown as OpsExecucao[];
      out.rotinaExecucoes = rot as ExecucaoRotinaLeitura[];
      out.pendencias = pend.map(p => ({ ...p, unidade_id: idUnidadeOperacional(p.unidade, ids), descricao: p.descricao || p.categoria }));
      if (scope.pendencias && ids.some(id => !valoresUnidadesOperacionais([id]).length)) out.errors.push('Pendências (unidade sem mapeamento de formulário)');
      return out;
    },
  });
  const empty = baseVazia(), emptyPeriodo = periodoVazio();
  // Disabled/unscoped queries must never render a previous account's results.
  const data = enabled ? base.data || empty : empty;
  const occurrences = enabled && scope.operacional && periodoValido(inicio, fim) ? periodo.data || emptyPeriodo : emptyPeriodo;
  return { ...data, ...occurrences, errors: [...data.errors, ...occurrences.errors], scope, unidadeIds: ids,
    isLoading: enabled && (base.isPending || (scope.operacional && periodoValido(inicio, fim) && periodo.isPending)),
    isFetching: base.isFetching || periodo.isFetching,
    atualizadoEm: base.dataUpdatedAt && (!scope.operacional || periodo.dataUpdatedAt) ? Math.min(base.dataUpdatedAt, scope.operacional ? periodo.dataUpdatedAt : base.dataUpdatedAt) : null,
    refetch: () => Promise.all([base.refetch(), ...(scope.operacional && periodoValido(inicio, fim) ? [periodo.refetch()] : [])]),
  };
}