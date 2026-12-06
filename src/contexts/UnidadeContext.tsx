import type React from 'react';
import { createContext, useContext, useEffect, useState, ReactNode, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { criarSequencia, lerComTentativas } from '@/lib/papelUsuario';

export interface Unidade {
  id: string;
  nome: string;
  slug: string;
  ativo: boolean;
}

interface UnidadeContextType {
  unidades: Unidade[];
  unidadesPermitidas: Unidade[];
  unidadeAtual: Unidade | null;
  setUnidadeAtual: (unidade: Unidade) => void;
  loading: boolean;
  hasMultipleUnidades: boolean;
  /** Leitura das unidades falhou após as tentativas (a lista anterior, se houver, é mantida). */
  erro: boolean;
  tentarNovamente: () => void;
}

// Mantém o mesmo contexto entre recargas do editor, para a tela não quebrar ao salvar arquivos.
const UnidadeContext: React.Context<UnidadeContextType | undefined> =
  import.meta.hot?.data.UnidadeContext ?? createContext<UnidadeContextType | undefined>(undefined);
if (import.meta.hot) import.meta.hot.data.UnidadeContext = UnidadeContext;

// Local storage key for persisting selected unit
const STORAGE_KEY = 'iron-crm-unidade-atual';

export function UnidadeProvider({ children }: { children: ReactNode }) {
  const { user, isAdmin, loading: authLoading, userRole, papelStatus } = useAuth();
  const [unidades, setUnidades] = useState<Unidade[]>([]);
  const [unidadesPermitidas, setUnidadesPermitidas] = useState<Unidade[]>([]);
  const [unidadeAtual, setUnidadeAtualState] = useState<Unidade | null>(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(false);
  // Logo após entrar, o papel ainda não chegou e uma leitura "não admin" começa antes da de admin.
  // Só a leitura mais recente pode gravar o resultado; respostas antigas são descartadas.
  const sequencia = useRef(criarSequencia()).current;

  const fetchUnidades = useCallback(async () => {
    const vigente = sequencia.nova();
    if (!user) {
      setLoading(false);
      return;
    }
    // Só monta a lista depois que o servidor confirmou o papel: nunca a lista de usuário comum por engano.
    if (papelStatus !== 'ok') {
      setLoading(papelStatus === 'carregando');
      return;
    }
    setLoading(true);
    setErro(false);

    try {
      const rTodas = await lerComTentativas(() =>
        supabase.from('unidades').select('*').eq('ativo', true).order('nome'));

      if (!vigente()) return;

      if (!rTodas.ok) {
        console.error('Falha ao ler as unidades');
        setErro(true);
        setLoading(false);
        return;
      }
      const todasUnidades = rTodas.valor as Unidade[] | null;

      setUnidades(todasUnidades || []);
      setUnidadeAtualState((atual) => atual && !(todasUnidades || []).some((u) => u.id === atual.id) ? null : atual);

      // If admin, has access to all units
      if (isAdmin) {
        setUnidadesPermitidas(todasUnidades || []);
        
        // Restore from localStorage or default to first unit
        const savedUnidadeId = localStorage.getItem(STORAGE_KEY);
        const savedUnidade = todasUnidades?.find(u => u.id === savedUnidadeId);
        
        if (savedUnidade) {
          setUnidadeAtualState(savedUnidade);
        } else if (todasUnidades && todasUnidades.length > 0) {
          setUnidadeAtualState(todasUnidades[0]);
        }
        
        setLoading(false);
        return;
      }

      // For non-admin users, fetch their permitted units
      const rVinculos = await lerComTentativas(() =>
        supabase.from('user_unidades').select('unidade_id, is_default').eq('user_id', user.id));

      if (!vigente()) return;

      if (!rVinculos.ok) {
        console.error('Falha ao ler as unidades do usuário');
        setErro(true);
        setLoading(false);
        return;
      }
      const userUnidades = rVinculos.valor as Array<{ unidade_id: string; is_default: boolean | null }> | null;

      // Filter unidades to only those the user has access to
      const unidadeIds = userUnidades?.map(uu => uu.unidade_id) || [];
      const permitidas = todasUnidades?.filter(u => unidadeIds.includes(u.id)) || [];
      setUnidadesPermitidas(permitidas);

      // Find default unit or use first permitted
      const defaultUserUnidade = userUnidades?.find(uu => uu.is_default);
      const defaultUnidade = defaultUserUnidade 
        ? permitidas.find(u => u.id === defaultUserUnidade.unidade_id)
        : permitidas[0];

      // Check localStorage first
      const savedUnidadeId = localStorage.getItem(STORAGE_KEY);
      const savedUnidade = permitidas.find(u => u.id === savedUnidadeId);
      
      if (savedUnidade) {
        setUnidadeAtualState(savedUnidade);
      } else if (defaultUnidade) {
        setUnidadeAtualState(defaultUnidade);
      } else {
        setUnidadeAtualState(null);
      }
    } catch (error) {
      console.error('Error in fetchUnidades:', error);
      if (vigente()) setErro(true);
    } finally {
      if (vigente()) setLoading(false);
    }
    // Depende só do id: renovar o login não deve reler as unidades.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, isAdmin, userRole, papelStatus]);

  // Outra conta na mesma aba: nada da lista anterior pode aparecer para ela.
  const usuarioDaLista = useRef<string | null>(null);
  useEffect(() => {
    const id = user?.id ?? null;
    if (usuarioDaLista.current !== null && usuarioDaLista.current !== id) {
      setUnidades([]);
      setUnidadesPermitidas([]);
      setUnidadeAtualState(null);
      setErro(false);
    }
    usuarioDaLista.current = id;
  }, [user?.id]);

  useEffect(() => {
    if (!authLoading) {
      fetchUnidades();
    }
  }, [authLoading, fetchUnidades]);

  useEffect(() => {
    const aoFocar = () => fetchUnidades();
    window.addEventListener('focus', aoFocar);
    return () => window.removeEventListener('focus', aoFocar);
  }, [fetchUnidades]);

  const tentarNovamente = useCallback(() => {
    fetchUnidades();
  }, [fetchUnidades]);

  const setUnidadeAtual = useCallback((unidade: Unidade) => {
    if (!unidade.ativo) {
      setUnidadeAtualState(null);
      localStorage.removeItem(STORAGE_KEY);
      return;
    }
    setUnidadeAtualState(unidade);
    localStorage.setItem(STORAGE_KEY, unidade.id);
  }, []);

  const hasMultipleUnidades = unidadesPermitidas.length > 1;

  return (
    <UnidadeContext.Provider value={{
      unidades,
      unidadesPermitidas,
      unidadeAtual,
      setUnidadeAtual,
      loading,
      hasMultipleUnidades,
      erro,
      tentarNovamente,
    }}>
      {children}
    </UnidadeContext.Provider>
  );
}

export function useUnidade() {
  const context = useContext(UnidadeContext);
  if (context === undefined) {
    throw new Error('useUnidade must be used within an UnidadeProvider');
  }
  return context;
}
