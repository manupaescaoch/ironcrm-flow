import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { modulosLigados, type ModuloCache } from '@/lib/cacheConsultas';

// Só a lista de telas ligadas (não é dado de aluno); permite começar rápido na próxima visita.
const CHAVE_LOCAL = 'evo-cache-local-modulos';

function lerUltimoValor(): unknown {
  try {
    const bruto = localStorage.getItem(CHAVE_LOCAL);
    return bruto ? JSON.parse(bruto) : null;
  } catch {
    return null;
  }
}

/**
 * Chave liga/desliga por tela, lida do servidor (app_config.cache_local_modulos).
 * Falha ou ausência = desligado, ou seja, o comportamento antigo.
 */
export function useCacheLocal(modulo: ModuloCache): boolean {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: ['cache-local-modulos'],
    enabled: !!user,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('app_config')
        .select('valor')
        .eq('chave', 'cache_local_modulos')
        .maybeSingle();
      if (error) throw error;
      let valor: unknown = null;
      try { valor = data?.valor ? JSON.parse(data.valor) : null; } catch { valor = null; }
      try { localStorage.setItem(CHAVE_LOCAL, JSON.stringify(valor)); } catch { /* sem espaço: ignora */ }
      return valor;
    },
  });
  const valor = data !== undefined ? data : lerUltimoValor();
  return modulosLigados(valor).has(modulo);
}
