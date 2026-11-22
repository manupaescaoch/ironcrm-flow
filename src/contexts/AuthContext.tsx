import type React from 'react';
import { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { sairDesteAparelho } from '@/lib/segurancaTermo';
import { decidirPapel, lerComTentativas, type FalhaLeitura, type PapelConhecido, type PapelStatus, type ResultadoLeitura } from '@/lib/papelUsuario';
import { criarEscopoAcesso, decidirPaginas, type PaginasStatus } from '@/lib/paginasPermitidas';

export type UserRole = 'admin' | 'recepcao' | 'comercial' | 'coordenador' | 'gerente';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  userRole: UserRole | null;
  /** 'ok' só depois que o servidor confirmou o papel (ou há um papel válido anterior da mesma conta). */
  papelStatus: PapelStatus;
  tentarPapelNovamente: () => void;
  userName: string | null;
  mustChangePassword: boolean;
  clearMustChangePassword: () => void;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  isAdmin: boolean;
  isCoordenador: boolean;
  canAccessExecutivo: boolean;
  canAccessComissoes: boolean;
  canAccessRelatorio: boolean;
  canAccessAdminUsers: boolean;
  canEditLead: (leadCreatedBy: string | null) => boolean;
  canEditEscala: boolean;
  /** Páginas liberadas para o usuário; null = sem restrição. */
  paginasPermitidas: string[] | null;
  paginasStatus: PaginasStatus;
}

// Mantém o mesmo contexto entre recargas do editor, para a tela não quebrar ao salvar arquivos.
const AuthContext: React.Context<AuthContextType | undefined> =
  import.meta.hot?.data.AuthContext ?? createContext<AuthContextType | undefined>(undefined);
if (import.meta.hot) import.meta.hot.data.AuthContext = AuthContext;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [papelStatus, setPapelStatus] = useState<PapelStatus>('carregando');
  // Último papel confirmado pelo servidor; uma falha de comunicação nunca o troca por "sem papel".
  const papelConhecido = useRef<PapelConhecido<UserRole> | null>(null);
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [paginasPermitidas, setPaginasPermitidas] = useState<string[] | null>([]);
  const [paginasStatus, setPaginasStatus] = useState<PaginasStatus>('carregando');
  const escopoAcesso = useRef(criarEscopoAcesso());
  const usuarioAtual = useRef<string | null>(null);

  const fetchPaginasPermitidas = async (userId: string) => {
    const resultado = await lerComTentativas(() => supabase
      .from('user_paginas_permitidas')
      .select('paginas')
      .eq('user_id', userId)
      .maybeSingle());
    return decidirPaginas(resultado);
  };

  // O login dispara getSession e onAuthStateChange quase juntos; leituras simultâneas do mesmo
  // usuário reaproveitam a mesma consulta (uma nova só começa depois que a anterior termina).
  const acessoEmCurso = useRef<{ userId: string; p: Promise<void> } | null>(null);
  const senhaEmCurso = useRef<{ userId: string; p: Promise<void> } | null>(null);

  const carregarAcesso = (userId: string) => {
    const atual = escopoAcesso.current.capturar(userId);
    if (!atual()) return Promise.resolve();
    if (acessoEmCurso.current?.userId === userId) return acessoEmCurso.current.p;
    if (papelConhecido.current?.userId !== userId) setPapelStatus('carregando');
    const p = Promise.all([fetchUserRole(userId), fetchPaginasPermitidas(userId)]).then(([resultado, paginas]) => {
      if (!atual()) return;
      const decisao = decidirPapel(papelConhecido.current, userId, resultado);
      if (resultado.ok) papelConhecido.current = { userId, role: decisao.role };
      setUserRole(decisao.role);
      setPapelStatus(decisao.status);
      setPaginasPermitidas(paginas.paginas);
      setPaginasStatus(paginas.status);
      setLoading(false);
    }).finally(() => {
      if (acessoEmCurso.current?.p === p) acessoEmCurso.current = null;
    });
    acessoEmCurso.current = { userId, p };
    return p;
  };

  const fetchMustChangePassword = (userId: string) => {
    if (senhaEmCurso.current?.userId === userId) return senhaEmCurso.current.p;
    const p = lerMustChangePassword(userId).finally(() => {
      if (senhaEmCurso.current?.p === p) senhaEmCurso.current = null;
    });
    senhaEmCurso.current = { userId, p };
    return p;
  };

  const lerMustChangePassword = async (userId: string) => {
    const atual = escopoAcesso.current.capturar(userId);
    try {
      const { data } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      const row = data as unknown as { must_change_password?: boolean } | null;
      if (atual()) setMustChangePassword(row?.must_change_password === true);
    } catch {
      if (atual()) setMustChangePassword(false);
    }
  };

  const converterPapel = (role: string | null | undefined): UserRole | null => {
    if (role === 'admin') return 'admin';
    if (role === 'moderator') return 'recepcao';
    if (role === 'user') return 'comercial';
    if (role === 'coordenador') return 'coordenador';
    if (role === 'gerente') return 'gerente';
    return null;
  };

  // Lê o papel com até 3 tentativas; sessão vencida tenta renovar uma vez antes de pedir novo login.
  const fetchUserRole = async (userId: string) => {
    const r = await lerComTentativas(
      () => supabase.from('user_roles').select('role').eq('user_id', userId).maybeSingle(),
      {
        renovarSessao: async () => {
          if (usuarioAtual.current !== userId) return false;
          const { data, error } = await supabase.auth.refreshSession();
          return !error && !!data.session;
        },
      },
    );
    if (r.ok === true) {
      const lido: ResultadoLeitura<UserRole | null> = { ok: true, valor: converterPapel((r.valor as { role?: string } | null)?.role) };
      return lido;
    }
    const falha = r as FalhaLeitura;
    console.error('Falha ao confirmar o papel do usuário', falha.sessaoExpirada ? '(sessão expirada)' : '');
    return falha;
  };

  const tentarPapelNovamente = () => {
    if (!user) return;
    escopoAcesso.current.invalidar();
    acessoEmCurso.current = null;
    setPapelStatus('carregando');
    setPaginasPermitidas([]);
    setPaginasStatus('carregando');
    carregarAcesso(user.id);
  };

  useEffect(() => {
    let montado = true;
    let eventoRecebido = false;
    const aplicarSessao = (session: Session | null) => {
      if (!montado) return;
      const id = session?.user.id ?? null;
      escopoAcesso.current.trocar(id);
      if (usuarioAtual.current !== id) {
        usuarioAtual.current = id;
        acessoEmCurso.current = null;
        senhaEmCurso.current = null;
        papelConhecido.current = null;
        setUserRole(null);
        setPapelStatus('carregando');
        setPaginasPermitidas([]);
        setPaginasStatus('carregando');
        setMustChangePassword(false);
        setLoading(!!id);
      }
      setSession(session);
      setUser(session?.user ?? null);
      if (id) {
        const atual = escopoAcesso.current.capturar(id);
        setTimeout(() => {
          if (!montado || !atual()) return;
          carregarAcesso(id);
          fetchMustChangePassword(id);
        }, 0);
      } else setLoading(false);
    };
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        eventoRecebido = true;
        aplicarSessao(session);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!eventoRecebido) aplicarSessao(session);
    });

    return () => { montado = false; escopoAcesso.current.invalidar(); subscription.unsubscribe(); };
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signUp = async (email: string, password: string) => {
    const redirectUrl = `${window.location.origin}/`;
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: redirectUrl }
    });
    return { error };
  };

  const signOut = async () => {
    // Sessão já encerrada no servidor: o signOut falha e a sessão guardada precisa ser removida aqui.
    await sairDesteAparelho('global');
  };

  // Permission helpers
  const isAdmin = userRole === 'admin';
  const isCoordenador = userRole === 'coordenador' || userRole === 'gerente';
  const canAccessExecutivo = userRole === 'admin' || userRole === 'coordenador' || userRole === 'gerente';
  const canAccessComissoes = !!userRole;
  const canAccessRelatorio = userRole === 'admin' || userRole === 'coordenador' || userRole === 'gerente';
  const canAccessAdminUsers = userRole === 'admin';
  const canEditEscala = !!userRole;

  // Qualquer usuário autenticado pode editar/excluir leads da(s) unidade(s) a que tem acesso
  // (o isolamento por unidade é garantido no banco via RLS).
  const canEditLead = (_leadCreatedBy: string | null): boolean => {
    return !!user;
  };


  // Get user display name from email
  const userName = user?.email?.split('@')[0] || null;

  const clearMustChangePassword = () => setMustChangePassword(false);

  return (
    <AuthContext.Provider value={{ 
      user, 
      session, 
      loading, 
      userRole,
      papelStatus,
      tentarPapelNovamente,
      userName,
      mustChangePassword,
      clearMustChangePassword,
      signIn, 
      signUp, 
      signOut,
      isAdmin,
      isCoordenador,
      canAccessExecutivo,
      canAccessComissoes,
      canAccessRelatorio,
      canAccessAdminUsers,
      canEditLead,
      canEditEscala,
      paginasPermitidas,
      paginasStatus
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
