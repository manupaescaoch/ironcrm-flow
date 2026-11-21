import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, ArrowLeft, Check, FlaskConical, Pencil, Plus, Repeat, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { UNIDADES_LAB, type EventoLab, type ItemLab, type LaboratorioOperacional, type OrigemLab } from '@/lib/gestaoOperacionalLaboratorio';
import { abrirLaboratorioBrowser } from '@/lib/gestaoOperacionalLaboratorioBrowser';
import { getTodayInBrasilia } from '@/lib/brasilia';
import { OperacionalKanbanLaboratorio } from '@/components/operacional/OperacionalKanbanLaboratorio';
import { ArquivosOcorrenciaLab, FormularioEspecificoLab, LoteOperacionalLab } from '@/components/operacional/OperacionalLabComplementos';

function Escolha({ nome, valor, mudar, opcoes }: { nome: string; valor: string; mudar: (v: string) => void; opcoes: { id: string; nome: string }[] }) {
  return <Select value={valor} onValueChange={mudar}><SelectTrigger aria-label={nome}><SelectValue /></SelectTrigger><SelectContent>{opcoes.map(o => <SelectItem key={o.id} value={o.id}>{o.nome}</SelectItem>)}</SelectContent></Select>;
}
const pessoas = [{ id: 'PESSOA FICTÍCIA A', nome: 'PESSOA FICTÍCIA A' }, { id: 'PESSOA FICTÍCIA B', nome: 'PESSOA FICTÍCIA B' }];
const frequencias = [{ id: 'nenhuma', nome: 'Nenhuma' }, { id: 'diaria', nome: 'Diária' }, { id: 'semanal:seg,sex', nome: 'Semanal · segunda e sexta' }, { id: 'quinzenal', nome: 'Quinzenal' }, { id: 'mensal', nome: 'Mensal' }];
const statuses = [{ id: 'a_fazer', nome: 'A fazer' }, { id: 'em_andamento', nome: 'Em andamento' }, { id: 'aguardando', nome: 'Aguardando' }, { id: 'concluida', nome: 'Concluída' }];

export default function GestaoOperacionalLaboratorio() {
  const db = useRef<LaboratorioOperacional | null>(null);
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [unidade, setUnidade] = useState<string>(UNIDADES_LAB[1].id);
  const unidadeRef = useRef(unidade);
  unidadeRef.current = unidade;
  const [origem, setOrigem] = useState<OrigemLab>('tarefa');
  const [itens, setItens] = useState<ItemLab[]>([]);
  const [selecionado, setSelecionado] = useState<ItemLab | null>(null);
  const [historico, setHistorico] = useState<EventoLab[]>([]);
  const [criarAberto, setCriarAberto] = useState(false);
  const [editarAberto, setEditarAberto] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [prazo, setPrazo] = useState(getTodayInBrasilia());
  const [responsavel, setResponsavel] = useState(pessoas[0].id);
  const [frequencia, setFrequencia] = useState('nenhuma');
  const [fim, setFim] = useState('');
  const [check, setCheck] = useState('');
  const [evidencia, setEvidencia] = useState('');
  const [arquivadas, setArquivadas] = useState(false);
  const [busca, setBusca] = useState('');
  const [modo, setModo] = useState('lista');
  const [statusEdicao, setStatusEdicao] = useState('a_fazer');
  const [salvarConclusao, setSalvarConclusao] = useState(false);
  const alvoConfirmacao = useRef<ItemLab | null>(null);
  function confirmarItem(item: ItemLab, acao: 'concluir' | 'arquivar') { alvoConfirmacao.current = item; setSelecionado(item); setConfirmar(acao); }
  const aberturaRef = useRef(0);
  const [confirmar, setConfirmar] = useState<'concluir' | 'arquivar' | null>(null);
  useEffect(() => {
    let cancelado = false;
    let instancia: LaboratorioOperacional | null = null;
    abrirLaboratorioBrowser().then(async local => {
      instancia = local;
      if (cancelado) { await local.encerrar(); return; }
      db.current = local;
      setPronto(true);
    }).catch(() => { if (!cancelado) setErro('Não foi possível abrir o laboratório local. Recarregue para tentar novamente.'); });
    return () => { cancelado = true; db.current = null; if (instancia) void instancia.encerrar(); };
  }, []);
  useEffect(() => {
    let cancelado = false;
    aberturaRef.current += 1;
    setItens([]); setSelecionado(null); setHistorico([]); setErro(''); setConfirmar(null); setCriarAberto(false); setEditarAberto(false); setSalvarConclusao(false);
    if (pronto && db.current) db.current.listar(unidade).then(rows => { if (!cancelado) setItens(rows); }).catch(() => { if (!cancelado) setErro('Leitura local indisponível.'); });
    return () => { cancelado = true; };
  }, [unidade, pronto]);
  async function executar(action: (local: LaboratorioOperacional) => Promise<ItemLab>) {
    const local = db.current;
    if (!local || ocupado) return;
    const escopo = unidade;
    setOcupado(true); setErro('');
    try {
      const item = await action(local);
      const rows = await local.listar(escopo);
      const eventos = await local.historico(item.id, escopo);
      if (unidadeRef.current !== escopo) return;
      setItens(rows); setSelecionado(item); setHistorico(eventos);
      setCriarAberto(false); setEditarAberto(false); setConfirmar(null);
    } catch (e) { if (unidadeRef.current === escopo) setErro(e instanceof Error ? e.message : 'Operação local não concluída.'); }
    finally { setOcupado(false); }
  }
  async function abrir(item: ItemLab) {
    const local = db.current; if (!local || confirmar) return;
    const sequencia = ++aberturaRef.current;
    setSelecionado(item); setHistorico([]); setConfirmar(null); setCheck(''); setEvidencia('');
    const eventos = await local.historico(item.id, item.unidade);
    if (unidadeRef.current === item.unidade && sequencia === aberturaRef.current) setHistorico(eventos);
  }
  const visiveis = itens.filter(i => i.origem === origem && (arquivadas || !i.arquivada) && i.titulo.includes(busca));
  return <main className="mx-auto min-h-screen w-full max-w-6xl space-y-5 px-4 pb-4 pt-20 md:px-6 md:pb-6" data-operacional-laboratorio>
    <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
      <div className="space-y-2"><Badge variant="outline" className="gap-2"><FlaskConical className="h-4 w-4" />Fase 3 · Laboratório local</Badge><h1 className="text-2xl font-semibold">Gestão Operacional</h1></div>
      <Button asChild variant="outline"><Link to="/design-system-teste/gestao-operacional?visual=crm2"><ArrowLeft className="mr-2 h-4 w-4" />Voltar à consulta</Link></Button>
    </header>
    <div role="note" className="border-l-2 border-primary bg-muted p-3 text-sm">Dados fictícios · Banco local descartável · Sem envios · Não homologa permissões reais</div>
    {erro && <p role="alert" className="break-words border border-destructive p-3 text-sm text-destructive">{erro}</p>}
    {!pronto ? <p role="status">Preparando dados locais…</p> : <>
      <div className="grid gap-3 sm:grid-cols-3"><Escolha nome="Unidade fictícia" valor={unidade} mudar={setUnidade} opcoes={[...UNIDADES_LAB]} /><Input aria-label="Buscar item local" placeholder="BUSCAR ITEM LOCAL" value={busca} onChange={e => setBusca(e.target.value.toUpperCase())} /><Button disabled={ocupado} onClick={() => { setTitulo(''); setPrazo(getTodayInBrasilia()); setResponsavel(pessoas[0].id); setFrequencia('nenhuma'); setFim(''); setCriarAberto(true); }}><Plus className="mr-2 h-4 w-4" />Criar item fictício</Button></div>
      <div className="flex items-center gap-2"><Checkbox id="lab-arquivadas" checked={arquivadas} onCheckedChange={v => setArquivadas(v === true)} /><Label htmlFor="lab-arquivadas">Incluir arquivadas</Label><span className="ml-auto text-xs text-muted-foreground">{itens.length} registros locais</span></div>
      <div className="max-w-xs"><Escolha nome="Visualização local" valor={modo} mudar={setModo} opcoes={[{ id: 'lista', nome: 'Lista' }, { id: 'kanban', nome: 'Kanban' }]} /></div>
      <Tabs value={origem} onValueChange={v => { setOrigem(v as OrigemLab); setSelecionado(null); setHistorico([]); setConfirmar(null); }}>
        <TabsList className="flex h-auto flex-wrap justify-start"><TabsTrigger value="tarefa">Tarefas</TabsTrigger><TabsTrigger value="atividade">Cronograma</TabsTrigger><TabsTrigger value="rotina">Rotinas</TabsTrigger></TabsList>
        {(['tarefa', 'atividade', 'rotina'] as const).map(o => <TabsContent key={o} value={o}>{modo === 'kanban' ? <OperacionalKanbanLaboratorio itens={visiveis} abrir={i => void abrir(i)} mudar={async (i, status) => {
          if (ocupado) return;
          if (status === 'concluida') { await abrir(i); setSalvarConclusao(false); confirmarItem(i, 'concluir'); }
          else await executar(local => local.mudarStatus(i.id, unidade, status));
        }} /> : <div className="divide-y divide-border border-y border-border">{visiveis.length ? visiveis.map(i => <Button key={i.id} variant="ghost" className="flex h-auto w-full flex-wrap justify-between gap-2 whitespace-normal py-4 text-left" onClick={() => void abrir(i)}><span className="min-w-0 break-words font-semibold">{i.titulo}</span><span className="text-xs text-muted-foreground">{i.responsavel} · {i.prazo} · {i.arquivada ? 'Arquivada' : statuses.find(s => s.id === i.status)?.nome}</span></Button>) : <p className="py-10 text-center text-sm text-muted-foreground">Nenhum item local neste recorte.</p>}</div>}</TabsContent>)}
      </Tabs>
      <LoteOperacionalLab key={`${unidade}:${origem}:${busca}:${arquivadas}`} itens={visiveis} ocupado={ocupado} executar={async (ids, op) => { await executar(async local => { const rows = await local.lote(ids, unidade, op); const primeiro = rows[0]; if (!primeiro) throw new Error('Lote vazio.'); return primeiro; }); }} />
      {selecionado && <section className="min-w-0 space-y-4 border-t border-border pt-4" aria-label="Detalhes do item local">
        <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h2 className="break-words text-lg font-semibold">{selecionado.titulo}</h2><p className="text-sm text-muted-foreground">{selecionado.responsavel} · {selecionado.prazo} · {selecionado.status === 'concluida' ? 'Concluída' : 'A fazer'}</p></div><div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" disabled={ocupado} onClick={() => { setTitulo(selecionado.titulo); setPrazo(selecionado.prazo); setStatusEdicao(selecionado.status); setEditarAberto(true); }}><Pencil className="mr-2 h-4 w-4" />Editar</Button>
          <Button variant="outline" size="sm" disabled={ocupado || selecionado.status === 'concluida' || selecionado.arquivada} onClick={() => { setSalvarConclusao(false); confirmarItem(selecionado, 'concluir'); }}><Check className="mr-2 h-4 w-4" />Concluir</Button>
          <Button variant="outline" size="sm" disabled={ocupado} onClick={() => confirmarItem(selecionado, 'arquivar')}><Archive className="mr-2 h-4 w-4" />{selecionado.arquivada ? 'Restaurar' : 'Arquivar'}</Button>
          {selecionado.origem === 'tarefa' && selecionado.frequencia && <Button variant="outline" size="sm" disabled={ocupado || selecionado.status !== 'concluida' || selecionado.arquivada} onClick={() => void executar(local => local.gerarProxima(selecionado.id, unidade))}><Repeat className="mr-2 h-4 w-4" />Testar próxima ocorrência</Button>}
        </div></div>
        <p className="text-xs text-muted-foreground">Ocorrência: {selecionado.prazo}{selecionado.anterior ? ' · Recorrente' : ' · Inicial'}</p>
        <div className="max-w-xs"><Escolha nome="Status da ocorrência local" valor={selecionado.status} opcoes={statuses} mudar={v => {
          if (v === 'concluida') { setSalvarConclusao(false); confirmarItem(selecionado, 'concluir'); }
          else void executar(local => local.mudarStatus(selecionado.id, unidade, v));
        }} /></div>
        <div className="grid items-end gap-2 sm:max-w-md sm:grid-cols-[1fr_auto]"><div className="space-y-1"><Label>Responsável fictício</Label><Escolha nome="Reatribuir responsável fictício" valor={selecionado.responsavel} mudar={v => void executar(local => local.reatribuir(selecionado.id, unidade, v))} opcoes={pessoas} /></div><UserRound className="mb-3 hidden h-4 w-4 text-muted-foreground sm:block" /></div>
        <div className="grid gap-5 md:grid-cols-2"><section className="space-y-3"><h3 className="text-sm font-semibold">Checklist local</h3>{selecionado.checklist.map((c, index) => <div key={index} className="flex items-start gap-2"><Checkbox id={`lab-check-${index}`} checked={c.concluido} disabled={ocupado} onCheckedChange={v => void executar(local => local.checklist(selecionado.id, unidade, selecionado.checklist.map((row, n) => n === index ? { ...row, concluido: v === true } : row)))} /><Label className="break-words" htmlFor={`lab-check-${index}`}>{c.titulo}</Label></div>)}<div className="flex gap-2"><Input aria-label="Novo item de checklist fictício" value={check} onChange={e => setCheck(e.target.value.toUpperCase())} /><Button variant="outline" size="icon" aria-label="Adicionar checklist local" disabled={ocupado || !check.trim()} onClick={() => { void executar(local => local.checklist(selecionado.id, unidade, [...selecionado.checklist, { titulo: check, concluido: false }])); setCheck(''); }}><Plus className="h-4 w-4" /></Button></div></section>
          <section className="space-y-3"><h3 className="text-sm font-semibold">Evidências fictícias · texto</h3>{selecionado.evidencias.map((e, index) => <p key={index} className="break-words border-l border-border pl-3 text-sm">{e}</p>)}<div className="flex gap-2"><Input aria-label="Evidência textual fictícia" value={evidencia} onChange={e => setEvidencia(e.target.value.toUpperCase())} /><Button variant="outline" size="icon" aria-label="Adicionar evidência local" disabled={ocupado || !evidencia.trim()} onClick={() => { void executar(local => local.evidencia(selecionado.id, unidade, evidencia)); setEvidencia(''); }}><Plus className="h-4 w-4" /></Button></div></section></div>
        <ArquivosOcorrenciaLab key={`arquivos:${selecionado.id}`} item={selecionado} ocupado={ocupado} local={db.current} anexar={file => { const alvo = selecionado; void executar(async local => local.anexar(alvo.id, alvo.unidade, file.name, file.type, new Uint8Array(await file.arrayBuffer()))); }} />
        {selecionado.origem === 'tarefa' && <FormularioEspecificoLab key={`form:${selecionado.id}`} item={selecionado} ocupado={ocupado} salvar={f => void executar(local => local.formulario(selecionado.id, unidade, f))} />}
        <section className="space-y-3 border-t border-border pt-4"><h3 className="text-sm font-semibold">Histórico local · {historico.length} eventos</h3><ol className="divide-y divide-border">{historico.map((h, index) => <li key={index} className="min-w-0 space-y-1 py-3 text-sm"><p className="font-medium">{h.acao} · {h.operador}</p><p className="text-xs text-muted-foreground">{new Date(h.instante).toLocaleString('pt-BR', { timeZone: 'America/Recife' })} · Recife</p><p className="break-words text-xs">{h.antes ? `${h.antes.titulo} · ${h.antes.responsavel} · ${h.antes.status} → ` : ''}{h.depois.titulo} · {h.depois.responsavel} · {h.depois.status}</p></li>)}</ol></section>
      </section>}
    </>}
    <Dialog open={criarAberto || editarAberto} onOpenChange={v => { if (!v) { setCriarAberto(false); setEditarAberto(false); } }}><DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto"><DialogHeader><DialogTitle>{editarAberto ? 'Editar item fictício' : 'Criar item fictício'}</DialogTitle><DialogDescription>Somente dados locais, descartados ao sair ou recarregar.</DialogDescription></DialogHeader><form className="space-y-3" onSubmit={e => {
      e.preventDefault();
      if (editarAberto && selecionado) {
        if (statusEdicao === 'concluida' && selecionado.status !== 'concluida') { setSalvarConclusao(true); setEditarAberto(false); confirmarItem(selecionado, 'concluir'); }
        else void executar(local => local.salvarModal(selecionado.id, unidade, titulo, prazo, statusEdicao));
      } else void executar(local => local.criar({ unidade, origem, titulo, responsavel, prazo, frequencia: frequencia === 'nenhuma' ? '' : frequencia, fim: fim || null }));
    }}>
      <div className="space-y-1"><Label htmlFor="lab-titulo">Título fictício</Label><Input id="lab-titulo" required value={titulo} onChange={e => setTitulo(e.target.value.toUpperCase())} /></div>
      <div className="space-y-1"><Label htmlFor="lab-prazo">Prazo</Label><Input id="lab-prazo" type="date" required value={prazo} onChange={e => setPrazo(e.target.value)} /></div>
      {editarAberto && <Escolha nome="Status no modal local" valor={statusEdicao} mudar={setStatusEdicao} opcoes={statuses} />}
      {!editarAberto && <><div className="space-y-1"><Label>Responsável fictício</Label><Escolha nome="Responsável da criação" valor={responsavel} mudar={setResponsavel} opcoes={pessoas} /></div><div className="space-y-1"><Label>Recorrência candidata</Label><Escolha nome="Recorrência candidata" valor={frequencia} mudar={setFrequencia} opcoes={frequencias} /></div>{frequencia !== 'nenhuma' && <div className="space-y-1"><Label htmlFor="lab-fim">Fim da recorrência</Label><Input id="lab-fim" type="date" value={fim} onChange={e => setFim(e.target.value)} /></div>}</>}
      {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}<Button type="submit" className="w-full" disabled={ocupado}>{ocupado ? 'Gravando localmente…' : 'Salvar no laboratório'}</Button>
    </form></DialogContent></Dialog>
    <Dialog open={!!confirmar} onOpenChange={v => { if (!v) setConfirmar(null); }}><DialogContent className="w-[calc(100%-2rem)]"><DialogHeader><DialogTitle>Confirmar alteração local</DialogTitle><DialogDescription>{alvoConfirmacao.current?.titulo} · {alvoConfirmacao.current?.prazo} · {confirmar === 'concluir' ? 'Concluir esta ocorrência? A próxima tarefa recorrente será criada no banco local quando houver prazo válido.' : selecionado?.arquivada ? 'Restaurar este item fictício?' : 'Arquivar este item fictício, preservando seu histórico?'}</DialogDescription></DialogHeader><div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setConfirmar(null)}>Cancelar</Button><Button disabled={ocupado} onClick={() => { const alvo = alvoConfirmacao.current; if (alvo && alvo.unidade === unidade) void executar(local => confirmar === 'concluir' ? salvarConclusao ? local.salvarModal(alvo.id, unidade, titulo, prazo, 'concluida') : local.concluir(alvo.id, unidade) : local.arquivar(alvo.id, unidade, !alvo.arquivada)); }}>Confirmar no laboratório</Button></div></DialogContent></Dialog>
  </main>;
}