// @refresh reset
// Recreate the page during preview hot updates when imported read hooks gain state.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowDown, ArrowUp, ArrowUpDown, Search, Users, Unplug, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { StatusLeitura, type EstadoCabecalho } from '@/components/acompanhamento/CabecalhoLeitura';
import { filtrarPorAluno, intervaloAniversario, ordenarRegistros, ROTULO_ANIVERSARIO, type JanelaAniversario } from '@/lib/acompanhamentoApresentacao';
import { Layout } from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { FrequenciaHorario } from '@/components/acompanhamento/FrequenciaHorario';
import { ReguaRenovacao } from '@/components/acompanhamento/ReguaRenovacao';
import { useAuth } from '@/contexts/AuthContext';
import { ConferirRotinas } from '@/components/acompanhamento/ConferirRotinas';
import { useUnidade } from '@/contexts/UnidadeContext';
import { abasAcompanhamento } from '@/lib/acompanhamentoAlunosTeste';
import { useAcompanhamentoLeitura } from '@/hooks/useAcompanhamentoLeitura';
import type { AbaAcompanhamento } from '@/lib/acompanhamentoAlunosLeitura';
import type { FiltrosDiretos } from '@/lib/acompanhamentoAlunosDireto';
import { seletoresDiretos } from '@/lib/acompanhamentoAlunosDireto';

const abasDisponiveis = abasAcompanhamento.filter(item => seletoresDiretos.some(id => id === item.id));

type Item = typeof abasAcompanhamento[number];
const ORDEM_ABAS = ['renovacoes', 'frequencia', 'treinos', 'aniversariantes', 'operacao'];
const abasOrdenadas = [...abasDisponiveis].sort((a, b) => ORDEM_ABAS.indexOf(a.id) - ORDEM_ABAS.indexOf(b.id));

/** Cards per tab; values come only from the OS payload (null = Indisponível). */
function cardsDaAba(id: string, filtros: FiltrosDiretos, janela: JanelaAniversario): { chave: string; rotulo: string; destaque?: boolean }[] {
  if (id === 'renovacoes') return [
    { chave: 'Vencem em até 7 dias', rotulo: 'Vencem em até 7 dias', destaque: true },
    { chave: 'Vencem de 8 a 15 dias', rotulo: 'Vencem de 8 a 15 dias' },
    { chave: 'Vencem de 16 a 30 dias', rotulo: 'Vencem de 16 a 30 dias' },
    { chave: 'Vencimentos próximos', rotulo: `Total na janela de ${filtros.dias ?? 7} dias` },
  ];
  if (id === 'frequencia') return [
    { chave: 'Alunos ativos', rotulo: 'Alunos ativos' },
    ...['7', '14', '21', '30'].map(d => ({ chave: `Ausentes há ${d} dias`, rotulo: `Ausentes há ${d}+ dias`, destaque: String(filtros.dias ?? 7) === d })),
  ];
  if (id === 'treinos') return [
    { chave: 'Treinos vencidos', rotulo: 'Treinos vencidos', destaque: true },
    { chave: 'Treinos a vencer', rotulo: `A vencer em ${filtros.dias ?? 7} dias` },
    { chave: 'Sem validade informada', rotulo: 'Sem validade (indisponíveis)' },
    { chave: 'Avaliações pendentes', rotulo: 'Avaliações pendentes' },
  ];
  return [{ chave: 'Aniversariantes', rotulo: ROTULO_ANIVERSARIO[janela], destaque: true }];
}

function Segmentado<T extends string>({ rotulo, valor, opcoes, alterar }: { rotulo: string; valor: T; opcoes: [T, string][]; alterar: (v: T) => void }) {
  return <div role="group" aria-label={rotulo} className="flex flex-wrap border border-border">{opcoes.map(([v, r]) => <Button key={v} size="sm" variant={v === valor ? 'default' : 'ghost'} aria-pressed={v === valor} className="h-8 rounded-none" onClick={() => alterar(v)}>{r}</Button>)}</div>;
}

function PainelLeitura({ item, nome, unidadeId, usuarioId, onEstado, ativo }: { item: Item; nome: string; unidadeId: string; usuarioId: string; onEstado: (e: EstadoCabecalho) => void; ativo: boolean }) {
  const [cursores, setCursores] = useState<(string | null)[]>([null]);
  const [janela, setJanela] = useState<JanelaAniversario>('sete_dias');
  const [filtros, setFiltros] = useState<FiltrosDiretos>(() => item.id === 'aniversariantes' ? intervaloAniversario('sete_dias') : { dias: 7 });
  const [busca, setBusca] = useState('');
  const [ordem, setOrdem] = useState<{ col: number; desc: boolean } | null>(null);
  const alterarFiltros = (novo: FiltrosDiretos) => { setCursores([null]); setFiltros(novo); };
  const cursor = cursores[cursores.length - 1] ?? null;
  const { resultado, carregando, atualizar } = useAcompanhamentoLeitura({ usuarioId, unidadeId, aba: item.id, cursor, ...filtros }, ativo);
  const pagina = resultado?.estado === 'ok' ? resultado.pagina : null;
  useEffect(() => { onEstado({ carregando, status: pagina ? pagina.parcial ? 'parcial' : 'ok' : 'indisponivel', atualizadoEm: pagina?.atualizadoEm ?? null }); }, [carregando, pagina, onEstado]);
  const linhas = useMemo(() => ordenarRegistros(filtrarPorAluno(pagina?.registros ?? [], busca), ordem?.col ?? null, ordem?.desc ?? false), [pagina, busca, ordem]);
  const mensagem = carregando ? 'Consultando dados…' : resultado?.estado === 'erro' ? 'Não foi possível consultar os dados.' : resultado?.estado === 'sem_acesso' ? 'Acesso não autorizado.' : pagina ? busca ? 'Nenhum aluno encontrado nesta página.' : 'Nenhum registro nesta página.' : 'Dados ainda indisponíveis';
  const cards = cardsDaAba(item.id, filtros, janela);
  const ordenar = (col: number) => setOrdem(o => o?.col === col ? { col, desc: !o.desc } : { col, desc: false });
  return <>
    <section aria-label={`Indicadores de ${item.titulo}`} className={cn('grid gap-2', cards.length > 4 ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5' : cards.length === 1 ? 'grid-cols-1 sm:max-w-xs' : 'grid-cols-2 lg:grid-cols-4')}>
      {cards.map(c => {
        const valor = pagina?.indicadores[c.chave] ?? null;
        return <div key={c.chave} className={cn('min-w-0 border border-border bg-card px-3 py-2.5', c.destaque && 'border-l-2 border-l-primary')}>
          <p className="truncate text-xs text-muted-foreground" title={c.rotulo}>{c.rotulo}</p>
          {valor == null ? <p className="mt-1 text-sm font-medium text-muted-foreground">Indisponível</p> : <p className="mt-0.5 text-2xl font-semibold tabular-nums text-foreground">{valor.toLocaleString('pt-BR')}</p>}
        </div>;
      })}
    </section>
    <div className="flex flex-wrap items-center gap-2 border-y border-border py-2" aria-label="Filtros">
      {item.id === 'renovacoes' && <Segmentado rotulo="Janela de vencimento" valor={String(filtros.dias ?? 7)} opcoes={[['7', '7 dias'], ['15', '15 dias'], ['30', '30 dias']]} alterar={v => alterarFiltros({ ...filtros, dias: Number(v) })} />}
      {item.id === 'frequencia' && <>
        <Segmentado rotulo="Ausentes por período" valor={String(filtros.dias ?? 7)} opcoes={[['7', '7+ dias'], ['14', '14+ dias'], ['21', '21+ dias'], ['30', '30+ dias']]} alterar={v => alterarFiltros({ ...filtros, dias: Number(v) })} />
        <Segmentado rotulo="Lista de frequência" valor={filtros.grupo === 'sem_checkin' ? 'sem_checkin' : 'ausentes'} opcoes={[['ausentes', 'Ausentes'], ['sem_checkin', 'Sem check-in em 30 dias']]} alterar={v => alterarFiltros({ ...filtros, grupo: v === 'sem_checkin' ? 'sem_checkin' : undefined })} />
      </>}
      {item.id === 'treinos' && <>
        <Segmentado rotulo="Situação dos treinos" valor={filtros.grupo === 'a_vencer' ? 'a_vencer' : 'vencidos'} opcoes={[['vencidos', 'Vencidos'], ['a_vencer', 'A vencer']]} alterar={v => alterarFiltros({ ...filtros, grupo: v === 'a_vencer' ? 'a_vencer' : 'vencidos' })} />
        {filtros.grupo === 'a_vencer' && <Segmentado rotulo="Janela" valor={String(filtros.dias ?? 7)} opcoes={[['7', '7 dias'], ['14', '14 dias'], ['30', '30 dias']]} alterar={v => alterarFiltros({ ...filtros, dias: Number(v) })} />}
      </>}
      {item.id === 'aniversariantes' && <Segmentado rotulo="Período dos aniversários" valor={janela} opcoes={[['hoje', 'Hoje'], ['sete_dias', 'Próximos 7 dias'], ['mes', 'Mês atual']]} alterar={v => { setJanela(v); alterarFiltros(intervaloAniversario(v)); }} />}
      <div className="relative ml-auto w-full sm:w-60">
        <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input type="search" value={busca} onChange={e => setBusca(e.target.value.toUpperCase())} placeholder="Buscar aluno nesta página" aria-label="Buscar aluno" className="h-8 pl-8" />
      </div>
      <Button variant="outline" size="sm" className="h-8" disabled={carregando} onClick={() => { setCursores([null]); atualizar(); }}><RefreshCw className="h-4 w-4" aria-hidden="true" />Atualizar</Button>
    </div>
    <section className="min-w-0" aria-label={`Registros de ${item.titulo}`} aria-busy={carregando}>
      <div className="overflow-x-auto border border-border" tabIndex={0} role="region" aria-label={`Tabela de ${item.titulo}`}>
        <table className="w-full min-w-[560px] text-left text-sm"><caption className="sr-only">{item.titulo} · {nome}</caption>
          <thead className="sticky top-0 bg-muted/60"><tr>{item.colunas.map((coluna, i) => <th scope="col" key={coluna} aria-sort={ordem?.col === i ? ordem.desc ? 'descending' : 'ascending' : 'none'} className="px-3 py-2 text-xs font-semibold text-muted-foreground">
            <button type="button" className="inline-flex items-center gap-1 hover:text-foreground" onClick={() => ordenar(i)}>{coluna}{ordem?.col === i ? ordem.desc ? <ArrowDown className="h-3 w-3" aria-hidden="true" /> : <ArrowUp className="h-3 w-3" aria-hidden="true" /> : <ArrowUpDown className="h-3 w-3 opacity-40" aria-hidden="true" />}</button>
          </th>)}</tr></thead>
          <tbody>
            {linhas.length ? linhas.map(registro => <tr key={registro.id} className="border-t border-border odd:bg-background even:bg-muted/20 hover:bg-accent/40">{registro.celulas.map((celula, index) => <td key={item.colunas[index]} className={cn('max-w-64 break-words px-3 py-2', index === 0 && 'font-medium text-foreground', celula == null && 'text-muted-foreground')}>{celula ?? '—'}</td>)}</tr>)
              : <tr><td colSpan={item.colunas.length} className="px-4 py-8 text-center"><div role={resultado?.estado === 'erro' || resultado?.estado === 'sem_acesso' ? 'alert' : 'status'} className="mx-auto flex max-w-md flex-col items-center gap-2"><Unplug className="h-6 w-6 text-muted-foreground" aria-hidden="true" /><p className="text-sm font-medium text-foreground">{mensagem}</p>{!pagina && !carregando && <p className="text-xs text-muted-foreground">{item.dependencias}</p>}</div></td></tr>}
          </tbody></table>
      </div>
      {pagina && <nav aria-label="Paginação dos alunos" className="mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>{ordem ? 'Ordenação aplicada à página atual' : 'Ordem original'}</span>
        <span className="flex items-center gap-2">
          <Button size="icon" variant="outline" className="h-8 w-8" aria-label="Página anterior" title="Página anterior" disabled={carregando || cursores.length === 1} onClick={() => setCursores(values => values.slice(0, -1))}><ChevronLeft className="h-4 w-4" /></Button>
          <span>Página {cursores.length}</span>
          <Button size="icon" variant="outline" className="h-8 w-8" aria-label="Próxima página" title="Próxima página" disabled={carregando || !pagina.proximoCursor || cursores.includes(pagina.proximoCursor)} onClick={() => { if (pagina.proximoCursor) setCursores(values => [...values, pagina.proximoCursor]); }}><ChevronRight className="h-4 w-4" /></Button>
        </span>
      </nav>}
    </section>
    {pagina?.detalhes?.filter(d => d.titulo !== 'Faixas de vencimento').map(detalhe => <details key={detalhe.titulo} className="border border-border"><summary className="cursor-pointer px-3 py-2 text-sm font-semibold">{detalhe.titulo}</summary><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{detalhe.colunas.map(c => <th key={c} scope="col" className="px-3 py-2 text-xs text-muted-foreground">{c}</th>)}</tr></thead><tbody>{detalhe.registros.length ? detalhe.registros.map(r => <tr key={r.id} className="border-t border-border">{r.celulas.map((c, n) => <td key={n} className="px-3 py-1.5">{c ?? 'Indisponível'}</td>)}</tr>) : <tr><td colSpan={detalhe.colunas.length} className="px-3 py-3 text-muted-foreground">Indisponível</td></tr>}</tbody></table></div></details>)}
    {item.id === 'renovacoes' && <ReguaRenovacao unidadeId={unidadeId} />}
  </>;
}

function ConteudoUnidade({ nome, unidadeId, usuarioId }: { nome: string; unidadeId: string; usuarioId: string }) {
  const { isAdmin } = useAuth();
  // ?aba= lets other screens open a specific tab; unknown values fall back to Renovações.
  const abaInicial = (() => { const a = new URLSearchParams(window.location.search).get('aba'); return a && abasOrdenadas.some(i => i.id === a) ? a : 'renovacoes'; })();
  const [aba, setAbaAtual] = useState(abaInicial);
  // Tabs load on first visit and stay mounted: no parallel burst to EVO OS (it answered 503 to simultaneous reads) and no refetch when returning.
  const [visitadas, setVisitadas] = useState<string[]>([abaInicial]);
  const setAba = (v: string) => { setAbaAtual(v); setVisitadas(l => l.includes(v) ? l : [...l, v]); };
  const [estados, setEstados] = useState<Record<string, EstadoCabecalho>>({});
  const reportar = useCallback((id: string) => (e: EstadoCabecalho) => setEstados(v => v[id]?.carregando === e.carregando && v[id]?.status === e.status && v[id]?.atualizadoEm === e.atualizadoEm ? v : { ...v, [id]: e }), []);
  const reporters = useMemo(() => Object.fromEntries(abasOrdenadas.map(i => [i.id, reportar(i.id)])), [reportar]);
  return <main className="min-w-0 space-y-4 p-4 md:p-6" data-acompanhamento-teste>
    <header className="space-y-2 border-b border-border pb-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><Users className="h-3.5 w-3.5" aria-hidden="true" /><span>Relacionamento</span></div>
          <h1 className="flex flex-wrap items-center gap-2 break-words text-2xl font-semibold text-foreground">Gestão de Alunos <Badge className="text-xs">{nome}</Badge></h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">{isAdmin && <ConferirRotinas />}<Button asChild variant="outline" size="sm"><Link to="/crm"><ArrowLeft className="h-4 w-4" aria-hidden="true" />CRM</Link></Button></div>
      </div>
      <StatusLeitura estado={estados[aba] ?? null} />
    </header>
    <Tabs value={aba} onValueChange={setAba} className="min-w-0">
      <div className="overflow-x-auto border-b border-border">
        <TabsList aria-label="Áreas de acompanhamento" className="h-auto w-max justify-start gap-0 rounded-none bg-transparent p-0">
          {abasOrdenadas.map(item => <TabsTrigger key={item.id} value={item.id} className="-mb-px min-h-10 rounded-none border-b-2 border-transparent px-4 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none">{item.titulo}</TabsTrigger>)}
        </TabsList>
      </div>
      {abasOrdenadas.filter(item => visitadas.includes(item.id)).map(item => <TabsContent key={item.id} value={item.id} forceMount className="mt-4 space-y-3 data-[state=inactive]:hidden">
        <h2 className="sr-only">{item.titulo}</h2>
        {item.id === 'operacao' ? <FrequenciaHorario nome={nome} unidadeId={unidadeId} usuarioId={usuarioId} onEstado={reporters[item.id]} ativo={aba === item.id} /> : <PainelLeitura key={item.id as AbaAcompanhamento} item={item} nome={nome} unidadeId={unidadeId} usuarioId={usuarioId} onEstado={reporters[item.id]} ativo={aba === item.id} />}
      </TabsContent>)}
    </Tabs>
  </main>;
}

export default function AcompanhamentoAlunosTeste() {
  const { user } = useAuth();
  const { unidadeAtual, unidadesPermitidas, loading, erro } = useUnidade();
  // Remount on user/unit change: no filters, selections or future rows can cross scopes.
  const autorizada = unidadesPermitidas.some(unidade => unidade.id === unidadeAtual?.id);
  return <Layout>{loading ? <p role="status" className="p-6 text-sm text-muted-foreground">Validando unidade…</p> : erro || !user || !unidadeAtual || !autorizada ? <p role="alert" className="p-6 text-sm text-destructive">Não foi possível confirmar a unidade selecionada.</p> : <ConteudoUnidade key={`${user.id}:${unidadeAtual.id}`} nome={unidadeAtual.nome} unidadeId={unidadeAtual.id} usuarioId={user.id} />}</Layout>;
}