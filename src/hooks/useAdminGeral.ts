import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

/** Confirma no servidor se a conta é o administrador geral. Falha de leitura nunca libera acesso. */
export function useAdminGeral() {
  const { user, userRole } = useAuth();
  return useQuery({
    queryKey: ['seguranca-admin-geral', user?.id ?? null],
    enabled: !!user && userRole === 'admin',
    staleTime: 10 * 60_000,
    retry: 2,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('seguranca_admin_geral', { _uid: user!.id });
      if (error) throw error;
      return data === true;
    },
  });
}
