import { useCallback, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useOperacionalClient } from '@/contexts/OperacionalComandosContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';

export interface TaskNotification {
  id: string;
  task_id: string | null;
  user_id: string;
  tipo: string;
  titulo: string;
  mensagem: string | null;
  lida: boolean;
  created_at: string;
}

/**
 * Avisos do sino. A lista fica no cache de consultas da aba (por usuário), então trocar de
 * página não relê o banco; novos avisos chegam em tempo real e marcar como lido atualiza o cache.
 */
const SEM_AVISOS: TaskNotification[] = [];

export function useTaskNotifications() {
  const supabase = useOperacionalClient();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id;
  const chave = ['task-notifications', userId ?? null] as const;

  const { data, isLoading, refetch } = useQuery({
    queryKey: chave,
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async (): Promise<TaskNotification[]> => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from('task_notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) {
        console.error('Error fetching notifications:', error);
        throw error;
      }
      return (data || []) as TaskNotification[];
    },
  });
  const notifications = userId ? data ?? SEM_AVISOS : SEM_AVISOS;
  const unreadCount = notifications.filter((n) => !n.lida).length;

  const atualizar = useCallback(
    (fn: (lista: TaskNotification[]) => TaskNotification[]) => {
      queryClient.setQueryData<TaskNotification[]>(['task-notifications', userId ?? null], (atual) => fn(atual ?? []));
    },
    [queryClient, userId],
  );

  // Mark notification as read
  const markAsRead = useCallback(async (notificationId: string) => {
    if (!userId) return;
    try {
      const { error } = await supabase
        .from('task_notifications')
        .update({ lida: true })
        .eq('id', notificationId)
        .eq('user_id', userId);
      if (error) {
        console.error('Error marking notification as read:', error);
        return;
      }
      atualizar((lista) => lista.map((n) => (n.id === notificationId ? { ...n, lida: true } : n)));
    } catch (err) {
      console.error('Error in markAsRead:', err);
    }
  }, [userId, atualizar]);

  // Mark all as read
  const markAllAsRead = useCallback(async () => {
    if (!userId) return;
    try {
      const { error } = await supabase
        .from('task_notifications')
        .update({ lida: true })
        .eq('user_id', userId)
        .eq('lida', false);
      if (error) {
        console.error('Error marking all as read:', error);
        return;
      }
      atualizar((lista) => lista.map((n) => ({ ...n, lida: true })));
    } catch (err) {
      console.error('Error in markAllAsRead:', err);
    }
  }, [userId, atualizar]);

  // Realtime subscription
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`task_notifications_realtime_${Math.random().toString(36).slice(2)}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'task_notifications',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          const newNotification = payload.new as TaskNotification;
          // Dois sinos (menu e topo) assinam o mesmo aviso: entra uma vez só.
          atualizar((lista) => (lista.some((n) => n.id === newNotification.id) ? lista : [newNotification, ...lista]));

          // Invalidate tasks query to refresh if needed
          queryClient.invalidateQueries({ queryKey: ['tasks'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, queryClient, atualizar]);

  return {
    notifications,
    unreadCount,
    loading: !!userId && isLoading,
    markAsRead,
    markAllAsRead,
    refetch: async () => { await refetch(); },
  };
}
