import type React from 'react';
import { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { sairDesteAparelho } from '@/lib/segurancaTermo';

export type UserRole = 'admin' | 'recepcao' | 'comercial' | 'coordenador' | 'gerente';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  userRole: UserRole | null;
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
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [paginasPermitidas, setPaginasPermitidas] = useState<string[] | null>(null);

  const fetchPaginasPermitidas = async (userId: string): Promise<string[] | null> => {
    const { data, error } = await supabase
      .from('user_paginas_permitidas')
      .select('paginas')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) {
      console.error('Error fetching paginas permitidas:', error);
      return null;
    }
    return data?.paginas ?? null;
  };

  // O login dispara getSession e onAuthStateChange quase juntos; leituras simultâneas do mesmo
  // usuário reaproveitam a mesma consulta (uma nova só começa depois que a anterior termina).
  const acessoEmCurso = useRef<{ userId: string; p: Promise<void> } | null>(null);
  const senhaEmCurso = useRef<{ userId: string; p: Promise<void> } | null>(null);

  const carregarAcesso = (userId: string) => {
    if (acessoEmCurso.current?.userId === userId) return acessoEmCurso.current.p;
    const p = Promise.all([fetchUserRole(userId), fetchPaginasPermitidas(userId)]).then(([role, paginas]) => {
      setUserRole(role);
      setPaginasPermitidas(paginas);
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
    try {
      const { data } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      const row = data as unknown as { must_change_password?: boolean } | null;
      setMustChangePassword(row?.must_change_password === true);
    } catch {
      setMustChangePassword(false);
    }
  };

  const fetchUserRole = async (userId: string): Promise<UserRole | null> => {
    try {
      // Fetch role directly from user_roles table
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        console.error('Error fetching user role:', error);
        return null;
      }

      if (!data) return null;

      // Convert app_role to display role
      if (data.role === 'admin') return 'admin';
      if (data.role === 'moderator') return 'recepcao';
      if (data.role === 'user') return 'comercial';
      if (data.role === 'coordenador') return 'coordenador';
      if (data.role === 'gerente') return 'gerente';
      
      return null;
    } catch (err) {
      console.error('Error in fetchUserRole:', err);
      return null;
    }
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          setTimeout(() => {
            carregarAcesso(session.user.id);
            fetchMustChangePassword(session.user.id);
          }, 0);
        } else {
          setUserRole(null);
          setPaginasPermitidas(null);
          setMustChangePassword(false);
          setLoading(false);
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        carregarAcesso(session.user.id);
        fetchMustChangePassword(session.user.id);
      } else {
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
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
      paginasPermitidas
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
