import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { cacheRetratos } from '@/lib/cacheConsultas';

/** Ao sair ou trocar de conta na mesma aba, apaga tudo o que foi lido pela conta anterior. */
export function LimparCacheAoTrocarUsuario() {
  const { user, loading } = useAuth();
  const queryClient = useQueryClient();
  const anterior = useRef<string | null>(null);
  const id = user?.id ?? null;

  useEffect(() => {
    if (loading) return;
    if (anterior.current && anterior.current !== id) {
      queryClient.clear();
      cacheRetratos.limpar();
    }
    anterior.current = id;
  }, [id, loading, queryClient]);

  return null;
}
