import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { leituraAgregadaLigada, modulosLigados, type LeituraAgregada, type ModuloCache } from '@/lib/cacheConsultas';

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

/** Valor da chave app_config.cache_local_modulos (lido do servidor; o último valor fica na aba para começar rápido). */
function useChavesModulos(): unknown {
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
  return data !== undefined ? data : lerUltimoValor();
}

/**
 * Chave liga/desliga por tela, lida do servidor (app_config.cache_local_modulos).
 * Falha ou ausência = desligado, ou seja, o comportamento antigo.
 */
export function useCacheLocal(modulo: ModuloCache): boolean {
  return modulosLigados(useChavesModulos()).has(modulo);
}

/** Leitura somada no banco: ligada salvo `false` explícito no servidor. */
export function useLeituraAgregada(leitura: LeituraAgregada): boolean {
  return leituraAgregadaLigada(useChavesModulos(), leitura);
}
