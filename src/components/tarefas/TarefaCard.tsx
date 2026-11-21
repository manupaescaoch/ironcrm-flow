import { useMemo, useEffect, useState } from 'react';
import { format, isPast, isToday } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { AlertTriangle, Building2, Calendar, CheckSquare, Repeat } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { Task, PRIORIDADES, RECORRENCIA_OPTIONS } from '@/hooks/useTarefasData';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useUnidade } from '@/contexts/UnidadeContext';
import { supabase } from '@/integrations/supabase/client';
import { parseDateOnly } from '@/lib/brasilia';

interface TarefaCardProps {
  task: Task;
  onClick?: () => void;
  isDragging?: boolean;
  compact?: boolean;
  readOnly?: boolean;
  progress?: { completed: number; total: number } | null;
}

interface SubtaskProgress {
  completed: number;
  total: number;
}

export function TarefaCard({ task, onClick, isDragging, compact = false, readOnly = false, progress }: TarefaCardProps) {
  const { unidades } = useUnidade();
  const [subtaskProgress, setSubtaskProgress] = useState<SubtaskProgress | null>(null);
  
  const prioridadeConfig = useMemo(
    () => PRIORIDADES.find((p) => p.value === task.prioridade),
    [task.prioridade]
  );

  const unidadeNome = useMemo(() => {
    const unidade = unidades.find((u) => u.id === task.unidade_id);
    return unidade?.nome || '';
  }, [unidades, task.unidade_id]);

  const prazoStatus = useMemo(() => {
    if (!task.prazo) return null;
    const prazoDate = (readOnly ? parseDateOnly(task.prazo) : null) || new Date(task.prazo);
    if (task.status === 'concluida') return 'completed';
    if (isPast(prazoDate) && !isToday(prazoDate)) return 'overdue';
    if (isToday(prazoDate)) return 'today';
    return 'upcoming';
  }, [task.prazo, task.status, readOnly]);

  const isOverdue = prazoStatus === 'overdue';

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  const getAvatarColor = (name: string) => {
    const colors = [
      'bg-blue-500',
      'bg-green-500',
      'bg-purple-500',
      'bg-amber-500',
      'bg-red-500',
      'bg-pink-500',
      'bg-indigo-500',
      'bg-teal-500',
    ];
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  // Fetch subtask progress
  useEffect(() => {
    if (progress !== undefined) {
      setSubtaskProgress(progress);
      return;
    }
    const fetchProgress = async () => {
      const { data, error } = await supabase
        .from('task_subtasks')
        .select('concluido')
        .eq('task_id', task.id);

      if (!error && data && data.length > 0) {
        setSubtaskProgress({
          completed: data.filter((s) => s.concluido).length,
          total: data.length,
        });
      } else {
        setSubtaskProgress(null);
      }
    };

    fetchProgress();
  }, [task.id, progress]);

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('taskId', task.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  if (compact) {
    return (
      <div
        className={cn(
          'px-2 py-1 rounded text-xs truncate cursor-pointer',
          'hover:bg-muted/50 transition-colors',
          prioridadeConfig?.color
        )}
        onClick={onClick}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onKeyDown={onClick ? e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } } : undefined}
        title={task.titulo}
      >
        {task.titulo}
      </div>
    );
  }

  return (
    <Card
      className={cn(
        'cursor-pointer transition-all duration-200 hover:shadow-md',
        'border bg-card',
        isDragging && 'opacity-50 rotate-2 scale-105 shadow-lg',
        isOverdue && 'border-red-500/50 bg-red-500/5'
      )}
      draggable={!readOnly}
      onDragStart={handleDragStart}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={onClick ? `Consultar ${task.titulo}` : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } } : undefined}
    >
      <CardContent className="p-3 space-y-2">
        {/* Overdue badge */}
        {isOverdue && (
          <div className="flex items-center gap-1 text-red-500">
            <AlertTriangle className="w-3 h-3" />
            <span className="text-[10px] font-semibold">ATRASADA</span>
          </div>
        )}

        <h4 className="font-medium text-sm line-clamp-2">{task.titulo}</h4>
        {task.fu_tecnico_status && <Badge variant="outline">{({ pendente: 'Pendente', em_andamento: 'Em andamento', concluido: 'Concluído', dispensado: 'Dispensado', cancelado: 'Cancelado' })[task.fu_tecnico_status]}</Badge>}

        <div className="flex flex-wrap gap-1.5 items-center">
          <Badge
            variant="outline"
            className={cn('text-[10px] px-1.5 py-0 h-5', prioridadeConfig?.color)}
          >
            {prioridadeConfig?.label}
          </Badge>
          {task.recorrencia && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5 gap-0.5 text-muted-foreground">
                    <Repeat className="w-2.5 h-2.5" />
                    {(() => {
                      const tipo = task.recorrencia.startsWith('semanal:') ? 'semanal' : task.recorrencia;
                      return RECORRENCIA_OPTIONS.find(o => o.value === tipo)?.label || tipo;
                    })()}
                  </Badge>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Tarefa recorrente: {task.recorrencia.startsWith('semanal:')
                    ? `Semanal (${task.recorrencia.replace('semanal:', '')})`
                    : RECORRENCIA_OPTIONS.find(o => o.value === task.recorrencia)?.label
                  }</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>

        {/* Responsável with avatar */}
        <div className="flex items-center gap-2">
          <div
            className={cn(
              'w-5 h-5 rounded-full flex items-center justify-center text-white text-[8px] font-medium',
              getAvatarColor(task.responsavel)
            )}
          >
            {getInitials(task.responsavel)}
          </div>
          <span className="text-xs text-muted-foreground truncate">
            {task.responsavel}
          </span>
        </div>

        {unidadeNome && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Building2 className="w-3 h-3" />
            <span className="truncate">{unidadeNome}</span>
          </div>
        )}

        {task.prazo && (
          <div
            className={cn(
              'flex items-center gap-2 text-xs',
              prazoStatus === 'overdue' && 'text-red-500 font-medium',
              prazoStatus === 'today' && 'text-amber-500 font-medium',
              prazoStatus === 'upcoming' && 'text-muted-foreground',
              prazoStatus === 'completed' && 'text-muted-foreground line-through'
            )}
          >
            <Calendar className="w-3 h-3" />
            <span>
              {format((readOnly ? parseDateOnly(task.prazo) : null) || new Date(task.prazo), "dd 'de' MMM", { locale: ptBR })}
              {task.hora_prazo && ` às ${task.hora_prazo.slice(0, 5)}`}
            </span>
          </div>
        )}

        {/* Subtask progress */}
        {subtaskProgress && subtaskProgress.total > 0 && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <CheckSquare className="w-3 h-3" />
            <div className="flex items-center gap-1.5">
              <div className="w-12 h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className={cn(
                    'h-full transition-all',
                    subtaskProgress.completed === subtaskProgress.total
                      ? 'bg-green-500'
                      : 'bg-primary'
                  )}
                  style={{
                    width: `${(subtaskProgress.completed / subtaskProgress.total) * 100}%`,
                  }}
                />
              </div>
              <span>
                {subtaskProgress.completed}/{subtaskProgress.total}
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
