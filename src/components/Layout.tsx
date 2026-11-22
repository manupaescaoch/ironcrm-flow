import { ReactNode, useMemo, forwardRef, useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useUnidade } from '@/contexts/UnidadeContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { assetUrl } from '@/lib/assetUrl';
import { manterPaginaAcompanhamento } from '@/lib/acompanhamentoAlunosTeste';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { 
  LayoutDashboard, 
  Users, 
  LogOut,
  DollarSign,
  BarChart3,
  Settings,
  FileText,
  Database,
  Building2,
  Gift,
  Package,
  CalendarDays,
  
  Shield,
  Menu,
  CheckSquare,
  Phone,
  ClipboardList,
  Handshake,
  Star,
  UserX,
  Zap,
  Wallet,
  Briefcase,
  ChevronDown,
  HandCoins,
  Loader2,
  AlertTriangle,
  RefreshCw
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { getUnidadeSigla } from '@/lib/unidadeSigla';
import { paginaPermitida } from '@/lib/paginasPermitidas';
import { exigeAdminGeral } from '@/lib/paginasAdminGeral';
import { useAdminGeral } from '@/hooks/useAdminGeral';

import logo from '@/assets/evo-crm-logo-novo.png.asset.json';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useVeFolha } from '@/hooks/useVeFolha';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { UserPhoneDialog } from '@/components/profile/UserPhoneDialog';

interface LayoutProps {
  children: ReactNode;
}


const allNavItems = [
  { secao: 'Dashboard', href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'recepcao', 'comercial', 'coordenador', 'gerente'], masterOnly: false },
  { secao: 'Comercial', href: '/operacao', label: 'Operação Comercial', icon: ClipboardList, roles: ['admin', 'recepcao', 'comercial', 'coordenador', 'gerente'], masterOnly: false, isNew: true },
  { secao: 'Comercial', href: '/crm', label: 'Leads', icon: Users, roles: ['admin', 'recepcao', 'comercial', 'coordenador', 'gerente'], masterOnly: false },
  { secao: 'Comercial', href: '/indicacoes', label: 'Clube de Indicações', icon: Gift, roles: ['admin', 'recepcao', 'comercial', 'coordenador', 'gerente'], masterOnly: false },
  { secao: 'Comercial', href: '/comissoes', label: 'Comissões', icon: DollarSign, roles: ['admin', 'recepcao', 'comercial', 'coordenador', 'gerente'], masterOnly: false },
  { secao: 'Alunos e Retenção', href: '/gestao-alunos', permissionPath: '/crm', label: 'Gestão de Alunos', icon: Users, roles: ['admin', 'recepcao', 'comercial', 'coordenador', 'gerente'], masterOnly: false },
  { secao: 'Alunos e Retenção', href: '/cancelamentos', label: 'Cancelamentos', icon: UserX, roles: ['admin', 'coordenador', 'gerente'], masterOnly: false, isNew: true },
  { secao: 'Alunos e Retenção', href: '/nps/respostas', label: 'NPS', icon: Star, roles: ['admin', 'coordenador', 'gerente'], masterOnly: false },
  { secao: 'Alunos e Retenção', href: '/anamneses', label: 'Anamneses', icon: ClipboardList, roles: ['admin', 'coordenador', 'gerente'], masterOnly: false, isNew: true },
  { secao: 'Gestão', href: '/operacional', label: 'Gestão Operacional', icon: ClipboardList, roles: ['admin', 'recepcao', 'comercial', 'coordenador', 'gerente'], masterOnly: false },
  { secao: 'Gestão', href: '/escala', label: 'Escala', icon: CalendarDays, roles: ['admin', 'recepcao', 'comercial', 'coordenador', 'gerente'], masterOnly: false },
  { secao: 'Gestão', href: '/equipe', label: 'Equipe', icon: Users, roles: ['admin', 'recepcao', 'comercial', 'coordenador', 'moderator', 'user', 'gerente'], masterOnly: false, isNew: true },
  { secao: 'Gestão', href: '/financeiro', label: 'Financeiro', icon: Wallet, roles: ['admin', 'recepcao', 'comercial', 'coordenador', 'gerente'], masterOnly: false, isGroup: true },
  { secao: 'Gestão', href: '#gerencial', label: 'Gerencial', icon: Briefcase, roles: ['admin', 'recepcao', 'comercial', 'coordenador', 'gerente'], masterOnly: false, isGerencial: true },
  { secao: 'Gestão', href: '/backups', label: 'Backups', icon: Database, roles: ['admin'], masterOnly: false },
  { secao: 'Gestão', href: '/admin/automacoes', label: 'Automações', icon: Zap, roles: ['admin'], masterOnly: false, isNew: true },
  { secao: 'Administração', href: '/admin-users', label: 'Usuários', icon: Settings, roles: ['admin'], masterOnly: true },
  { secao: 'Administração', href: '/admin/seguranca-propriedade', label: 'Segurança e PI', icon: Shield, roles: ['admin'], masterOnly: false },
  { secao: 'Administração', href: '/configuracoes/integracoes', label: 'Configurações', icon: Settings, roles: ['admin'], masterOnly: false },
];

// Acessos antigos mantidos até a unificação funcional ser homologada.
const gerencialItems = [
  { href: '/tarefas', label: 'Tarefas', icon: CheckSquare, roles: ['admin', 'recepcao', 'comercial', 'coordenador', 'gerente'], masterOnly: false },
  { href: '/reunioes', label: 'Reuniões', icon: Handshake, roles: ['admin', 'comercial', 'coordenador', 'gerente'], masterOnly: false },
  { href: '/estoque', label: 'Estoque', icon: Package, roles: ['admin', 'recepcao', 'comercial', 'coordenador', 'gerente'], masterOnly: false },
];


export const Layout = forwardRef<HTMLDivElement, LayoutProps>(function Layout({ children }, ref) {
  const logoSrc = assetUrl(logo.url);
  const { signOut, user, userRole, paginasPermitidas } = useAuth();
  const { unidadeAtual, unidadesPermitidas, setUnidadeAtual, hasMultipleUnidades, loading: unidadeLoading, erro: unidadeErro, tentarNovamente: tentarUnidadesNovamente } = useUnidade();
  const location = useLocation();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [phoneDialogOpen, setPhoneDialogOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  // Filter nav items based on user role and master admin status
  const canSee = (item: { href: string; permissionPath?: string; masterOnly?: boolean; roles: string[] }) => {
    // Role comes from user_roles (server-validated); never fail open nor gate by e-mail.
    if (!userRole) return false;
    if (!paginaPermitida(item.permissionPath ?? item.href, paginasPermitidas)) return false;
    return item.roles.includes(userRole);
  };

  const { data: ehAdminGeral } = useAdminGeral();
  const navItems = useMemo(
    () => allNavItems.filter((i) => ((i as any).isGerencial || canSee(i)) && (!exigeAdminGeral(i.href) || ehAdminGeral === true)),
    [userRole, user?.email, paginasPermitidas, ehAdminGeral],
  );
  const gerencialVisible = useMemo(() => gerencialItems.filter(canSee), [userRole, user?.email, paginasPermitidas]);
  const { veFolha } = useVeFolha();
  const financeiroVisible = useMemo(
    () => [
      { href: '/contas-pagar', label: 'Contas a Pagar', icon: Wallet, roles: ['admin', 'recepcao', 'comercial', 'coordenador', 'gerente'], masterOnly: false },
      ...(veFolha ? [{ href: '/folha', label: 'Folha de Pagamentos', icon: Users, roles: ['admin', 'gerente'], masterOnly: false, isNew: true }, { href: '/ajuda-custo', label: 'Ajuda de Custo', icon: HandCoins, roles: ['admin', 'gerente'], masterOnly: false, isNew: true }] : []),
    ].filter(canSee),
    [userRole, user?.email, veFolha, paginasPermitidas]
  );
  const isFinanceiroRoute = ['/contas-pagar', '/folha', '/ajuda-custo', '/financeiro'].some(
    (h) => location.pathname === h || location.pathname.startsWith(h + '/')
  );
  const [financeiroOpen, setFinanceiroOpen] = useState(isFinanceiroRoute);
  useEffect(() => {
    if (isFinanceiroRoute) setFinanceiroOpen(true);
  }, [isFinanceiroRoute]);

  const isGerencialRoute = gerencialItems.some(
    (item) => location.pathname === item.href || location.pathname.startsWith(item.href + '/')
  );
  const [gerencialOpen, setGerencialOpen] = useState(isGerencialRoute);

  // Ao entrar em uma subpágina de Gerencial, abrir o grupo automaticamente
  useEffect(() => {
    if (isGerencialRoute) setGerencialOpen(true);
  }, [isGerencialRoute]);

  const renderNavItem = (item: (typeof allNavItems)[number]) => {
    const Icon = item.icon;
    const isActive = location.pathname === item.href;
    const isAdminOnly = item.roles.length === 1 && item.roles[0] === 'admin';
    return (
      <Link
        key={item.href}
        to={item.href}
        data-crm-nav="true"
        aria-current={isActive ? 'page' : undefined}
        onClick={() => isMobile && setSidebarOpen(false)}
        className={cn(
          'flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] transition-colors',
          isActive
            ? 'bg-sidebar-accent/80 text-sidebar-accent-foreground font-medium'
            : 'text-sidebar-foreground/85 hover:bg-sidebar-accent/40 hover:text-sidebar-foreground'
        )}
      >
        <Icon className={cn('w-4 h-4 shrink-0', isActive ? 'text-primary' : 'text-sidebar-foreground/70')} />
        <span className="flex-1 truncate">{item.label}</span>
        {(item as any).isNew && (
          <span className="text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-primary/15 text-primary">
            Novo
          </span>
        )}
        {isAdminOnly && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Shield className="w-3 h-3 text-amber-500/80" />
              </TooltipTrigger>
              <TooltipContent>
                <p>Restrito a administradores</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </Link>
    );
  };

  const FinanceiroGroup = () => (
    <div className="mb-0.5">
      <button
        type="button"
        onClick={() => setFinanceiroOpen((v) => !v)}
        aria-expanded={financeiroOpen}
        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] transition-colors text-sidebar-foreground/85 hover:bg-sidebar-accent/40 hover:text-sidebar-foreground"
      >
        <Wallet className="w-4 h-4 shrink-0 text-sidebar-foreground/70" />
        <span className="flex-1 truncate text-left">Financeiro</span>
        <ChevronDown
          className={cn(
            'w-3.5 h-3.5 shrink-0 text-sidebar-foreground/60 transition-transform duration-200',
            financeiroOpen && 'rotate-180'
          )}
        />
      </button>
      <div
        className={cn(
          'overflow-hidden transition-all duration-200',
          financeiroOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
        )}
      >
        <div {...(!financeiroOpen ? { inert: '' } : {})} className="pl-4 mt-0.5 space-y-0.5 border-l border-sidebar-border/50 ml-4">
          {financeiroVisible.map((sub) => renderNavItem(sub as any))}
        </div>
      </div>
    </div>
  );

  const GerencialGroup = () => (
    <div className="mb-0.5">
      <button
        type="button"
        onClick={() => setGerencialOpen((v) => !v)}
        aria-expanded={gerencialOpen}
        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] transition-colors text-sidebar-foreground/85 hover:bg-sidebar-accent/40 hover:text-sidebar-foreground"
      >
        <Briefcase className="w-4 h-4 shrink-0 text-sidebar-foreground/70" />
        <span className="flex-1 truncate text-left">Gerencial</span>
        <ChevronDown
          className={cn(
            'w-3.5 h-3.5 shrink-0 text-sidebar-foreground/60 transition-transform duration-200',
            gerencialOpen && 'rotate-180'
          )}
        />
      </button>
      <div
        className={cn(
          'overflow-hidden transition-all duration-200',
          gerencialOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
        )}
      >
        <div {...(!gerencialOpen ? { inert: '' } : {})} className="pl-4 mt-0.5 space-y-0.5 border-l border-sidebar-border/50 ml-4">
          {gerencialVisible.map((sub) => renderNavItem(sub as any))}
        </div>
      </div>
    </div>
  );




  // Chamadas como função (não como <Componente />): um tipo novo a cada render desmontava
  // o menu inteiro e relia os avisos sempre que a página mudava qualquer filtro.
  const SidebarContent = () => (
    <>
      <div className="px-3 py-3 border-b border-sidebar-border/60">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <img src={logoSrc} alt="EVO CLUB CRM" className="h-10 w-full max-w-[200px] object-cover" />
          </div>
          <NotificationBell className="text-sidebar-foreground hover:bg-sidebar-accent/50" />
        </div>
      </div>

      {/* Unidades ainda em validação ou com falha: nunca mostra uma lista parcial */}
      {unidadeLoading && !unidadeAtual && (
        <div className="px-3 py-3 border-b border-sidebar-border/60" role="status">
          <div className="flex items-center gap-2 px-1 text-[12px] text-muted-foreground">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Validando permissões…</span>
          </div>
        </div>
      )}
      {unidadeErro && !unidadeLoading && (
        <div className="px-3 py-3 border-b border-sidebar-border/60" role="alert">
          <div className="flex items-start gap-2 px-1 text-[12px] text-sidebar-foreground">
            <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0 text-destructive" />
            <span>Não foi possível carregar as unidades.</span>
          </div>
          <Button size="sm" variant="outline" className="mt-2 w-full h-8" onClick={tentarUnidadesNovamente}>
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Tentar novamente
          </Button>
        </div>
      )}

      {/* Unit Selector - Compact dropdown */}
      {hasMultipleUnidades && unidadeAtual && (
        <div className="px-3 py-3 border-b border-sidebar-border/60">
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground/70 mb-2 px-1">
            <Building2 className="w-3 h-3" />
            <span className="uppercase tracking-wider font-medium">Unidade</span>
          </div>
          <Select
            value={unidadeAtual.id}
            onValueChange={(value) => {
              const unidade = unidadesPermitidas.find((u) => u.id === value);
              if (unidade) {
                setUnidadeAtual(unidade);
                if (isMobile) setSidebarOpen(false);
                // Escala reloads in place with a unit-keyed scope; other pages keep the legacy destination.
                if (location.pathname !== '/escala' && !manterPaginaAcompanhamento(location.pathname, import.meta.env.DEV)) navigate('/dashboard');
              }
            }}
          >
            <SelectTrigger aria-label="Unidade global" className="w-full h-9 bg-sidebar border-sidebar-border/60 text-sidebar-foreground hover:bg-sidebar-accent/50 focus:ring-primary/20 [&>svg]:text-sidebar-foreground/70">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-6 h-6 rounded bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary shrink-0">
                  {getUnidadeSigla(unidadeAtual.nome)}
                </div>
                <SelectValue>
                  <span className="text-[13px] font-medium truncate">{unidadeAtual.nome}</span>
                </SelectValue>
              </div>
            </SelectTrigger>
            <SelectContent className="bg-sidebar border-sidebar-border/60 unidade-select-scroll">
              {unidadesPermitidas.map((unidade) => (
                <SelectItem
                  key={unidade.id}
                  value={unidade.id}
                  className="text-sidebar-foreground focus:bg-sidebar-accent/50 focus:text-sidebar-foreground cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-6 h-6 rounded bg-sidebar-accent/70 flex items-center justify-center text-[10px] font-bold text-muted-foreground shrink-0">
                      {getUnidadeSigla(unidade.nome)}
                    </div>
                    <span className="text-[13px] font-medium">{unidade.nome}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Show current unit badge if only one unit */}
      {!hasMultipleUnidades && unidadeAtual && !unidadeLoading && (
        <div className="px-3 py-3 border-b border-sidebar-border/60">
          <div className="flex items-center gap-2.5 px-1">
            <div className="w-6 h-6 rounded bg-primary/10 flex items-center justify-center">
              <Building2 className="w-3.5 h-3.5 text-primary" />
            </div>
            <span className="text-[13px] font-medium text-sidebar-foreground truncate">{unidadeAtual.nome}</span>
          </div>
        </div>
      )}

      <nav className="flex-1 px-2 py-2 space-y-0.5 overflow-y-auto">
        {Array.from(new Set(navItems.map((i) => i.secao))).map((secao) => {
          const itens = navItems.filter((i) => i.secao === secao).map((item) => {
            if ((item as any).isGerencial) return gerencialVisible.length > 0 ? <div key={item.href}>{GerencialGroup()}</div> : null;
            if ((item as any).isGroup) return financeiroVisible.length > 0 ? <div key={item.href}>{FinanceiroGroup()}</div> : null;
            return <div key={item.href}>{renderNavItem(item)}</div>;
          }).filter(Boolean);
          if (itens.length === 0) return null;
          return (
            <div key={secao} className="pt-2 first:pt-0">
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">{secao}</p>
              <div className="space-y-0.5">{itens}</div>
            </div>
          );
        })}
      </nav>



      <div className="px-3 py-3 border-t border-sidebar-border/60">
        <div className="mb-2 px-2">
          <p className="text-[11px] text-muted-foreground truncate leading-tight">{user?.email}</p>
          {userRole && (
            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
              <p className="text-[10px] text-muted-foreground/70 capitalize">{userRole}</p>
              {userRole === 'admin' && (
                <Badge variant="outline" className="text-[9px] px-1 py-0 h-3.5 bg-amber-500/10 text-amber-500 border-amber-500/30">
                  Admin
                </Badge>
              )}
            </div>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-2.5 h-8 px-2 text-[12px] text-sidebar-foreground/85 hover:bg-sidebar-accent/50"
          onClick={() => setPhoneDialogOpen(true)}
        >
          <Phone className="w-3.5 h-3.5" />
          Meu Telefone
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-2.5 h-8 px-2 text-[12px] text-sidebar-foreground/85 hover:bg-sidebar-accent/50"
          onClick={handleSignOut}
        >
          <LogOut className="w-3.5 h-3.5" />
          Sair
        </Button>
      </div>
    </>
  );

  return (
    <div ref={ref} data-crm-layout className="min-h-screen bg-background flex">
      {/* Mobile Header */}
      {isMobile && (
        <div data-crm-mobile-header className="fixed top-0 left-0 right-0 z-50 bg-sidebar border-b border-sidebar-border px-4 py-3 flex items-center gap-3">
          <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Abrir menu" className="text-sidebar-foreground">
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0 bg-sidebar border-sidebar-border">
              <div className="flex flex-col h-full">
                {SidebarContent()}
              </div>
            </SheetContent>
          </Sheet>
          <div className="flex items-center gap-2">
            <img src={logoSrc} alt="EVO CLUB CRM" className="h-8 w-auto max-w-[120px] object-contain" />
          </div>
          <div className="ml-auto flex items-center gap-2">
            {unidadeAtual && (
              <Badge variant="outline" className="text-xs">
                {unidadeAtual.nome}
              </Badge>
            )}
            <NotificationBell className="text-sidebar-foreground" />
          </div>
        </div>
      )}

      {/* Desktop Sidebar */}
      {!isMobile && (
        <aside className="w-64 bg-sidebar border-r border-sidebar-border flex flex-col sticky top-0 h-screen">
          {SidebarContent()}
        </aside>
      )}

      {/* Main content */}
      <main data-crm-content className={cn("flex-1 overflow-auto", isMobile && "pt-16")}>
        {children}
      </main>

      {/* Phone Dialog */}
      <UserPhoneDialog open={phoneDialogOpen} onOpenChange={setPhoneDialogOpen} />
    </div>
  );
});
