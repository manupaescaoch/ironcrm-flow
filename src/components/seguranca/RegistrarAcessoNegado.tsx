import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { registrarEventoSeguranca } from '@/lib/segurancaTermo';

/**
 * Informa ao servidor que a conta tentou abrir uma página sem permissão (não altera a navegação).
 * Só registra com o papel já carregado, para o instante logo após entrar não virar falso alerta.
 */
export function RegistrarAcessoNegado() {
  const { pathname } = useLocation();
  const { user, userRole, loading } = useAuth();
  useEffect(() => {
    if (loading || !user || !userRole) return;
    registrarEventoSeguranca('rota_nao_autorizada', { rota: pathname });
  }, [pathname, user, userRole, loading]);
  return null;
}
