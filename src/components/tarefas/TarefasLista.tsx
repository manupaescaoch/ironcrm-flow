import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Pencil, Eye, Trash2, ArrowUpDown, Archive, ArchiveRestore, AlertTriangle } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';
import { Task, PRIORIDADES, STATUS_CONFIG } from '@/hooks/useTarefasData';
import { useAuth } from '@/contexts/AuthContext';
import { isPast, isToday } from 'date-fns';
import { parseDateOnly } from '@/lib/brasilia';

interface TarefasListaProps {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onArchiveTask: (taskId: string) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  showArchived?: boolean;
  onUnarchiveTask?: (taskId: string) => Promise<void>;
  readOnly?: boolean;
}

type SortField = 'titulo' | 'responsavel' | 'prioridade' | 'prazo' | 'status';
type SortOrder = 'asc' | 'desc';

export function TarefasLista({
  tasks,
  onTaskClick,
  onArchiveTask,
  onDeleteTask,
  showArchived = false,
  onUnarchiveTask,
  readOnly = false,
}: TarefasListaProps) {
  const { isAdmin } = useAuth();
  const [filterResponsavel, setFilterResponsavel] = useState('all');
  const [filterPrioridade, setFilterPrioridade] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortField, setSortField] = useState<SortField>('prazo');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  const responsaveis = useMemo(
    () => [...new Set(tasks.map((t) => t.responsavel))].sort(),
    [tasks]
  );

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (filterResponsavel !== 'all' && task.responsavel !== filterResponsavel)
        return false;
      if (filterPrioridade !== 'all' && task.prioridade !== filterPrioridade)
        return false;
      if (filterStatus !== 'all' && task.status !== filterStatus) return false;
      return true;
    });
  }, [tasks, filterResponsavel, filterPrioridade, filterStatus]);

  const sortedTasks = useMemo(() => {
    return [...filteredTasks].sort((a, b) => {
      let comparison = 0;

      switch (sortField) {
        case 'titulo':
          comparison = a.titulo.localeCompare(b.titulo);
          break;
        case 'responsavel':
          comparison = a.responsavel.localeCompare(b.responsavel);
          break;
        case 'prioridade':
          const prioridadeOrder = { alta: 0, media: 1, baixa: 2 };
          comparison = prioridadeOrder[a.prioridade] - prioridadeOrder[b.prioridade];
          break;
        case 'status':
          const statusOrder = { a_fazer: 0, em_andamento: 1, aguardando: 2, concluida: 3 };
          comparison = statusOrder[a.status] - statusOrder[b.status];
          break;
        case 'prazo':
          if (!a.prazo && !b.prazo) comparison = 0;
          else if (!a.prazo) comparison = 1;
          else if (!b.prazo) comparison = -1;
          else comparison = new Date(a.prazo).getTime() - new Date(b.prazo).getTime();
          break;
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });
  }, [filteredTasks, sortField, sortOrder]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const getPrioridadeConfig = (prioridade: string) =>
    PRIORIDADES.find((p) => p.value === prioridade);

  const getStatusConfig = (status: string) =>
    STATUS_CONFIG.find((s) => s.value === status);

  const isOverdue = (task: Task) => {
    if (!task.prazo || task.status === 'concluida') return false;
    const prazoDate = (readOnly ? parseDateOnly(task.prazo) : null) || new Date(task.prazo);
    return isPast(prazoDate) && !isToday(prazoDate);
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-3 p-4 bg-muted/30 rounded-lg border">
        <Select value={filterResponsavel} onValueChange={setFilterResponsavel}>
          <SelectTrigger aria-label="Responsável" className="w-[180px]">
            <SelectValue placeholder="Responsável" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos responsáveis</SelectItem>
            {responsaveis.map((resp) => (
              <SelectItem key={resp} value={resp}>
                {resp}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>


        <Select value={filterPrioridade} onValueChange={setFilterPrioridade}>
          <SelectTrigger aria-label="Prioridade" className="w-[160px]">
            <SelectValue placeholder="Prioridade" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas prioridades</SelectItem>
            {PRIORIDADES.map((p) => (
              <SelectItem key={p.value} value={p.value}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger aria-label="Status" className="w-[160px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos status</SelectItem>
            {STATUS_CONFIG.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-lg border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead aria-sort={sortField === 'titulo' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'} className="hover:bg-muted/50">
                <Button variant="ghost" className="h-auto p-0 justify-start text-inherit" onClick={() => handleSort('titulo')}>
                  Título<ArrowUpDown className="w-4 h-4" />
                </Button>
              </TableHead>
              <TableHead aria-sort={sortField === 'responsavel' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'} className="hover:bg-muted/50">
                <Button variant="ghost" className="h-auto p-0 justify-start text-inherit" onClick={() => handleSort('responsavel')}>
                  Responsável<ArrowUpDown className="w-4 h-4" />
                </Button>
              </TableHead>
              <TableHead aria-sort={sortField === 'prioridade' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'} className="hover:bg-muted/50">
                <Button variant="ghost" className="h-auto p-0 justify-start text-inherit" onClick={() => handleSort('prioridade')}>
                  Prioridade<ArrowUpDown className="w-4 h-4" />
                </Button>
              </TableHead>
              <TableHead aria-sort={sortField === 'prazo' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'} className="hover:bg-muted/50">
                <Button variant="ghost" className="h-auto p-0 justify-start text-inherit" onClick={() => handleSort('prazo')}>
                  Prazo<ArrowUpDown className="w-4 h-4" />
                </Button>
              </TableHead>
              <TableHead aria-sort={sortField === 'status' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'} className="hover:bg-muted/50">
                <Button variant="ghost" className="h-auto p-0 justify-start text-inherit" onClick={() => handleSort('status')}>
                  Status<ArrowUpDown className="w-4 h-4" />
                </Button>
              </TableHead>
              <TableHead className="w-[100px]">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedTasks.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="h-24 text-center text-muted-foreground"
                >
                  Nenhuma tarefa encontrada
                </TableCell>
              </TableRow>
            ) : (
              sortedTasks.map((task) => {
                const prioridadeConfig = getPrioridadeConfig(task.prioridade);
                const statusConfig = getStatusConfig(task.status);
                const taskIsOverdue = isOverdue(task);

                return (
                  <TableRow 
                    key={task.id} 
                    className={cn(
                      'hover:bg-muted/50',
                      task.arquivada && 'opacity-60',
                      taskIsOverdue && 'bg-red-500/5'
                    )}
                  >
                    <TableCell className="font-medium max-w-[250px]">
                      <div className="flex items-center gap-2">
                        {taskIsOverdue && (
                          <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
                        )}
                        {task.arquivada && (
                          <Archive className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                        )}
                        <span className="truncate">{task.titulo}</span>
                      </div>
                    </TableCell>
                    <TableCell>{task.responsavel}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn('text-xs', prioridadeConfig?.color)}
                      >
                        {prioridadeConfig?.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className={cn(taskIsOverdue && 'text-red-500 font-medium')}>
                        {task.prazo
                          ? format((readOnly ? parseDateOnly(task.prazo) : null) || new Date(task.prazo), 'dd/MM/yyyy', {
                              locale: ptBR,
                            })
                          : '-'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div
                          className={cn(
                            'w-2 h-2 rounded-full',
                            statusConfig?.color
                          )}
                        />
                        <span className="text-sm">{task.fu_tecnico_status ? ({ pendente: 'Pendente', em_andamento: 'Em andamento', concluido: 'Concluído', dispensado: 'Dispensado', cancelado: 'Cancelado' })[task.fu_tecnico_status] : statusConfig?.label}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => onTaskClick(task)}
                          aria-label={readOnly ? `Consultar ${task.titulo}` : `Editar ${task.titulo}`}
                        >
                          {readOnly ? <Eye className="w-4 h-4" /> : <Pencil className="w-4 h-4" />}
                        </Button>
                        {isAdmin && !readOnly && (
                          <>
                            {task.arquivada && onUnarchiveTask ? (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-primary"
                                onClick={() => onUnarchiveTask(task.id)}
                                title="Restaurar tarefa"
                              >
                                <ArchiveRestore className="w-4 h-4" />
                              </Button>
                            ) : (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-muted-foreground hover:text-amber-600"
                                    title="Arquivar tarefa"
                                  >
                                    <Archive className="w-4 h-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>
                                      Arquivar tarefa?
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                      A tarefa será arquivada e não aparecerá mais na lista principal. Você pode restaurá-la depois.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => onArchiveTask(task.id)}
                                    >
                                      Arquivar
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                            
                            {/* Delete button - permanent deletion */}
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                  title="Excluir tarefa permanentemente"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>
                                    Excluir tarefa permanentemente?
                                  </AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Esta ação não pode ser desfeita. A tarefa será excluída permanentemente do sistema.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                  <AlertDialogAction
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    onClick={() => onDeleteTask(task.id)}
                                  >
                                    Excluir
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
