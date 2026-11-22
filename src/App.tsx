import { FalhaPapel } from '@/components/auth/FalhaPapel';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { UnidadeProvider } from "@/contexts/UnidadeContext";
import { LimparCacheAoTrocarUsuario } from "@/components/cache/LimparCacheAoTrocarUsuario";
import { TermoPropriedadeGate } from "@/components/seguranca/TermoPropriedadeGate";
import { RegistrarAcessoNegado } from "@/components/seguranca/RegistrarAcessoNegado";
import DesignSystemTeste from './pages/DesignSystemTeste';
import GestaoOperacionalTeste from './pages/GestaoOperacionalTeste';
import { OperacionalComandosTeste } from '@/contexts/OperacionalComandosContext';
import AcompanhamentoAlunosTeste from './pages/AcompanhamentoAlunosTeste';
import { lazy, Suspense } from 'react';
const GestaoOperacionalLaboratorio = lazy(() => import('./pages/GestaoOperacionalLaboratorio'));
import { escopoGestaoTeste } from '@/lib/gestaoOperacionalTeste';
import Login from "./pages/Login";
import OAuthConsent from "./pages/OAuthConsent";
import EvoOsOAuthCallback from './pages/EvoOsOAuthCallback';

import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import TrocarSenha from "./pages/TrocarSenha";
import Dashboard from "./pages/Dashboard";
import Operacao from "./pages/Operacao";
import CRM from "./pages/CRM";
import LeadDetail from "./pages/LeadDetail";
import Kanban from "./pages/Kanban";
import Comissoes from "./pages/Comissoes";

import GestaoTarefas from "./pages/GestaoTarefas";
import Indicacoes from "./pages/Indicacoes";
import AdminUsers from "./pages/AdminUsers";
import Backups from "./pages/Backups";
import EstoqueInterno from "./pages/EstoqueInterno";
import RelatorioConsumo from "./pages/RelatorioConsumo";
import RelatorioPrevisaoCompras from "./pages/RelatorioPrevisaoCompras";
import VisaoFinanceiraEstoque from "./pages/VisaoFinanceiraEstoque";
import DashboardExecutivoEstoque from "./pages/DashboardExecutivoEstoque";
import RelatorioGastosEstoque from "./pages/RelatorioGastosEstoque";
import Escala from "./pages/Escala";
import Operacional from "./pages/Operacional";
import Equipe from "./pages/Equipe";

import ContasPagar from "./pages/ContasPagar";
import Folha from "./pages/Folha";
import Financeiro from "./pages/Financeiro";
import AjudaCusto from "./pages/AjudaCusto";
import AnamneseExperimental from "./pages/AnamneseExperimental";
import Anamneses from "./pages/Anamneses";

import AnamnesePublica from "./pages/AnamnesePublica";
import AnamnesePublicaUniversal from "./pages/AnamnesePublicaUniversal";
import FormularioPublico from "./pages/FormularioPublico";
import EncerramentoTurno from "./pages/EncerramentoTurno";
import EncerramentoCoordenador from "./pages/EncerramentoCoordenador";
import EncerramentoTecnico from "./pages/EncerramentoTecnico";
import EncerramentoHorario from "./pages/EncerramentoHorario";
import RelatorioDiarioComercial from "./pages/RelatorioDiarioComercial";
import GruposWhatsApp from "./pages/admin/GruposWhatsApp";
import ZapiConexoes from "./pages/admin/ZapiConexoes";
import CentralAutomacoes from "./pages/admin/CentralAutomacoes";
import WhatsAppComercial from "./pages/admin/WhatsAppComercial";
import SegurancaPropriedade from "./pages/admin/SegurancaPropriedade";
import DashboardOperacional from "./pages/DashboardOperacional";
import OpsMeuDia from "./pages/ops/OpsMeuDia";
import OpsCronograma from "./pages/ops/OpsCronograma";
import OpsTarefas from "./pages/ops/OpsTarefas";
import OpsAlertas from "./pages/ops/OpsAlertas";

import Reunioes from "./pages/Reunioes";
import NpsPublico from "./pages/NpsPublico";
import CancelamentoPublico from "./pages/CancelamentoPublico";
import Cancelamentos from "./pages/Cancelamentos";
import NpsRespostas from "./pages/NpsRespostas";
import NpsRespostaDetalhe from "./pages/NpsRespostaDetalhe";
import NpsDashboard from "./pages/NpsDashboard";
import NpsCrm from "./pages/NpsCrm";
import NotFound from "./pages/NotFound";
import { Loader2 } from "lucide-react";
import { paginaInicial, paginaPermitida } from "@/lib/paginasPermitidas";
import { useAdminGeral } from "@/hooks/useAdminGeral";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RefreshCw } from "lucide-react";

const queryClient = new QueryClient();

/** Leva o usuário com páginas restritas para a primeira página liberada. */
function usePaginaBloqueada(permissionPath?: string): string | null {
  const { paginasPermitidas } = useAuth();
  const location = useLocation();
  if (paginaPermitida(permissionPath || location.pathname, paginasPermitidas)) return null;
  return paginaInicial(paginasPermitidas);
}

function useLoginRedirect() {
  const location = useLocation();
  const target = `${location.pathname}${location.search}`;
  if (target === '/' || target.startsWith('/login')) return '/login';
  return `/login?next=${encodeURIComponent(target)}`;
}

function ProtectedRoute({ children, permissionPath }: { children: React.ReactNode; permissionPath?: string }) {
  const { user, loading, papelStatus, paginasStatus, mustChangePassword } = useAuth();
  const bloqueadaPara = usePaginaBloqueada(permissionPath);
  const loginTo = useLoginRedirect();
  const location = useLocation();

  if (loading) return <FalhaPapel />;

  if (!user) {
    return <Navigate to={loginTo} replace />;
  }

  // Papel ainda não confirmado pelo servidor (ou falhou): espera/aviso, nunca acesso de usuário comum.
  if (papelStatus !== 'ok' || paginasStatus !== 'ok') return <FalhaPapel />;

  if (mustChangePassword && location.pathname !== '/trocar-senha') {
    return <Navigate to="/trocar-senha" replace />;
  }

  if (bloqueadaPara) {
    return <Navigate to={bloqueadaPara} replace />;
  }

  return <>{children}</>;
}

function GestaoOperacionalTesteRoute({ laboratorio = false }: { laboratorio?: boolean }) {
  const { paginasPermitidas, userRole } = useAuth();
  const scope = escopoGestaoTeste(paginasPermitidas, userRole);
  if (!import.meta.env.DEV) return <NotFound />;
  return <ProtectedRoute permissionPath={scope.tarefas ? '/tarefas' : '/operacional'}>{laboratorio ? <Suspense fallback={<p role="status">Abrindo laboratório…</p>}><GestaoOperacionalLaboratorio /></Suspense> : <OperacionalComandosTeste><GestaoOperacionalTeste /></OperacionalComandosTeste>}</ProtectedRoute>;
}


function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, papelStatus, paginasStatus, isAdmin, userRole } = useAuth();
  const bloqueadaPara = usePaginaBloqueada();

  if (loading) return <FalhaPapel />;

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Papel ainda não confirmado pelo servidor (ou falhou): espera/aviso, nunca acesso de usuário comum.
  if (papelStatus !== 'ok' || paginasStatus !== 'ok') return <FalhaPapel />;

  // Missing/failed role lookup must never mount privileged page content.
  if (userRole !== 'admin' || !isAdmin) {
    return <><RegistrarAcessoNegado /><Navigate to="/dashboard" replace /></>;
  }

  if (bloqueadaPara) {
    return <Navigate to={bloqueadaPara} replace />;
  }

  return <>{children}</>;
}

// Páginas do administrador geral: confirmado no servidor (seguranca_admin_geral); falha nunca libera.
function SomenteAdminGeral({ children }: { children: React.ReactNode }) {
  const { data, isPending, isError, refetch, isFetching } = useAdminGeral();
  if (isError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-lg border bg-card p-6 text-center space-y-4" role="alert">
          <AlertTriangle className="w-8 h-8 mx-auto text-destructive" />
          <h1 className="text-lg font-semibold">Não foi possível confirmar suas permissões</h1>
          <p className="text-sm text-muted-foreground">A conexão com o servidor falhou. Nada foi alterado no seu acesso.</p>
          <Button className="w-full" disabled={isFetching} onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" /> Tentar novamente
          </Button>
        </div>
      </div>
    );
  }
  if (isPending) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3" role="status">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Validando suas permissões…</p>
      </div>
    );
  }
  if (data !== true) return <><RegistrarAcessoNegado /><Navigate to="/dashboard" replace /></>;
  return <>{children}</>;
}

function AdminGeralRoute({ children }: { children: React.ReactNode }) {
  return <AdminRoute><SomenteAdminGeral>{children}</SomenteAdminGeral></AdminRoute>;
}

// MasterAdminRoute removed: hardcoded admin email leaked PII into the client bundle.
// Authorization for the Usuários page is enforced server-side by the admin-only
// edge functions (create-user, list-users, update-user-*, delete-user) which all
// validate has_role(auth.uid(), 'admin'). The route now uses AdminRoute as a
// visual gate; real access control lives in the backend.

function AdminOrComercialRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, papelStatus, paginasStatus, userRole } = useAuth();
  const bloqueadaPara = usePaginaBloqueada();

  if (loading) return <FalhaPapel />;

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Papel ainda não confirmado pelo servidor (ou falhou): espera/aviso, nunca acesso de usuário comum.
  if (papelStatus !== 'ok' || paginasStatus !== 'ok') return <FalhaPapel />;

  if (!userRole || (userRole !== 'admin' && userRole !== 'comercial' && userRole !== 'gerente')) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <RegistrarAcessoNegado />
        <div className="max-w-md text-center space-y-3">
          <h1 className="text-2xl font-bold">Acesso negado</h1>
          <p className="text-muted-foreground">Você não tem permissão para acessar esta página.</p>
        </div>
      </div>
    );
  }

  if (bloqueadaPara) {
    return <Navigate to={bloqueadaPara} replace />;
  }

  return <>{children}</>;
}

function AdminOrCoordenadorRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, papelStatus, paginasStatus, userRole } = useAuth();
  const bloqueadaPara = usePaginaBloqueada();

  if (loading) return <FalhaPapel />;

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Papel ainda não confirmado pelo servidor (ou falhou): espera/aviso, nunca acesso de usuário comum.
  if (papelStatus !== 'ok' || paginasStatus !== 'ok') return <FalhaPapel />;

  if (!userRole || (userRole !== 'admin' && userRole !== 'coordenador' && userRole !== 'gerente')) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <RegistrarAcessoNegado />
        <div className="max-w-md text-center space-y-3">
          <h1 className="text-2xl font-bold">Acesso negado</h1>
          <p className="text-muted-foreground">Você não tem permissão para acessar esta página.</p>
        </div>
      </div>
    );
  }

  if (bloqueadaPara) {
    return <Navigate to={bloqueadaPara} replace />;
  }

  return <>{children}</>;
}

function safeNextPath(raw: string | null): string | null {
  if (!raw) return null;
  if (!raw.startsWith('/') || raw.startsWith('//')) return null;
  return raw;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (user) {
    const next = safeNextPath(new URLSearchParams(window.location.search).get('next'));
    return <Navigate to={next ?? '/dashboard'} replace />;
  }

  return <>{children}</>;
}


const AppRoutes = () => (
  <Routes>
    <Route path="/design-system-teste" element={<DesignSystemTeste />} />
    <Route path="/design-system-teste/gestao-operacional" element={<GestaoOperacionalTesteRoute />} />
    <Route path="/design-system-teste/gestao-operacional/homologacao" element={<GestaoOperacionalTesteRoute laboratorio />} />
    <Route path="/design-system-teste/acompanhamento-alunos" element={<Navigate to="/gestao-alunos" replace />} />
    <Route path="/acompanhamento-alunos" element={<Navigate to="/gestao-alunos" replace />} />
    <Route path="/gestao-alunos" element={<ProtectedRoute permissionPath="/crm"><AcompanhamentoAlunosTeste /></ProtectedRoute>} />
    <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
    <Route path="/oauth/evo-os/callback" element={<EvoOsOAuthCallback />} />
    <Route path="/anamnese" element={<AnamnesePublicaUniversal />} />

    <Route path="/nps" element={<NpsPublico />} />
    <Route path="/cancelamento" element={<CancelamentoPublico />} />
    <Route path="/formulario/:id" element={<FormularioPublico />} />
    <Route path="/cancelamentos" element={<AdminOrCoordenadorRoute><Cancelamentos /></AdminOrCoordenadorRoute>} />
    <Route path="/nps/respostas" element={<AdminOrCoordenadorRoute><NpsRespostas /></AdminOrCoordenadorRoute>} />
    <Route path="/nps/respostas/:id" element={<AdminOrCoordenadorRoute><NpsRespostaDetalhe /></AdminOrCoordenadorRoute>} />
    <Route path="/nps/dashboard" element={<AdminOrCoordenadorRoute><NpsDashboard /></AdminOrCoordenadorRoute>} />
    <Route path="/nps/crm" element={<AdminOrCoordenadorRoute><NpsCrm /></AdminOrCoordenadorRoute>} />
    <Route path="/anamneses" element={<AdminOrCoordenadorRoute><Anamneses /></AdminOrCoordenadorRoute>} />


    <Route path="/encerramento-turno" element={<EncerramentoTurno />} />
    <Route path="/encerramento-coordenador" element={<EncerramentoCoordenador />} />
    <Route path="/encerramento-tecnico" element={<EncerramentoTecnico />} />
    <Route path="/encerramento-horario" element={<EncerramentoHorario />} />
    <Route path="/relatorio-diario-comercial" element={<RelatorioDiarioComercial />} />
    <Route path="/admin/grupos-whatsapp" element={<ProtectedRoute><GruposWhatsApp /></ProtectedRoute>} />
    <Route path="/admin/whatsapp-comercial" element={<ProtectedRoute><WhatsAppComercial /></ProtectedRoute>} />
    <Route path="/admin/zapi-conexoes" element={<AdminRoute><ZapiConexoes /></AdminRoute>} />
    <Route path="/admin/automacoes" element={<AdminGeralRoute><CentralAutomacoes /></AdminGeralRoute>} />
    <Route path="/admin/cronograma-automacoes" element={<Navigate to="/admin/automacoes?aba=automacoes" replace />} />
    <Route path="/admin/seguranca-propriedade" element={<AdminGeralRoute><SegurancaPropriedade /></AdminGeralRoute>} />
    <Route path="/configuracoes/integracoes/telegram" element={<Navigate to="/admin/automacoes?aba=canais&canal=telegram" replace />} />
    <Route path="/configuracoes/integracoes" element={<Navigate to="/admin/automacoes?aba=canais" replace />} />


    <Route path="/operacao" element={<ProtectedRoute><Operacao /></ProtectedRoute>} />
    <Route path="/dashboard-operacional" element={<ProtectedRoute><DashboardOperacional /></ProtectedRoute>} />

    {/* EVO OPS — experiência mobile dos funcionários */}
    <Route path="/ops" element={<ProtectedRoute><OpsMeuDia /></ProtectedRoute>} />
    <Route path="/ops/cronograma" element={<ProtectedRoute><OpsCronograma /></ProtectedRoute>} />
    <Route path="/ops/tarefas" element={<ProtectedRoute><OpsTarefas /></ProtectedRoute>} />
    <Route path="/ops/alertas" element={<ProtectedRoute><OpsAlertas /></ProtectedRoute>} />
    <Route path="/anamnese-publica/:id" element={<AnamnesePublica />} />
    <Route path="/" element={<Navigate to="/dashboard" replace />} />
    <Route
      path="/login"
      element={
        <PublicRoute>
          <Login />
        </PublicRoute>
      }
    />
    <Route path="/forgot-password" element={<ForgotPassword />} />
    <Route path="/reset-password" element={<ResetPassword />} />
    <Route path="/trocar-senha" element={<ProtectedRoute><TrocarSenha /></ProtectedRoute>} />
    <Route
      path="/dashboard"
      element={
        <ProtectedRoute>
          <Dashboard />
        </ProtectedRoute>
      }
    />
    <Route path="/dashboard-executivo" element={<Navigate to="/dashboard" replace />} />
    <Route
      path="/crm"
      element={
        <ProtectedRoute>
          <CRM />
        </ProtectedRoute>
      }
    />
    <Route
      path="/lead/:id"
      element={
        <ProtectedRoute>
          <LeadDetail />
        </ProtectedRoute>
      }
    />
    <Route
      path="/lead/:id/anamnese"
      element={
        <ProtectedRoute>
          <AnamneseExperimental />
        </ProtectedRoute>
      }
    />
    <Route
      path="/kanban"
      element={
        <ProtectedRoute>
          <Kanban />
        </ProtectedRoute>
      }
    />
    <Route
      path="/comissoes"
      element={
        <ProtectedRoute>
          <Comissoes />
        </ProtectedRoute>
      }
    />
    <Route
      path="/indicacoes"
      element={
        <ProtectedRoute>
          <Indicacoes />
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin-users"
      element={
        <AdminGeralRoute>
          <AdminUsers />
        </AdminGeralRoute>
      }
    />
    <Route
      path="/backups"
      element={
        <AdminGeralRoute>
          <Backups />
        </AdminGeralRoute>
      }
    />
    <Route
      path="/estoque"
      element={
        <ProtectedRoute>
          <EstoqueInterno />
        </ProtectedRoute>
      }
    />
    <Route
      path="/estoque/relatorio-consumo"
      element={
        <ProtectedRoute>
          <RelatorioConsumo />
        </ProtectedRoute>
      }
    />
    <Route
      path="/estoque/previsao-compras"
      element={
        <ProtectedRoute>
          <RelatorioPrevisaoCompras />
        </ProtectedRoute>
      }
    />
    <Route
      path="/estoque/financeiro"
      element={
        <ProtectedRoute>
          <VisaoFinanceiraEstoque />
        </ProtectedRoute>
      }
    />
    <Route
      path="/estoque/dashboard"
      element={
        <ProtectedRoute>
          <DashboardExecutivoEstoque />
        </ProtectedRoute>
      }
    />
    <Route
      path="/estoque/gastos"
      element={
        <ProtectedRoute>
          <RelatorioGastosEstoque />
        </ProtectedRoute>
      }
    />
    <Route
      path="/escala"
      element={
        <ProtectedRoute>
          <Escala />
        </ProtectedRoute>
      }
    />
    <Route
      path="/tarefas"
      element={
        <ProtectedRoute>
          <GestaoTarefas />
        </ProtectedRoute>
      }
    />
    <Route
      path="/operacional"
      element={
        <ProtectedRoute>
          <Operacional />
        </ProtectedRoute>
      }
    />
    <Route
      path="/equipe"
      element={
        <ProtectedRoute>
          <Equipe />
        </ProtectedRoute>
      }
    />

    <Route
      path="/financeiro"
      element={<ProtectedRoute><Financeiro /></ProtectedRoute>}
    />
    <Route
      path="/ajuda-custo"
      element={<ProtectedRoute><AjudaCusto /></ProtectedRoute>}
    />
    <Route
      path="/folha"
      element={<ProtectedRoute><Folha /></ProtectedRoute>}
    />
    <Route
      path="/contas-pagar"
      element={
        <ProtectedRoute>
          <ContasPagar />
        </ProtectedRoute>
      }
    />
    <Route
      path="/reunioes"
      element={
        <AdminOrComercialRoute>
          <Reunioes />
        </AdminOrComercialRoute>
      }
    />
    <Route path="/gestao-operacional" element={<Navigate to="/dashboard" replace />} />
    <Route path="*" element={<NotFound />} />
  </Routes>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <LimparCacheAoTrocarUsuario />
          <UnidadeProvider>
            <TermoPropriedadeGate />
            <AppRoutes />
          </UnidadeProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
