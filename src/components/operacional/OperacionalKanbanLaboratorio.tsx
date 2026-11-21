import { TarefasKanban } from '@/components/tarefas/TarefasKanban';
import type { Task } from '@/hooks/useTarefasData';
import type { ItemLab } from '@/lib/gestaoOperacionalLaboratorio';

/** Reuse the original board, but no production hook/notification is instantiated. */
export function OperacionalKanbanLaboratorio({ itens, abrir, mudar }: {
  itens: ItemLab[]; abrir: (i: ItemLab) => void; mudar: (i: ItemLab, status: Task['status']) => Promise<void>;
}) {
  const tasks: Task[] = itens.map(i => ({ id: i.id, titulo: i.titulo, descricao: null, responsavel: i.responsavel,
    setor: '', prioridade: 'media', status: i.status as Task['status'], prazo: i.prazo, hora_prazo: null,
    unidade_id: i.unidade, created_by: null, created_at: '', updated_at: '', concluida_em: null,
    arquivada: i.arquivada, recorrencia: i.frequencia, recorrencia_fim: i.fim, notificado_24h: false, notificado_prazo: false }));
  const progress = Object.fromEntries(itens.map(i => [i.id, { completed: i.checklist.filter(c => c.concluido).length, total: i.checklist.length }]));
  return <TarefasKanban tasks={tasks} progressById={progress} onTaskClick={task => {
    const item = itens.find(i => i.id === task.id); if (item) abrir(item);
  }} onStatusChange={async (id, status) => {
    const item = itens.find(i => i.id === id); if (item) await mudar(item, status);
  }} />;
}