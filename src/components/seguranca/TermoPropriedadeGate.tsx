import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Loader2, LogOut, ShieldCheck, ShieldOff } from 'lucide-react';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuth } from '@/contexts/AuthContext';
import { useUnidade } from '@/contexts/UnidadeContext';
import { supabase } from '@/integrations/supabase/client';
import { cacheRetratos } from '@/lib/cacheConsultas';
import { chamarSegurancaTermo, ErroSegurancaTermo, registrarEventoSeguranca, sairDesteAparelho, type StatusTermo } from '@/lib/segurancaTermo';
import { useToast } from '@/hooks/use-toast';
import logo from '@/assets/evo-crm-logo-novo.png.asset.json';
import { assetUrl } from '@/lib/assetUrl';

export const CHAVE_STATUS_TERMO = 'termo-propriedade-status';

/**
 * Aviso obrigatório de propriedade intelectual. Quem precisa aceitar é decidido no banco
 * (unidades exigidas, versão do termo, administrador geral); o próprio banco bloqueia os dados
 * dessas unidades até o aceite, então esta janela não é a proteção — apenas o caminho para aceitar.
 */
export function TermoPropriedadeGate() {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [concordo, setConcordo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const suspensoInformado = useRef<string | null>(null);
  const { unidadesPermitidas, unidadeAtual, setUnidadeAtual } = useUnidade();
  // Quem também trabalha em unidades sem aviso pode seguir nelas sem aceitar (só nesta sessão);
  // o aviso volta ao abrir de novo a plataforma ou ao entrar numa unidade que exige o aceite.
  const [adiadoPara, setAdiadoPara] = useState<string | null>(null);

  const { data: status } = useQuery({
    queryKey: [CHAVE_STATUS_TERMO, user?.id ?? null],
    enabled: !!user && !loading,
    staleTime: 60_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    queryFn: async (): Promise<StatusTermo | null> => {
      const { data, error } = await supabase.rpc('termo_meu_status' as never);
      if (error) throw error;
      return (data as unknown as StatusTermo) ?? null;
    },
  });

  useEffect(() => setConcordo(false), [status?.termo_versao_id, user?.id]);

  // Sessão encerrada pelo administrador geral: o banco já bloqueia os dados; aqui só volta ao login.
  const encerrada = !!user && status?.sessao_encerrada === true;
  const saidaForcada = useRef(false);
  useEffect(() => {
    if (!encerrada || saidaForcada.current) return;
    saidaForcada.current = true;
    void (async () => {
      cacheRetratos.limpar();
      await sairDesteAparelho('local');
      queryClient.clear();
      toast({ title: 'Sua sessão foi encerrada', description: 'Entre novamente para continuar.' });
      navigate('/login', { replace: true });
      saidaForcada.current = false;
    })();
  }, [encerrada, navigate, queryClient, toast]);
  useEffect(() => setAdiadoPara(null), [user?.id, status?.termo_versao_id]);

  const revogado = !!user && !encerrada && status?.revogado === true;
  const exigeAceite = !!user && !revogado && status?.exige_aceite === true && !!status.termo_versao_id;

  const semAviso = useMemo(() => {
    const bloqueadas = new Set([...(status?.unidades_pendentes || []), ...(status?.unidades_revogadas || [])]);
    return unidadesPermitidas.filter((u) => !bloqueadas.has(u.id));
  }, [unidadesPermitidas, status?.unidades_pendentes, status?.unidades_revogadas]);

  const atualExige = !!unidadeAtual && (status?.unidades_pendentes || []).includes(unidadeAtual.id);
  const exige = exigeAceite && !(adiadoPara === user?.id && semAviso.length > 0 && !atualExige);

  const continuarSemAceitar = () => {
    if (!user || semAviso.length === 0) return;
    if (!unidadeAtual || !semAviso.some((u) => u.id === unidadeAtual.id)) setUnidadeAtual(semAviso[0]);
    setAdiadoPara(user.id);
  };

  const nomesSemAviso = semAviso.map((u) => u.nome).join(', ');

  useEffect(() => {
    if (revogado && user && suspensoInformado.current !== user.id) {
      suspensoInformado.current = user.id;
      registrarEventoSeguranca('acesso_suspenso');
    }
  }, [revogado, user]);

  // Se a janela some da página enquanto ainda é obrigatória (removida à mão), registra uma tentativa
  // de contornar o aviso. Os dados continuam bloqueados no banco; isto é só evidência para o administrador.
  const mostrar = !!user && (exige || revogado);
  const contornoInformado = useRef<string | null>(null);
  useEffect(() => {
    if (!mostrar || !user) return;
    let ausente = 0;
    const timer = window.setInterval(() => {
      ausente = document.querySelector('[data-termo-pi-janela]') ? 0 : ausente + 1;
      if (ausente >= 2 && contornoInformado.current !== user.id) {
        contornoInformado.current = user.id;
        registrarEventoSeguranca('tentativa_contornar_aviso', { motivo: 'Janela do aviso removida da página' });
      }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [mostrar, user]);

  if (!user || (!exige && !revogado)) return null;

  const sair = async (recusou: boolean) => {
    setSaindo(true);
    if (recusou) await chamarSegurancaTermo('recusar').catch(() => undefined);
    await signOut();
    navigate('/login', { replace: true });
    setSaindo(false);
  };

  const aceitar = async () => {
    if (!concordo || !status?.termo_versao_id) return;
    setEnviando(true);
    try {
      await chamarSegurancaTermo('aceitar', { termo_versao_id: status.termo_versao_id, confirmo: true });
      // Dados lidos enquanto o aceite estava pendente vieram vazios: relê tudo.
      cacheRetratos.limpar();
      await queryClient.invalidateQueries();
      toast({ title: 'Aceite registrado', description: 'Obrigado. Você já pode continuar usando a plataforma.' });
    } catch (e) {
      const codigo = e instanceof ErroSegurancaTermo ? e.codigo : 'falha';
      if (codigo === 'versao_desatualizada') await queryClient.invalidateQueries({ queryKey: [CHAVE_STATUS_TERMO] });
      toast({
        title: 'Não foi possível registrar o aceite',
        description: codigo === 'versao_desatualizada' ? 'O termo foi atualizado. Leia a nova versão e aceite novamente.' : 'Verifique sua conexão e tente de novo.',
        variant: 'destructive',
      });
    } finally {
      setEnviando(false);
    }
  };

  const bloquearFechamento = (e: Event) => e.preventDefault();

  return (
    <AlertDialog open onOpenChange={() => undefined}>
      <AlertDialogContent
        data-termo-pi-janela=""
        onEscapeKeyDown={bloquearFechamento}
        className="w-[calc(100vw-1.5rem)] max-w-2xl gap-0 overflow-hidden border-primary/25 p-0 shadow-2xl sm:rounded-2xl"
      >
        <div className="relative border-b border-border bg-gradient-to-br from-primary/15 via-primary/5 to-transparent px-5 pb-5 pt-6 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="h-10 w-28 rounded-lg shadow-sm bg-[#0A0F1E] flex items-center justify-center px-1.5 shrink-0">
              <img src={assetUrl(logo.url)} alt="EVO Club CRM" className="h-full w-full object-contain" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">EVO CLUB CRM</p>
              <AlertDialogTitle className="mt-0.5 text-base font-bold leading-snug text-foreground sm:text-lg">
                {revogado ? 'ACESSO SUSPENSO' : status?.titulo || 'AVISO LEGAL | PROPRIEDADE INTELECTUAL E SEGURANÇA'}
              </AlertDialogTitle>
            </div>
            {revogado
              ? <ShieldOff className="ml-auto h-6 w-6 shrink-0 text-destructive" />
              : <ShieldCheck className="ml-auto h-6 w-6 shrink-0 text-primary" />}
          </div>
        </div>

        {revogado ? (
          <div className="space-y-5 px-5 py-6 sm:px-8">
            <AlertDialogDescription className="text-sm leading-relaxed text-muted-foreground">
              O acesso desta conta à plataforma está suspenso. Se você acredita que isso é um engano, fale com a administração.
            </AlertDialogDescription>
            <Button variant="outline" className="w-full sm:w-auto" onClick={() => sair(false)} disabled={saindo}>
              {saindo ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LogOut className="mr-2 h-4 w-4" />}
              Sair da plataforma
            </Button>
          </div>
        ) : (
          <>
            <AlertDialogDescription asChild>
              <div>
                <div
                  tabIndex={0}
                  aria-label="Texto integral do aviso"
                  className="max-h-[45vh] space-y-3 overflow-y-auto overscroll-contain px-5 py-5 text-[13.5px] leading-relaxed text-foreground/90 focus:outline-none sm:max-h-[50vh] sm:px-8 sm:text-sm"
                >
                  {(status?.conteudo || '').split(/\n\s*\n/).map((p, i) => <p key={i}>{p.trim()}</p>)}
                </div>
              </div>
            </AlertDialogDescription>
            <div className="space-y-4 border-t border-border bg-muted/40 px-5 py-5 sm:px-8">
              <label htmlFor="termo-concordo" className="flex cursor-pointer items-start gap-3">
                <Checkbox
                  id="termo-concordo"
                  checked={concordo}
                  onCheckedChange={(v) => setConcordo(v === true)}
                  className="mt-0.5"
                />
                <span className="text-sm font-medium leading-snug text-foreground">
                  Declaro que li, compreendi e concordo com os termos apresentados.
                </span>
              </label>
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
                <Button variant="ghost" className="text-muted-foreground" onClick={() => sair(true)} disabled={saindo || enviando}>
                  {saindo ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LogOut className="mr-2 h-4 w-4" />}
                  Não concordo, sair da plataforma
                </Button>
                <Button onClick={aceitar} disabled={!concordo || enviando || saindo} className="sm:min-w-[200px]">
                  {enviando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Aceitar e continuar
                </Button>
              </div>
              {semAviso.length > 0 && (
                <div className="border-t border-border pt-3 text-center">
                  <Button variant="link" size="sm" className="h-auto whitespace-normal p-0 text-xs text-muted-foreground" onClick={continuarSemAceitar} disabled={saindo || enviando}>
                    Agora não, usar apenas {semAviso.length === 1 ? 'a unidade' : 'as unidades'} {nomesSemAviso}
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
