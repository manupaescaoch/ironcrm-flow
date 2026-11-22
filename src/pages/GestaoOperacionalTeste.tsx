import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, CalendarDays, List, Kanban, Repeat, BarChart3, Calendar, RefreshCw, Search, LockKeyhole, ArrowUpRight, AlertTriangle, Eye } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { useAuth } from '@/contexts/AuthContext';
import { useUnidade } from '@/contexts/UnidadeContext';
import { useGestaoOperacionalTeste } from '@/hooks/useGestaoOperacionalTeste';
import { consolidarOperacional, escopoGestaoTeste, itemDeTarefa, periodoValido, resumirItens, type ItemOperacional } from '@/lib/gestaoOperacionalTeste';
import { getTodayInBrasilia, parseDateOnly, formatDateLocal, formatDateOnly, formatTimestampInBrasilia } from '@/lib/brasilia';
import { startOfWeek, endOfWeek } from 'date-fns';
import { TarefasKanban } from '@/components/tarefas/TarefasKanban';
import { TarefasLista } from '@/components/tarefas/TarefasLista';
import { TarefasCalendario } from '@/components/tarefas/TarefasCalendario';
import { TarefasExport } from '@/components/tarefas/TarefasExport';
import { OperacionalItensConsulta, StatusConsulta } from '@/components/operacional/OperacionalItensConsulta';
import { OperacionalDetalheConsulta } from '@/components/operacional/OperacionalDetalheConsulta';
import { CronogramaSemanaConsulta } from '@/components/operacional/CronogramaSemanaConsulta';
import { OperacionalDashboard } from '@/components/operacional/OperacionalDashboard';
import { valoresUnidadesOperacionais } from '@/lib/operacionalEscopoRelatorios';
import { toast } from 'sonner';
import { GestaoOperacionalComandos } from '@/components/operacional/GestaoOperacionalComandos';

function SelectFiltro({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: Array<{ value: string; label: string }> }) {
  return <Select value={value} onValueChange={onChange}><SelectTrigger aria-label={label} className="w-full min-w-0"><SelectValue placeholder={label} /></SelectTrigger><SelectContent>{options.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select>;
}
function Indicadores({ itens, parcial }: { itens: ItemOperacional[]; parcial: boolean }) {
  const n = resumirItens(itens);
  return <div className="grid grid-cols-2 gap-x-4 gap-y-4 border-y border-border py-4 lg:grid-cols-4">
    {[['Itens confirmados', n.total], ['Pendentes', n.pendentes], ['Atrasados', n.atrasadas], ['Concluídos', n.concluidas]].map(([label, value]) => <div key={label} className="min-w-0"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{parcial ? '—' : value}</p></div>)}
    {n.aVerificar > 0 && <p className="col-span-2 text-xs text-muted-foreground lg:col-span-4">{n.aVerificar} ocorrência(s) com programação ou confirmação a verificar.</p>}
  </div>;
}
function ResumoAgrupado({ title, itens, chave, nome }: { title: string; itens: ItemOperacional[]; chave: (i: ItemOperacional) => string; nome: (key: string) => string }) {
  const groups = new Map<string, ItemOperacional[]>();
  itens.forEach(i => { const k = chave(i); groups.set(k, [...(groups.get(k) || []), i]); });
  return <section className="space-y-3"><h3 className="text-sm font-semibold">{title}</h3><div className="divide-y divide-border">{groups.size ? [...groups].map(([k, rows]) => {
    const s = resumirItens(rows);
    return <div key={k} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"><span className="min-w-0 break-words font-medium">{nome(k)}</span><span className="text-xs text-muted-foreground">{s.total} itens · {s.concluidas} concluídos · {s.atrasadas} atrasados{s.aVerificar ? ` · ${s.aVerificar} a verificar` : ''}</span></div>;
  }) : <p className="py-5 text-sm text-muted-foreground">Sem registros neste recorte.</p>}</div></section>;
}
export default function GestaoOperacionalTeste() {
  const { user, userRole, paginasPermitidas } = useAuth();
  const { unidadeAtual, unidadesPermitidas, loading: unidadeLoading } = useUnidade();
  const hoje = getTodayInBrasilia();
  const hojeDate = parseDateOnly(hoje) || new Date();
  const [inicio, setInicio] = useState(() => formatDateLocal(startOfWeek(hojeDate, { weekStartsOn: 1 })));
  const [fim, setFim] = useState(() => formatDateLocal(endOfWeek(hojeDate, { weekStartsOn: 1 })));
  const [alvo, setAlvo] = useState('');
  const [aba, setAba] = useState('hoje');
  const [modoTarefas, setModoTarefas] = useState('kanban');
  const [busca, setBusca] = useState('');
  const [setor, setSetor] = useState('todos');
  const [colaborador, setColaborador] = useState('todos');
  const [status, setStatus] = useState('todos');
  const [prioridade, setPrioridade] = useState('todas');
  const [arquivadas, setArquivadas] = useState(false);
  const [selecionado, setSelecionado] = useState<ItemOperacional | null>(null);
  const unidadeAlvo = alvo || unidadeAtual?.id || '';
  const data = useGestaoOperacionalTeste(unidadeAlvo, inicio, fim);
  const scope = escopoGestaoTeste(paginasPermitidas, userRole);
  const valid = periodoValido(inicio, fim);
  useEffect(() => { setAlvo(''); setSelecionado(null); setColaborador('todos'); setSetor('todos'); }, [unidadeAtual?.id, user?.id]);
  useEffect(() => { setSelecionado(null); }, [unidadeAlvo, inicio, fim]);
  useEffect(() => { if ((aba === 'tarefas' && !scope.tarefas) || (['cronograma', 'rotinas', 'relatorios'].includes(aba) && !scope.operacional)) setAba('hoje'); }, [aba, scope.tarefas, scope.operacional]);
  const nomes = useMemo(() => new Map(unidadesPermitidas.map(u => [u.id, u.nome])), [unidadesPermitidas]);
  const consolidado = useMemo(() => consolidarOperacional({ tasks: data.tasks,
    atividades: data.errors.includes('Execuções do cronograma') ? [] : data.atividades,
    rotinas: data.errors.includes('Confirmações de rotinas') ? [] : data.rotinas,
    execucoes: data.execucoes, rotinaExecucoes: data.rotinaExecucoes, pendencias: data.pendencias, inicio, fim, unidadeIds: data.unidadeIds }), [data.tasks, data.atividades, data.rotinas, data.execucoes, data.rotinaExecucoes, data.pendencias, data.errors.join(','), data.unidadeIds.join(','), inicio, fim]);
  function match(i: ItemOperacional) {
    if (busca && !`${i.titulo} ${i.responsavel || ''}`.toUpperCase().includes(busca.toUpperCase())) return false;
    if (setor !== 'todos' && (i.setor || 'sem') !== setor) return false;
    if (colaborador !== 'todos' && (colaborador === 'sem' ? !!i.colaborador_id : i.colaborador_id !== colaborador)) return false;
    if (status !== 'todos' && i.status !== status) return false;
    if (prioridade !== 'todas' && i.prioridade !== prioridade) return false;
    return true;
  }
  const filtrados = consolidado.itens.filter(match);
  const tarefas = data.tasks.filter(t => (arquivadas || !t.arquivada) && match(itemDeTarefa(t)));
  const itensHoje = filtrados.filter(i => i.origem === 'tarefa' ? i.dia === hoje || i.status === 'atrasada' || (!i.dia && i.status !== 'concluida') : i.dia === hoje);
  const relatorio = filtrados.filter(i => i.dia && i.dia >= inicio && i.dia <= fim);
  const setores = [...new Set(consolidado.itens.map(i => i.setor || 'sem'))].sort();
  const progresso = useMemo(() => {
    const map: Record<string, { completed: number; total: number } | null> = {};
    data.tasks.forEach(t => { const sub = data.subtarefas.filter(s => s.task_id === t.id); map[t.id] = sub.length ? { completed: sub.filter(s => s.concluido).length, total: sub.length } : null; });
    return map;
  }, [data.tasks, data.subtarefas]);
  async function semGravacao() { toast.error('Versão de consulta. Nenhum dado foi alterado.'); }
  const fonteFalhou = (nomesFontes: string[]) => data.errors.some(e => nomesFontes.includes(e));
  const operacaoFalhou = fonteFalhou(['Cronograma', 'Rotinas', 'Execuções do cronograma', 'Confirmações de rotinas']);
  const alerta = <div role="alert" className="flex flex-col items-start gap-3 border border-destructive/40 bg-destructive/5 p-4 text-sm sm:flex-row sm:items-center"><AlertTriangle className="h-4 w-4 shrink-0 text-destructive" /><span className="min-w-0 flex-1 break-words">Leitura parcial: {data.errors.join(', ')}. Totais consolidados indisponíveis.</span><Button variant="outline" size="sm" disabled={data.isFetching} onClick={() => data.refetch()}>Tentar novamente</Button></div>;
  const vazioFonte = <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">Não foi possível consultar esta área.</p>;
  return <Layout><main className="min-w-0 space-y-5 p-4 md:p-6" data-operacional-teste>
    <header className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
      <div className="min-w-0"><div className="mb-2 flex flex-wrap items-center gap-2"><ClipboardList className="h-5 w-5 text-primary" /><Badge variant="outline" className="gap-1"><LockKeyhole className="h-3 w-3" />Consulta · Teste</Badge><span className="text-xs text-muted-foreground">{unidadeAlvo === 'rede' ? 'Rede autorizada' : nomes.get(unidadeAlvo) || 'Selecione uma unidade'}</span></div><h1 className="break-words text-2xl font-semibold">Gestão Operacional</h1></div>
      <div className="flex flex-wrap items-center gap-2">
        <Button asChild size="sm" variant="outline"><Link to="/design-system-teste/gestao-operacional/homologacao">Laboratório · Fase 2</Link></Button>
        {scope.tarefas && <Button asChild size="sm" variant="outline"><Link to="/tarefas">Tarefas originais <ArrowUpRight className="h-3.5 w-3.5" /></Link></Button>}
        {scope.operacional && <Button asChild size="sm" variant="outline"><Link to="/operacional">Operacional original <ArrowUpRight className="h-3.5 w-3.5" /></Link></Button>}
        <Tooltip><TooltipTrigger asChild><Button variant="outline" size="icon" aria-label="Atualizar Gestão Operacional" disabled={data.isFetching || !unidadeAlvo || !valid} onClick={() => data.refetch()}><RefreshCw className={`h-4 w-4 ${data.isFetching ? 'animate-spin' : ''}`} /></Button></TooltipTrigger><TooltipContent>Atualizar</TooltipContent></Tooltip>
      </div>
    </header>
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              <div className="relative min-w-0"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label="Buscar registro ou responsável" placeholder="BUSCAR REGISTRO" className="pl-9" value={busca} onChange={e => setBusca(e.target.value.toUpperCase())} /></div>
      <SelectFiltro label="Unidade" value={unidadeAlvo} onChange={setAlvo} options={[...(unidadesPermitidas.length > 1 ? [{ value: 'rede', label: 'Rede · unidades autorizadas' }] : []), ...unidadesPermitidas.map(u => ({ value: u.id, label: u.nome }))]} />
      <SelectFiltro label="Setor" value={setor} onChange={setSetor} options={[{ value: 'todos', label: 'Todos os setores' }, ...setores.map(s => ({ value: s, label: s === 'sem' ? 'Sem setor' : s }))]} />
      <SelectFiltro label="Colaborador vinculado" value={colaborador} onChange={setColaborador} options={[{ value: 'todos', label: 'Todos os responsáveis' }, { value: 'sem', label: 'Sem identidade vinculada' }, ...data.funcionarios.map(f => ({ value: f.id, label: `${f.nome} · ${nomes.get(f.unidade_id) || '—'}` }))]} />
    </div>
    <div className="flex flex-wrap items-end gap-3">
      <div className="min-w-0"><Label htmlFor="operacional-inicio" className="text-xs">Início do período</Label><Input id="operacional-inicio" type="date" value={inicio} onChange={e => setInicio(e.target.value)} className="mt-1 w-[155px] max-w-full" /></div>
      <div className="min-w-0"><Label htmlFor="operacional-fim" className="text-xs">Fim do período</Label><Input id="operacional-fim" type="date" value={fim} onChange={e => setFim(e.target.value)} className="mt-1 w-[155px] max-w-full" /></div>
      <div className="w-full sm:w-[175px]"><SelectFiltro label="Situação" value={status} onChange={setStatus} options={[{ value: 'todos', label: 'Todas as situações' }, ...['a_fazer', 'pendente', 'em_andamento', 'aguardando', 'atrasada', 'concluida', 'a_verificar'].map((v, i) => ({ value: v, label: ['A fazer', 'Pendente', 'Em andamento', 'Aguardando', 'Atrasada', 'Concluída', 'A verificar'][i] }))]} /></div>
      <div className="w-full sm:w-[160px]"><SelectFiltro label="Prioridade" value={prioridade} onChange={setPrioridade} options={[{ value: 'todas', label: 'Todas as prioridades' }, ...['critica', 'alta', 'media', 'normal', 'baixa'].map((v, i) => ({ value: v, label: ['Crítica', 'Alta', 'Média', 'Normal', 'Baixa'][i] }))]} /></div>
      <p className="min-w-0 text-xs text-muted-foreground sm:ml-auto">{data.isFetching ? 'Atualizando…' : data.atualizadoEm ? `Última leitura ${formatTimestampInBrasilia(new Date(data.atualizadoEm))}` : 'Aguardando leitura'}{data.errors.length ? ' · Parcial' : ''}</p>
    </div>
    {!valid && <p role="alert" className="text-sm text-destructive">Período inválido. Selecione até 93 dias, com início anterior ou igual ao fim.</p>}
    {data.errors.length > 0 && alerta}
    {unidadeLoading || data.isLoading ? <div role="status" aria-label="Carregando Gestão Operacional" className="space-y-3"><Skeleton className="h-24" /><Skeleton className="h-96" /></div> : !unidadeAlvo ? <p className="py-12 text-center text-muted-foreground">Nenhuma unidade selecionada.</p> : <Tabs value={aba} onValueChange={setAba} className="min-w-0 space-y-5">
      <div className="max-w-full"><TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 bg-transparent p-0">
        <TabsTrigger value="hoje" className="gap-1.5"><CalendarDays className="h-4 w-4" />Hoje</TabsTrigger>
        {scope.tarefas && <TabsTrigger value="tarefas" className="gap-1.5"><ClipboardList className="h-4 w-4" />Tarefas</TabsTrigger>}
        {scope.operacional && <><TabsTrigger value="cronograma" className="gap-1.5"><Calendar className="h-4 w-4" />Cronograma</TabsTrigger><TabsTrigger value="rotinas" className="gap-1.5"><Repeat className="h-4 w-4" />Rotinas</TabsTrigger><TabsTrigger value="relatorios" className="gap-1.5"><BarChart3 className="h-4 w-4" />Relatórios</TabsTrigger></>}
        {(scope.tarefas || scope.operacional) && <TabsTrigger value="comandos" className="gap-1.5"><ClipboardList className="h-4 w-4" />Comandos</TabsTrigger>}
      </TabsList></div>
      <TabsContent value="comandos" className="min-w-0">
        {user && unidadeAtual && unidadeAlvo === unidadeAtual.id && unidadesPermitidas.some(u => u.id === unidadeAtual.id) ? <GestaoOperacionalComandos key={`${user.id}:${unidadeAtual.id}:${scope.tarefas}:${scope.operacional}`} tarefas={scope.tarefas} operacional={scope.operacional} /> : <p role="status" className="py-8 text-sm text-muted-foreground">Comandos indisponíveis para este recorte.</p>}
      </TabsContent>
      <TabsContent value="hoje" className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-base font-semibold">Hoje e atrasos</h2><span className="text-xs text-muted-foreground">{hojeDate.toLocaleDateString('pt-BR')} · Recife</span></div>
        {scope.operacional && (hoje < inicio || hoje > fim) && <p className="text-sm text-muted-foreground">Hoje está fora do período consultado; atividades e rotinas de hoje não estão incluídas.</p>}
        <Indicadores itens={itensHoje} parcial={data.errors.length > 0 || !valid || (scope.operacional && (hoje < inicio || hoje > fim))} />
        <OperacionalItensConsulta itens={itensHoje} nomesUnidades={nomes} onSelect={setSelecionado} />
        {consolidado.alertas.filter(match).length > 0 && <section className="space-y-3 border-t border-border pt-4"><h3 className="text-sm font-semibold">Pendências da origem</h3><OperacionalItensConsulta itens={consolidado.alertas.filter(match)} nomesUnidades={nomes} onSelect={setSelecionado} /></section>}
      </TabsContent>
      {scope.tarefas && <TabsContent value="tarefas" className="min-w-0 space-y-4">
        {fonteFalhou(['Tarefas']) ? vazioFonte : <>
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-base font-semibold">Tarefas <span className="text-xs font-normal text-muted-foreground">· Todos os prazos</span></h2><div className="flex flex-wrap items-center gap-3"><div className="flex items-center gap-2"><Switch id="consulta-arquivadas" checked={arquivadas} onCheckedChange={setArquivadas} /><Label htmlFor="consulta-arquivadas" className="text-xs">Arquivadas</Label></div><TarefasExport tasks={tarefas} unidadeNome={nomes.get(unidadeAlvo) || 'Rede autorizada'} /></div></div>
          <Indicadores itens={tarefas.map(t => itemDeTarefa(t))} parcial={false} />
          <Tabs value={modoTarefas} onValueChange={setModoTarefas} className="min-w-0 space-y-4"><TabsList><TabsTrigger value="kanban" className="gap-1"><Kanban className="h-4 w-4" />Kanban</TabsTrigger><TabsTrigger value="lista" className="gap-1"><List className="h-4 w-4" />Lista</TabsTrigger><TabsTrigger value="calendario" className="gap-1"><Calendar className="h-4 w-4" />Calendário</TabsTrigger></TabsList>
            <TabsContent value="kanban" className="min-w-0"><TarefasKanban tasks={tarefas} onTaskClick={t => setSelecionado(itemDeTarefa(t))} onStatusChange={semGravacao} readOnly progressById={progresso} /></TabsContent>
            <TabsContent value="lista" className="min-w-0"><TarefasLista tasks={tarefas} onTaskClick={t => setSelecionado(itemDeTarefa(t))} onArchiveTask={semGravacao} onDeleteTask={semGravacao} showArchived={arquivadas} readOnly /></TabsContent>
            <TabsContent value="calendario" className="min-w-0"><TarefasCalendario tasks={tarefas} onTaskClick={t => setSelecionado(itemDeTarefa(t))} readOnly progressById={progresso} /></TabsContent>
          </Tabs>
        </>}
      </TabsContent>}
      {scope.operacional && <>
        <TabsContent value="cronograma" className="min-w-0">{operacaoFalhou || !valid ? vazioFonte : <CronogramaSemanaConsulta itens={filtrados} inicio={inicio} fim={fim} onSelect={setSelecionado} />}</TabsContent>
        <TabsContent value="rotinas" className="min-w-0 space-y-4"><h2 className="text-base font-semibold">Rotinas e checklists</h2>{fonteFalhou(['Rotinas']) ? vazioFonte : <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{data.rotinas.filter(r => r.ativo && !r.arquivada).map(r => {
          const i: ItemOperacional = consolidado.itens.find(i => i.origem === 'rotina' && i.id === r.id && i.dia === hoje) || consolidado.itens.find(i => i.origem === 'rotina' && i.id === r.id) || {
            chave: `rotina:${r.id}:modelo`, id: r.id, origem: 'rotina', unidade_id: r.unidade_id, titulo: r.nome,
            setor: r.setor, responsavel: r.responsavel_principal, colaborador_id: null, dia: null,
            horario: r.horario_esperado, status: 'fora_do_periodo', prioridade: r.prioridade, turno: null,
            programacaoVerificada: false, descricao: r.descricao,
          };
          if (!match(i)) return null;
          const checklist = data.checklist.filter(c => c.rotina_id === r.id);
          return <Button key={r.id} variant="outline" className="h-auto min-h-[150px] w-full justify-start whitespace-normal p-4 text-left" onClick={() => setSelecionado(i)}><span className="flex min-w-0 flex-1 flex-col gap-3"><span className="flex items-center justify-between gap-2"><Repeat className="h-4 w-4 text-primary" /><Eye className="h-4 w-4 text-muted-foreground" /></span><span className="break-words font-semibold">{r.nome}</span><span className="break-words text-xs text-muted-foreground">{r.responsavel_principal || 'Sem responsável'} · {r.setor || 'Sem setor'}</span><span className="text-xs text-muted-foreground">{i.dia ? formatDateOnly(i.dia) : 'Sem ocorrência no período'}</span><span className="flex flex-wrap items-center gap-2"><Badge variant="secondary">{r.frequencia}</Badge><StatusConsulta status={i.status} /><span className="text-xs text-muted-foreground">{data.errors.includes('Checklist de rotinas') ? 'Checklist indisponível' : `${checklist.length} itens`}</span></span></span></Button>;
        })}{!data.rotinas.some(r => r.ativo && !r.arquivada) && <p className="py-10 text-sm text-muted-foreground">Nenhuma rotina ativa nesta unidade.</p>}</div>}</TabsContent>
        <TabsContent value="relatorios" className="min-w-0 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-base font-semibold">Indicadores do período</h2>{scope.relatorios && <Button asChild variant="outline" size="sm"><Link to="/operacional">Formulários e indicadores originais <ArrowUpRight className="h-4 w-4" /></Link></Button>}</div>
          <Indicadores itens={relatorio} parcial={data.errors.length > 0 || !valid} />
          <p className="text-xs text-muted-foreground">Programação atual no período; ocorrências passadas sem execução registrada ficam a verificar, fora dos totais confirmados.</p>
          {!data.errors.length && valid && <><ResumoAgrupado title="Por unidade" itens={relatorio} chave={i => i.unidade_id} nome={k => nomes.get(k) || '—'} /><ResumoAgrupado title="Por setor" itens={relatorio} chave={i => i.setor || 'Sem setor'} nome={k => k} /><ResumoAgrupado title="Por colaborador vinculado" itens={relatorio.filter(i => i.colaborador_id)} chave={i => i.colaborador_id || ''} nome={k => data.funcionarios.find(f => f.id === k)?.nome || 'Vínculo cadastrado'} /><p className="text-xs text-muted-foreground">{relatorio.filter(i => !i.colaborador_id).length} registros sem identidade individual vinculada · {filtrados.filter(i => !i.dia).length} tarefas sem prazo fora dos indicadores do período.</p></>}
          {scope.relatorios && user && valid && valoresUnidadesOperacionais(data.unidadeIds).length > 0 && <section className="min-w-0 space-y-4 border-t border-border pt-5"><h3 className="text-base font-semibold">Formulários · indicadores de origem</h3><OperacionalDashboard key={`${user.id}:${data.unidadeIds.join(',')}`} escopoTeste={{ userId: user.id, unidades: valoresUnidadesOperacionais(data.unidadeIds) }} periodoTeste={{ start: inicio, end: fim }} /></section>}
        </TabsContent>
      </>}
    </Tabs>}
    <OperacionalDetalheConsulta item={selecionado} unidadeNome={selecionado ? nomes.get(selecionado.unidade_id) : undefined} onClose={() => setSelecionado(null)} subtarefas={data.subtarefas} checklist={data.checklist} rotinas={data.rotinas} execucoesRotina={data.rotinaExecucoes} />
  </main></Layout>;
}