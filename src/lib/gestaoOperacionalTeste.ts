import { paginaPermitida } from './paginasPermitidas';
import { parseDateOnly, formatDateLocal, getTodayInBrasilia } from './brasilia';
import type { Task } from '@/hooks/useTarefasData';
import type { CronogramaAtividade } from '@/hooks/useCronogramaAtividades';
import type { Rotina } from '@/hooks/useRotinasData';
import type { OpsExecucao } from '@/hooks/useOpsExecucao';

// Exact legacy schedule predicate, shared with the original daily composition.
export function rotinaAplicaNoDia(frequencia: string | null, dayKey: string): boolean {
  const freq = frequencia || 'diaria';
  return freq.startsWith('semanal:') ? (freq.split(':')[1]?.split(',') || []).includes(dayKey) : true;
}
export function prioridadeRotina(p: string | null): string {
  return p === 'media' || !p ? 'normal' : p;
}
export function escopoGestaoTeste(paginas: string[] | null, role: string | null) {
  const tarefas = paginaPermitida('/tarefas', paginas);
  const operacional = paginaPermitida('/operacional', paginas);
  return { tarefas, operacional, relatorios: operacional && role === 'admin',
    pendencias: operacional && ['admin', 'coordenador', 'gerente'].includes(role || '') };
}
export function unidadesDoEscopo(alvo: string, permitidas: string[]) {
  return alvo === 'rede' ? [...new Set(permitidas)].sort() : permitidas.includes(alvo) ? [alvo] : [];
}
export function periodoValido(inicio: string, fim: string) {
  const a = parseDateOnly(inicio), b = parseDateOnly(fim);
  if (!a || !b || formatDateLocal(a) !== inicio || formatDateLocal(b) !== fim) return false;
  const dias = (b.getTime() - a.getTime()) / 86400000;
  return dias >= 0 && dias < 93;
}
export type OrigemOperacional = 'tarefa' | 'atividade' | 'rotina' | 'pendencia';
export interface ItemOperacional {
  chave: string; origem: OrigemOperacional; id: string; unidade_id: string;
  titulo: string; setor: string | null; responsavel: string | null; colaborador_id: string | null;
  dia: string | null; horario: string | null; status: string; prioridade: string;
  turno: string | null; programacaoVerificada: boolean;
  descricao?: string | null; source_tabela?: string | null; source_id?: string | null;
}
export interface PendenciaOperacional {
  id: string; unidade_id: string | null; descricao: string; categoria: string; status: string;
  prazo: string | null; data: string; source_tabela: string; source_id: string;
}
export interface ExecucaoRotinaLeitura {
  id: string; rotina_id: string; atividade_id: string | null; data_execucao: string;
  concluida: boolean; concluida_em: string | null; observacao?: string | null; foto_url?: string | null;
}
export function diasDoPeriodo(inicio: string, fim: string) {
  if (!periodoValido(inicio, fim)) return [];
  const a = parseDateOnly(inicio), b = parseDateOnly(fim);
  if (!a || !b) return [];
  const dias: Date[] = [];
  for (const d = new Date(a); d <= b; d.setDate(d.getDate() + 1)) dias.push(new Date(d));
  return dias;
}
function statusComPrazo(status: string, dia: string, horario: string | null, now: Date) {
  if (['concluida', 'cancelada'].includes(status)) return status;
  if (!horario) return status;
  const alvo = Date.parse(`${dia}T${horario.slice(0, 5)}:00-03:00`);
  return alvo < now.getTime() ? 'atrasada' : status;
}
export function itemDeTarefa(t: Task, now = new Date()): ItemOperacional {
  const dia = t.prazo?.slice(0, 10) || null;
  const vencida = dia && t.status !== 'concluida' && (dia < getTodayInBrasilia(now) ||
    (t.hora_prazo && statusComPrazo(t.status, dia, t.hora_prazo, now) === 'atrasada'));
  return { chave: `tarefa:${t.id}`, origem: 'tarefa', id: t.id, unidade_id: t.unidade_id,
    titulo: t.titulo, setor: t.setor, responsavel: t.responsavel, colaborador_id: null,
    dia, horario: t.hora_prazo, status: vencida ? 'atrasada' : t.status,
    prioridade: t.prioridade, turno: null, programacaoVerificada: true, descricao: t.descricao };
}
export function consolidarOperacional(input: {
  tasks: Task[]; atividades: Array<CronogramaAtividade & { turno?: string | null }>;
  rotinas: Rotina[]; execucoes: OpsExecucao[]; rotinaExecucoes: ExecucaoRotinaLeitura[];
  pendencias: PendenciaOperacional[]; inicio: string; fim: string; unidadeIds: string[]; now?: Date;
}) {
  const now = input.now || new Date();
  const permitidas = new Set(input.unidadeIds);
  const itens: ItemOperacional[] = input.tasks.filter(t => permitidas.has(t.unidade_id) && !t.arquivada).map(t => itemDeTarefa(t, now));
  const exec = new Map(input.execucoes.map(e => [`${e.atividade_id}:${e.data_execucao}`, e]));
  const globalRotina = new Map<string, ExecucaoRotinaLeitura[]>();
  for (const e of input.rotinaExecucoes.filter(e => !e.atividade_id)) {
    const key = `${e.rotina_id}:${e.data_execucao}`;
    globalRotina.set(key, [...(globalRotina.get(key) || []), e]);
  }
  const dayKeys = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
  for (const date of diasDoPeriodo(input.inicio, input.fim)) {
    const dia = formatDateLocal(date);
    for (const a of input.atividades.filter(a => permitidas.has(a.unidade_id) && a.ativo && a.status !== 'cancelada' && (a.dia_semana == null || a.dia_semana === date.getDay()))) {
      const e = exec.get(`${a.id}:${dia}`);
      itens.push({ chave: `atividade:${a.id}:${dia}`, origem: 'atividade', id: a.id, unidade_id: a.unidade_id,
        titulo: a.titulo, setor: a.setor || null, responsavel: a.cronograma_funcionarios?.nome || null,
        colaborador_id: a.responsavel_id, dia, horario: a.prazo || a.horario,
        status: statusComPrazo(e?.status || 'pendente', dia, a.prazo || a.horario, now),
        prioridade: a.prioridade || 'normal', turno: a.turno || null,
        programacaoVerificada: dia >= getTodayInBrasilia(now) || !!e,
        descricao: a.descricao || a.instrucao || a.mensagem });
    }
    for (const r of input.rotinas.filter(r => permitidas.has(r.unidade_id) && r.ativo && !r.arquivada && rotinaAplicaNoDia(r.frequencia, dayKeys[date.getDay()]))) {
      const rows = globalRotina.get(`${r.id}:${dia}`) || [];
      const verificada = (!r.frequencia || r.frequencia === 'diaria' || r.frequencia.startsWith('semanal:')) && rows.length <= 1 && (dia >= getTodayInBrasilia(now) || rows.length === 1);
      itens.push({ chave: `rotina:${r.id}:${dia}`, origem: 'rotina', id: r.id, unidade_id: r.unidade_id,
        titulo: r.nome, setor: r.setor, responsavel: r.responsavel_principal, colaborador_id: null,
        dia, horario: r.horario_esperado, prioridade: prioridadeRotina(r.prioridade), turno: null,
        status: !verificada ? 'a_verificar' : rows[0]?.concluida ? 'concluida' : statusComPrazo('pendente', dia, r.horario_esperado, now),
        programacaoVerificada: verificada, descricao: r.descricao });
    }
  }
  const refs = new Set(itens.map(i => `${({ tarefa: 'tasks', atividade: 'cronograma_atividades', rotina: 'rotinas', pendencia: 'operacional_pendencias' })[i.origem]}:${i.id}`));
  const alertas = input.pendencias.filter(p => p.unidade_id && permitidas.has(p.unidade_id) && !['resolvido', 'resolvida'].includes(p.status)).map(p => ({
    chave: `pendencia:${p.source_tabela}:${p.source_id}:${p.categoria}`, origem: 'pendencia' as const,
    id: p.id, unidade_id: p.unidade_id || '', titulo: p.descricao, setor: null, responsavel: null,
    colaborador_id: null, dia: p.prazo || p.data, horario: null, status: p.status === 'vencido' ? 'atrasada' : p.status,
    prioridade: 'normal', turno: null, programacaoVerificada: true, source_tabela: p.source_tabela, source_id: p.source_id,
  }));
  for (const a of alertas) if (!refs.has(`${a.source_tabela}:${a.source_id}`)) itens.push(a);
  return { itens: [...new Map(itens.map(i => [i.chave, i])).values()], alertas: [...new Map(alertas.map(i => [i.chave, i])).values()] };
}
export function resumirItens(itens: ItemOperacional[]) {
  const unicos = [...new Map(itens.map(i => [i.chave, i])).values()];
  const certos = unicos.filter(i => i.programacaoVerificada);
  return { total: certos.length, concluidas: certos.filter(i => i.status === 'concluida').length,
    atrasadas: certos.filter(i => i.status === 'atrasada').length,
    pendentes: certos.filter(i => !['concluida', 'cancelada'].includes(i.status)).length,
    aVerificar: unicos.length - certos.length };
}