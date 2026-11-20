import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useUnidade } from '@/contexts/UnidadeContext';
import { useAuth } from '@/contexts/AuthContext';

const VAZIO: UnidadeUser[] = [];

export interface UnidadeUser {
  id: string;
  name: string;
  email: string;
}

/**
 * Hook to fetch users that belong to the current unit
 * Uses user_unidades table to get user_ids, then fetches names via edge function.
 * O resultado fica no cache da aba por usuário + unidade (5 min), para que abrir modais de
 * tarefa/reunião/rotina não chame a função de usuários de novo a cada abertura.
 */
export function useUnidadeUsers() {
  const { unidadeAtual } = useUnidade();
  const { user } = useAuth();

  const query = useQuery({
    queryKey: ['unidade-users', user?.id ?? null, unidadeAtual?.id ?? null],
    enabled: !!unidadeAtual?.id,
    staleTime: 5 * 60_000,
    retry: false,
    queryFn: async (): Promise<UnidadeUser[]> => {
      // Get user IDs associated with this unit
      const { data: userUnidades, error: unidadesError } = await supabase
        .from('user_unidades')
        .select('user_id')
        .eq('unidade_id', unidadeAtual!.id);

      if (unidadesError) throw unidadesError;
      if (!userUnidades || userUnidades.length === 0) return [];

      // Get session for auth
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session?.access_token) return [];

      // Call list-users edge function to get user details
      const { data, error: fnError } = await supabase.functions.invoke('list-users', {
        headers: {
          Authorization: `Bearer ${sessionData.session.access_token}`,
        },
      });

      if (fnError || data?.error) {
        // If not admin, just use empty list - users can type manually
        console.log('Could not fetch users list (admin only):', fnError || data?.error);
        return [];
      }

      // Filter to only users in this unit
      const userIds = new Set(userUnidades.map(uu => uu.user_id));
      return (data?.users || [])
        .filter((u: any) => userIds.has(u.id))
        .map((u: any) => ({
          id: u.id,
          name: (u.name || u.email?.split('@')[0] || 'Usuário').toUpperCase(),
          email: u.email || '',
        }));
    },
  });

  return {
    users: unidadeAtual ? query.data ?? VAZIO : VAZIO,
    loading: !!unidadeAtual && query.isLoading,
    error: query.error ? (query.error as Error).message : null,
    refetch: async () => { await query.refetch(); },
  };
}
