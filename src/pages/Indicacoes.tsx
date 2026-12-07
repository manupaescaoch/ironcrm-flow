import { useState, useMemo, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/Layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { format, startOfMonth, endOfMonth, subMonths, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CalendarIcon, Users, Gift, Info, Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Helmet } from 'react-helmet';
import { useToast } from '@/hooks/use-toast';
import { useUnidade } from '@/contexts/UnidadeContext';
import { Link2, Lock } from 'lucide-react';
import { statusIndicacao, podeEditarIndicacao, candidatoIndicadorValido, correspondeConciliacao, podeConfirmarVinculo, vinculoPersistido, evidenciaValida, progressoConciliacao, CRITERIOS_CONFERENCIA, type FiltroConciliacao } from '@/lib/indicacoes';
import { ClubeIndicacoesBeneficios } from '@/components/ClubeIndicacoesBeneficios';
import { RegularizacaoIndicacoesPrevia } from '@/components/indicacoes/RegularizacaoIndicacoesPrevia';
import { IndicacoesFase4 } from '@/components/indicacoes/IndicacoesFase4';
import { useAuth } from '@/contexts/AuthContext';
import { podeConsultarUnidade } from '@/lib/clubeIndicacoes';

type PeriodFilter = 'all' | 'current_month' | 'previous_month' | 'custom';

interface Indicacao {
  id: string;
  quem_indicou: string;
  lead_id: string;
  lead_nome: string;
  data_fechamento: string | null;
  data_interacao: string;
  fechou_matricula: boolean;
  unidade_id: string;
  indicador_lead_id: string | null;
  indicador_nome: string | null;
}

export default function Indicacoes() {
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('all');
  const [customStartDate, setCustomStartDate] = useState<Date | undefined>(startOfMonth(new Date()));
  const [customEndDate, setCustomEndDate] = useState<Date | undefined>(endOfMonth(new Date()));
  const [startOpen, setStartOpen] = useState(false);
  const [endOpen, setEndOpen] = useState(false);
  
  // Edit/Delete state
  const [editingIndicacao, setEditingIndicacao] = useState<Indicacao | null>(null);
  const [deletingIndicacao, setDeletingIndicacao] = useState<Indicacao | null>(null);
  const [editQuemIndicou, setEditQuemIndicou] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { unidadeAtual, unidadesPermitidas, setUnidadeAtual, loading: unidadesLoading } = useUnidade();
  const { user, papelStatus } = useAuth();
  const autorizado = !!unidadeAtual && podeConsultarUnidade(user?.id, papelStatus === 'ok', unidadeAtual.id, unidadesPermitidas);
  const [buscaAluno, setBuscaAluno] = useState('');
  const [filtroConciliacao, setFiltroConciliacao] = useState<FiltroConciliacao>('todas');
  const [identidadeConfirmada, setIdentidadeConfirmada] = useState(false);
  const [criterioConferencia, setCriterioConferencia] = useState('');
  const [observacaoConferencia, setObservacaoConferencia] = useState('');

  // Calculate date range based on filter
  const dateRange = useMemo(() => {
    const now = new Date();
    switch (periodFilter) {
      case 'all':
        return null; // No date filter
      case 'current_month':
        return { start: startOfMonth(now), end: endOfMonth(now) };
      case 'previous_month':
        const prevMonth = subMonths(now, 1);
        return { start: startOfMonth(prevMonth), end: endOfMonth(prevMonth) };
      case 'custom':
        return { 
          start: customStartDate || startOfMonth(now), 
          end: customEndDate || endOfMonth(now) 
        };
      default:
        return null;
    }
  }, [periodFilter, customStartDate, customEndDate]);

  // Fetch ALL indicações for global total (not affected by filter)
  const { data: allIndicacoes = [], isLoading: progressoLoading, isError: progressoErro } = useQuery({
    queryKey: ['indicacoes-total', user?.id, unidadeAtual?.id],
    queryFn: async () => {
      if (!unidadeAtual || !autorizado) return [];
      const { data, error } = await supabase
        .from('interacoes')
        .select('id, lead_id, quem_indicou, fechou_matricula, indicador_lead_id, leads!inner(nome)')
        .eq('unidade_id', unidadeAtual.id)
        .not('quem_indicou', 'is', null)
        .neq('quem_indicou', '');

      if (error) throw error;
      return (data || []).map(item => ({ ...item, lead_nome: item.leads?.nome ?? 'Aluno vinculado', indicador_nome: null as string | null }));
    },
    enabled: autorizado,
  });

  // Fetch indicações filtered by period (for table and period KPIs)
  const { data: indicacoes = [], isLoading } = useQuery({
    queryKey: ['indicacoes-periodo', user?.id, dateRange?.start, dateRange?.end, unidadeAtual?.id],
    queryFn: async () => {
      if (!unidadeAtual || !autorizado) return [];
      let query = supabase
        .from('interacoes')
        .select(`
          id,
          quem_indicou,
          lead_id,
          data_fechamento,
          data_interacao,
          fechou_matricula,
          unidade_id,
          indicador_lead_id,
          leads!inner(nome)
        `)
        .eq('unidade_id', unidadeAtual.id)
        .not('quem_indicou', 'is', null)
        .neq('quem_indicou', '');

      // Apply date filter only if dateRange is set
      if (dateRange) {
        const startStr = format(dateRange.start, 'yyyy-MM-dd');
        const endStr = format(dateRange.end, 'yyyy-MM-dd');
        query = query
          .gte('data_interacao', startStr)
          .lte('data_interacao', endStr + 'T23:59:59');
      }

      const { data, error } = await query.order('data_interacao', { ascending: false });

      if (error) throw error;

      const idsIndicadores = Array.from(new Set((data || []).map((d: any) => d.indicador_lead_id).filter(Boolean)));
      const nomes: Record<string, string> = {};
      if (idsIndicadores.length) {
        const { data: ls } = await supabase.from('leads').select('id, nome').eq('unidade_id', unidadeAtual.id).in('id', idsIndicadores as string[]);
        (ls || []).forEach((l: any) => { nomes[l.id] = l.nome; });
      }

      return (data || []).map((item: any) => ({
        unidade_id: item.unidade_id,
        indicador_lead_id: item.indicador_lead_id ?? null,
        indicador_nome: item.indicador_lead_id ? (nomes[item.indicador_lead_id] ?? null) : null,
        id: item.id,
        quem_indicou: item.quem_indicou,
        lead_id: item.lead_id,
        lead_nome: item.leads?.nome || 'Desconhecido',
        data_fechamento: item.data_fechamento,
        data_interacao: item.data_interacao,
        fechou_matricula: item.fechou_matricula || false,
      })) as Indicacao[];
    },
    enabled: autorizado,
  });

  // Global metrics (not affected by filter) - count unique leads
  const totalIndicacoesCRM = allIndicacoes.length;
  const progresso = progressoConciliacao(allIndicacoes);
  const indicacoesVisiveis = indicacoes.filter(i => correspondeConciliacao(i, filtroConciliacao) && (!buscaAluno || [i.quem_indicou, i.lead_nome, i.indicador_nome ?? ''].some(n => n.toUpperCase().includes(buscaAluno))));
  const indicacoesConfirmadasCRM = new Set(allIndicacoes.filter(i => i.fechou_matricula).map(i => i.lead_id)).size;

  // Period metrics (affected by filter) - count unique leads
  const totalIndicacoesPeriodo = indicacoes.length;
  const indicacoesConfirmadasPeriodo = new Set(indicacoes.filter(i => i.fechou_matricula).map(i => i.lead_id)).size;

  // Group by quem_indicou for summary - count unique leads
  const indicadoresSummary = useMemo(() => {
    const summary: Record<string, { totalSet: Set<string>; confirmadasSet: Set<string> }> = {};
    indicacoes.forEach(ind => {
      if (!summary[ind.quem_indicou]) {
        summary[ind.quem_indicou] = { totalSet: new Set(), confirmadasSet: new Set() };
      }
      summary[ind.quem_indicou].totalSet.add(ind.lead_id);
      if (ind.fechou_matricula) {
        summary[ind.quem_indicou].confirmadasSet.add(ind.lead_id);
      }
    });
    return Object.entries(summary)
      .map(([name, data]) => [name, { total: data.totalSet.size, confirmadas: data.confirmadasSet.size }] as [string, { total: number; confirmadas: number }])
      .sort((a, b) => b[1].total - a[1].total)
      .slice(0, 5);
  }, [indicacoes]);

  // Vínculo do aluno indicador por identidade estável (leads.id)
  const [vinculando, setVinculando] = useState<Indicacao | null>(null);
  const [buscaIndicador, setBuscaIndicador] = useState('');
  const [indicadorSel, setIndicadorSel] = useState<{ id: string; nome: string } | null>(null);
  const { data: candidatos = [], isFetching: candidatosLoading, isError: candidatosErro, refetch: tentarCandidatos } = useQuery({
    queryKey: ['indicacoes-candidatos', user?.id, vinculando?.unidade_id, vinculando?.id, buscaIndicador.trim()],
    queryFn: async () => {
      if (!vinculando || vinculando.unidade_id !== unidadeAtual?.id || !autorizado || buscaIndicador.trim().length < 2) return [];
      const { data, error } = await supabase
        .from('leads')
        .select('id, nome, unidade_id, telefone')
        .eq('unidade_id', vinculando.unidade_id)
        .eq('is_matriculado', true)
        .ilike('nome', `%${buscaIndicador.trim()}%`)
        .order('nome')
        .limit(15);
      if (error) throw error;
      return (data || []).filter((c: any) => candidatoIndicadorValido(vinculando, c));
    },
    enabled: autorizado && vinculando?.unidade_id === unidadeAtual?.id && buscaIndicador.trim().length >= 2,
  });

  useEffect(() => { setVinculando(null); setIndicadorSel(null); setIdentidadeConfirmada(false); }, [user?.id, unidadeAtual?.id]);
  const abrirVinculo = (i: Indicacao) => { setVinculando(i); setBuscaIndicador(''); setIndicadorSel(null); setIdentidadeConfirmada(false); setCriterioConferencia(''); setObservacaoConferencia(''); };

  const handleVincular = async () => {
    if (!user || !vinculando || !indicadorSel || !podeConfirmarVinculo(indicadorSel.id, identidadeConfirmada) || !evidenciaValida(criterioConferencia, observacaoConferencia) || vinculando.unidade_id !== unidadeAtual?.id || !autorizado) return;
    setIsSubmitting(true);
    try {
      const { data, error } = await supabase
        .from('interacoes')
        .update({ indicador_lead_id: indicadorSel.id, indicacao_evidencia: { confirmacao_expressa: true, criterio: criterioConferencia, observacao: observacaoConferencia.trim() } } as any)
        .eq('id', vinculando.id)
        .eq('unidade_id', vinculando.unidade_id)
        .is('indicador_lead_id', null)
        .select('indicador_lead_id, indicacao_evidencia')
        .maybeSingle();
      if (error) throw error;
      if (!vinculoPersistido(data, indicadorSel.id, { usuarioId: user.id, criterio: criterioConferencia, observacao: observacaoConferencia })) throw new Error('Vínculo e evidência não confirmados. Atualize a lista antes de tentar novamente.');
      toast({ title: 'Indicador vinculado', description: `${indicadorSel.nome} vinculado a ${vinculando.lead_nome}.` });
      queryClient.invalidateQueries({ queryKey: ['indicacoes-periodo'] });
      queryClient.invalidateQueries({ queryKey: ['indicacoes-total'] });
      setVinculando(null);
    } catch (error: any) {
      toast({ title: 'Não foi possível vincular', description: error?.message || 'Tente novamente.', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Edit handler
  const handleEdit = (indicacao: Indicacao) => {
    setEditingIndicacao(indicacao);
    setEditQuemIndicou(indicacao.quem_indicou);
  };

  const handleSaveEdit = async () => {
    if (!editingIndicacao || !editQuemIndicou.trim()) return;
    
    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('interacoes')
        .update({ quem_indicou: editQuemIndicou.trim().toUpperCase() })
        .eq('id', editingIndicacao.id);
      
      if (error) throw error;
      
      toast({
        title: 'Indicação atualizada',
        description: 'O nome do indicador foi atualizado com sucesso.',
      });
      
      queryClient.invalidateQueries({ queryKey: ['indicacoes-periodo'] });
      queryClient.invalidateQueries({ queryKey: ['indicacoes-total'] });
      setEditingIndicacao(null);
    } catch (error) {
      console.error('Error updating indicação:', error);
      toast({
        title: 'Erro ao atualizar',
        description: 'Não foi possível atualizar a indicação.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete handler
  const handleDelete = async () => {
    if (!deletingIndicacao) return;
    
    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('interacoes')
        .update({ quem_indicou: null })
        .eq('id', deletingIndicacao.id);
      
      if (error) throw error;
      
      toast({
        title: 'Indicação removida',
        description: 'A indicação foi removida com sucesso.',
      });
      
      queryClient.invalidateQueries({ queryKey: ['indicacoes-periodo'] });
      queryClient.invalidateQueries({ queryKey: ['indicacoes-total'] });
      setDeletingIndicacao(null);
    } catch (error) {
      console.error('Error deleting indicação:', error);
      toast({
        title: 'Erro ao remover',
        description: 'Não foi possível remover a indicação.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Layout>
      <Helmet>
        <title>Clube de Indicações | EVO CLUB CRM</title>
        <meta name="description" content="Indicações comerciais e benefícios conferidos" />
      </Helmet>

      <div className="p-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Clube de Indicações</h1>
          <p className="text-muted-foreground mt-1">{unidadeAtual?.nome}</p>
        </div>

        {/* Info Alert */}
        <div className="flex items-start gap-3 p-4 bg-muted/50 rounded-lg border">
          <Info className="w-5 h-5 text-muted-foreground mt-0.5" />
          <p className="text-sm text-muted-foreground">
            O filtro por período afeta apenas a visualização desta página. 
            Os totais de indicações confirmadas no cadastro do aluno consideram todo o histórico.
          </p>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Filtros</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-end gap-4">
              <div className="space-y-2 w-full sm:w-60">
                <Label htmlFor="unidade-clube-indicacoes">Unidade</Label>
                <Select value={autorizado ? unidadeAtual?.id : ''} disabled={unidadesLoading} onValueChange={id => {
                  const unidade = unidadesPermitidas.find(u => u.id === id);
                  if (unidade) setUnidadeAtual(unidade);
                }}>
                  <SelectTrigger id="unidade-clube-indicacoes"><SelectValue placeholder="Selecione a unidade" /></SelectTrigger>
                  <SelectContent>{unidadesPermitidas.map(u => <SelectItem key={u.id} value={u.id}>{u.nome}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2 w-full sm:w-72">
                <Label htmlFor="busca-aluno-indicacoes">Buscar aluno</Label>
                <Input id="busca-aluno-indicacoes" value={buscaAluno} onChange={e => setBuscaAluno(e.target.value.toUpperCase())} placeholder="Indicador ou indicado" />
              </div>
              <div className="space-y-2 w-full sm:w-60">
                <Label htmlFor="filtro-conciliacao">Conciliação comercial</Label>
                <Select value={filtroConciliacao} onValueChange={v => setFiltroConciliacao(v as FiltroConciliacao)}>
                  <SelectTrigger id="filtro-conciliacao"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas">Todas</SelectItem>
                    <SelectItem value="pendente_conciliacao">Pendentes de conciliação</SelectItem>
                    <SelectItem value="vinculada">Vinculadas</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Período</label>
                <Select value={periodFilter} onValueChange={(v) => setPeriodFilter(v as PeriodFilter)}>
                  <SelectTrigger aria-label="Período" className="w-[180px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todo o Histórico</SelectItem>
                    <SelectItem value="current_month">Mês atual</SelectItem>
                    <SelectItem value="previous_month">Mês anterior</SelectItem>
                    <SelectItem value="custom">Período customizado</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {periodFilter === 'custom' && (
                <>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Data Início</label>
                    <Popover open={startOpen} onOpenChange={setStartOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-[180px] justify-start text-left font-normal",
                            !customStartDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {customStartDate ? format(customStartDate, "dd/MM/yyyy") : "Selecione"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={customStartDate}
                          onSelect={(date) => {
                            setCustomStartDate(date);
                            setStartOpen(false);
                          }}
                          initialFocus
                          className="p-3 pointer-events-auto"
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Data Fim</label>
                    <Popover open={endOpen} onOpenChange={setEndOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-[180px] justify-start text-left font-normal",
                            !customEndDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {customEndDate ? format(customEndDate, "dd/MM/yyyy") : "Selecione"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={customEndDate}
                          onSelect={(date) => {
                            setCustomEndDate(date);
                            setEndOpen(false);
                          }}
                          initialFocus
                          className="p-3 pointer-events-auto"
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </>
              )}

              {dateRange && (
                <div className="text-sm text-muted-foreground">
                  Período: {format(dateRange.start, "dd/MM/yyyy")} - {format(dateRange.end, "dd/MM/yyyy")}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <section aria-label="Progresso da conciliação" className="space-y-3">
          <h2 className="text-lg font-semibold">Conciliação — {unidadeAtual?.nome}</h2>
          {progressoErro ? <p role="alert" className="text-sm text-destructive">Não foi possível consultar o progresso.</p> :
            <dl className="grid grid-cols-3 gap-4 border-y py-4">
              {(['total', 'vinculadas', 'pendentes'] as const).map(campo => <div key={campo}>
                <dt className="text-sm text-muted-foreground">{campo === 'total' ? 'Total' : campo === 'vinculadas' ? 'Vinculadas' : 'Pendentes'}</dt>
                <dd className="text-2xl font-semibold" data-testid={`conciliacao-${campo}`}>{progressoLoading || !autorizado ? '—' : progresso[campo]}</dd>
              </div>)}
            </dl>}
        </section>

        {unidadeAtual && autorizado && <IndicacoesFase4 key={`f4-${unidadeAtual.id}`} unidadeId={unidadeAtual.id} userId={user?.id} />}
        {unidadeAtual && autorizado && <RegularizacaoIndicacoesPrevia key={`f3-${unidadeAtual.id}`} unidadeId={unidadeAtual.id} userId={user?.id} />}
        {unidadeAtual && <ClubeIndicacoesBeneficios key={unidadeAtual.id} unidadeId={unidadeAtual.id} origens={allIndicacoes} busca={buscaAluno} />}

        {/* Total do CRM (Fixo) */}
        <div className="space-y-2">
          <h2 className="text-lg font-semibold text-muted-foreground">Total do CRM (Todo o Histórico)</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="border-primary/20 bg-primary/5">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total de Indicações</CardTitle>
                <Users className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalIndicacoesCRM}</div>
                <p className="text-xs text-muted-foreground">todo o histórico</p>
              </CardContent>
            </Card>

            <Card className="border-primary/20 bg-primary/5">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Indicações Confirmadas</CardTitle>
                <Gift className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{indicacoesConfirmadasCRM}</div>
                <p className="text-xs text-muted-foreground">com matrícula fechada</p>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-lg font-semibold text-muted-foreground">No Período Selecionado</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total no Período</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalIndicacoesPeriodo}</div>
                <p className="text-xs text-muted-foreground">indicações registradas</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Confirmadas no Período</CardTitle>
                <Gift className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{indicacoesConfirmadasPeriodo}</div>
                <p className="text-xs text-muted-foreground">com matrícula fechada</p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Top Indicadores */}
        {indicadoresSummary.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Top Indicadores no Período</CardTitle>
              <CardDescription>Quem mais indicou no período selecionado</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {indicadoresSummary.map(([nome, stats]) => (
                  <Badge key={nome} variant="secondary" className="text-sm py-1.5 px-3">
                    {nome}: {stats.total} ({stats.confirmadas} confirmadas)
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Lista de Indicações</CardTitle>
            <CardDescription>
              Detalhamento das indicações no período selecionado
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : indicacoesVisiveis.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                Nenhuma indicação encontrada no período selecionado.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Quem Indicou</TableHead>
                    <TableHead>Aluno Indicado</TableHead>
                    <TableHead>Data da Interação</TableHead>
                    <TableHead>Data da Matrícula</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[100px]">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {indicacoesVisiveis.map((indicacao) => (
                    <TableRow key={indicacao.id}>
                      <TableCell className="font-medium">
                        <div>{indicacao.quem_indicou}</div>
                        {statusIndicacao(indicacao) === 'vinculada' ? (
                          <Badge variant="outline" className="mt-1 text-xs font-normal">
                            <Lock className="h-3 w-3 mr-1" />Vinculado: {indicacao.indicador_nome ?? 'aluno'}
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="mt-1 text-xs font-normal">Pendente de conciliação</Badge>
                        )}
                      </TableCell>
                      <TableCell>{indicacao.lead_nome}</TableCell>
                      <TableCell>
                        {format(parseISO(indicacao.data_interacao), "dd/MM/yyyy", { locale: ptBR })}
                      </TableCell>
                      <TableCell>
                        {indicacao.data_fechamento 
                          ? format(parseISO(indicacao.data_fechamento), "dd/MM/yyyy", { locale: ptBR })
                          : '-'
                        }
                      </TableCell>
                      <TableCell>
                        <Badge variant={indicacao.fechou_matricula ? "default" : "secondary"}>
                          {indicacao.fechou_matricula ? 'Confirmada' : 'Pendente'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {podeEditarIndicacao(indicacao) && (
                          <>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Vincular aluno indicador"
                            onClick={() => abrirVinculo(indicacao)}
                          >
                            <Link2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Editar indicação"
                            onClick={() => handleEdit(indicacao)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Excluir indicação"
                            onClick={() => setDeletingIndicacao(indicacao)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                          </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Edit Modal */}
      <Dialog open={!!editingIndicacao} onOpenChange={(open) => !open && setEditingIndicacao(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Indicação</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Aluno Indicado</Label>
              <Input value={editingIndicacao?.lead_nome || ''} disabled />
            </div>
            <div className="space-y-2">
              <Label htmlFor="quem_indicou">Quem Indicou</Label>
              <Input
                id="quem_indicou"
                value={editQuemIndicou}
                onChange={(e) => setEditQuemIndicou(e.target.value)}
                placeholder="Nome de quem indicou"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingIndicacao(null)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveEdit} disabled={isSubmitting}>
              {isSubmitting ? 'Salvando...' : 'Salvar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Vincular indicador */}
      <Dialog open={!!vinculando} onOpenChange={(open) => !open && setVinculando(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Vincular aluno indicador</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1 text-sm">
              <div><span className="text-muted-foreground">Aluno indicado:</span> {vinculando?.lead_nome}</div>
              <div><span className="text-muted-foreground">Registrado como:</span> {vinculando?.quem_indicou}</div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="busca_indicador">Buscar aluno matriculado da unidade</Label>
              <Input
                id="busca_indicador"
                value={buscaIndicador}
                onChange={(e) => { setBuscaIndicador(e.target.value.toUpperCase()); setIndicadorSel(null); setIdentidadeConfirmada(false); setCriterioConferencia(''); setObservacaoConferencia(''); }}
                placeholder="Digite ao menos 2 letras do nome"
              />
              <div className="max-h-56 overflow-y-auto rounded-md border divide-y">
                {buscaIndicador.trim().length < 2 ? (
                  <p className="p-3 text-sm text-muted-foreground">Confira o nome e o telefone antes de vincular.</p>
                ) : candidatosLoading ? <p className="p-3 text-sm text-muted-foreground">Buscando alunos…</p>
                : candidatosErro ? <div className="p-3"><p role="alert" className="text-sm text-destructive">Não foi possível buscar os alunos.</p><Button variant="outline" onClick={() => tentarCandidatos()}>Tentar novamente</Button></div>
                : candidatos.length === 0 ? (
                  <p className="p-3 text-sm text-muted-foreground">Nenhum aluno encontrado.</p>
                ) : candidatos.map((c: any) => (
                  <Button
                    key={c.id}
                    type="button"
                    variant="ghost"
                    onClick={() => { setIndicadorSel({ id: c.id, nome: c.nome }); setIdentidadeConfirmada(false); setCriterioConferencia(''); setObservacaoConferencia(''); }}
                    className={cn('w-full h-auto whitespace-normal justify-start text-left p-2 text-sm flex-col items-start', indicadorSel?.id === c.id && 'bg-muted font-medium')}
                  >
                    <span>{c.nome}</span><span className="text-muted-foreground">{c.telefone ? `Telefone final ${String(c.telefone).replace(/\D/g, '').slice(-4)}` : 'Sem telefone'} · {unidadeAtual?.nome}</span>
                  </Button>
                ))}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Após vincular, a indicação fica consolidada: não pode ser trocada nem removida. Descontos e conferência são feitos pela gestão.
            </p>
            {indicadorSel && <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="criterio-conferencia">Como a identidade foi conferida</Label>
                <Select value={criterioConferencia} onValueChange={v => { setCriterioConferencia(v); setIdentidadeConfirmada(false); }}>
                  <SelectTrigger id="criterio-conferencia"><SelectValue placeholder="Selecione a conferência realizada" /></SelectTrigger>
                  <SelectContent>{Object.entries(CRITERIOS_CONFERENCIA).map(([valor, label]) => <SelectItem key={valor} value={valor}>{label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="evidencia-conferencia">Evidência da conferência (10 a 500 caracteres)</Label>
                <Input id="evidencia-conferencia" value={observacaoConferencia} maxLength={500} onChange={e => { setObservacaoConferencia(e.target.value.toUpperCase()); setIdentidadeConfirmada(false); }} />
              </div>
              <div className="flex items-start gap-2">
              <Checkbox id="confirmar-identidade-indicador" checked={identidadeConfirmada} onCheckedChange={v => setIdentidadeConfirmada(v === true)} />
              <Label htmlFor="confirmar-identidade-indicador" className="text-sm leading-relaxed">Conferi a identidade de {indicadorSel.nome} como indicador de {vinculando?.lead_nome}. Este vínculo é comercial, não confirma cadastro de aluno ou benefício.</Label>
              </div>
            </div>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setVinculando(null)}>Cancelar</Button>
            <Button onClick={handleVincular} disabled={!podeConfirmarVinculo(indicadorSel?.id, identidadeConfirmada) || !evidenciaValida(criterioConferencia, observacaoConferencia) || isSubmitting}>
              {isSubmitting ? 'Vinculando...' : 'Confirmar vínculo'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingIndicacao} onOpenChange={(open) => !open && setDeletingIndicacao(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover Indicação</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja remover a indicação de "{deletingIndicacao?.quem_indicou}" para o aluno "{deletingIndicacao?.lead_nome}"?
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={isSubmitting}>
              {isSubmitting ? 'Removendo...' : 'Remover'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
}
