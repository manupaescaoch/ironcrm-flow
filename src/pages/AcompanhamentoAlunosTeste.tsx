import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Database, Users, Unplug, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { FrequenciaHorario } from '@/components/acompanhamento/FrequenciaHorario';
import { useAuth } from '@/contexts/AuthContext';
import { useUnidade } from '@/contexts/UnidadeContext';
import { abasAcompanhamento } from '@/lib/acompanhamentoAlunosTeste';
import { useAcompanhamentoLeitura } from '@/hooks/useAcompanhamentoLeitura';
import type { AbaAcompanhamento } from '@/lib/acompanhamentoAlunosLeitura';
import type { FiltrosDiretos } from '@/lib/acompanhamentoAlunosDireto';
import { seletoresDiretos } from '@/lib/acompanhamentoAlunosDireto';

const abasDisponiveis = abasAcompanhamento.filter(item => seletoresDiretos.some(id => id === item.id));

function diaLocal(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function PainelLeitura({ item, nome, unidadeId, usuarioId }: { item: typeof abasAcompanhamento[number]; nome: string; unidadeId: string; usuarioId: string }) {
  const [cursores, setCursores] = useState<(string | null)[]>([null]);
  const [filtros, setFiltros] = useState<FiltrosDiretos>({});
  const alterarFiltros = (novo: FiltrosDiretos) => { setCursores([null]); setFiltros(novo); };
  const cursor = cursores[cursores.length - 1] ?? null;
  const { resultado, carregando, atualizar } = useAcompanhamentoLeitura({ usuarioId, unidadeId, aba: item.id, cursor, ...filtros });
  const pagina = resultado?.estado === 'ok' ? resultado.pagina : null;
  const mensagem = carregando ? 'Consultando dados…' : resultado?.estado === 'erro' ? 'Não foi possível consultar os dados.' : resultado?.estado === 'sem_acesso' ? 'Acesso não autorizado.' : pagina ? 'Nenhum registro nesta página.' : 'Dados ainda indisponíveis';
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant="outline">{pagina ? pagina.parcial ? 'Dados parciais' : 'Leitura disponível' : 'Leitura indisponível'}</Badge>
        <span className="text-muted-foreground">Última atualização: {pagina?.atualizadoEm ? new Date(pagina.atualizadoEm).toLocaleString('pt-BR') : 'indisponível'}</span>
      </div>
      <Button variant="outline" size="sm" disabled={carregando} onClick={() => { setCursores([null]); atualizar(); }}><RefreshCw className="h-4 w-4" aria-hidden="true" />Atualizar</Button>
    </div>
    <section aria-label={`Indicadores de ${item.titulo}`} className="grid grid-cols-2 gap-4 border-b border-border py-4 lg:grid-cols-4">
      {item.indicadores.map(indicador => {
        const valor = pagina?.indicadores[indicador];
        return <div key={indicador} className="min-w-0"><p className="text-xs text-muted-foreground">{indicador}</p><p className="mt-2 break-words text-2xl font-semibold" aria-label={valor == null ? 'Indisponível' : undefined}>{valor ?? '—'}</p>{valor == null && <p className="mt-1 text-xs text-muted-foreground">Indisponível</p>}</div>;
      })}
    </section>
    {['renovacoes', 'frequencia', 'treinos'].includes(item.id) && <div className="flex flex-wrap items-center gap-3">
      <Select value={String(filtros.dias ?? 30)} onValueChange={v => alterarFiltros({ ...filtros, dias: Number(v) })}><SelectTrigger className="w-40" aria-label="Janela em dias"><SelectValue /></SelectTrigger><SelectContent>{(item.id === 'renovacoes' ? [7, 15, 30] : item.id === 'treinos' ? [7, 14, 30] : [7, 14, 21, 30]).map(n => <SelectItem key={n} value={String(n)}>{n} dias</SelectItem>)}</SelectContent></Select>
      {item.id === 'treinos' && <Select value={filtros.grupo ?? 'vencidos'} onValueChange={v => alterarFiltros({ ...filtros, grupo: v === 'a_vencer' ? 'a_vencer' : 'vencidos' })}><SelectTrigger className="w-44" aria-label="Situação dos treinos"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="vencidos">Vencidos</SelectItem><SelectItem value="a_vencer">A vencer</SelectItem></SelectContent></Select>}
      {item.id === 'frequencia' && <Select value={filtros.grupo ?? 'ausentes'} onValueChange={v => alterarFiltros({ ...filtros, grupo: v === 'sem_checkin' ? 'sem_checkin' : undefined })}><SelectTrigger className="w-64" aria-label="Lista de frequência"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="ausentes">Ausentes</SelectItem><SelectItem value="sem_checkin">Sem check-in em 30 dias</SelectItem></SelectContent></Select>}
    </div>}
    {item.id === 'aniversariantes' && <div className="flex flex-wrap items-center gap-2" aria-label="Filtros de aniversariantes"><CalendarDays className="h-4 w-4 text-muted-foreground" aria-hidden="true" />{['Todos', 'Hoje', 'Próximos 7 dias', 'Mês atual'].map(filtro => <Button key={filtro} variant="outline" size="sm" onClick={() => {
      const hoje = new Date(), fim = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 6);
      alterarFiltros(filtro === 'Todos' ? {} : filtro === 'Mês atual' ? { inicio: diaLocal(new Date(hoje.getFullYear(), hoje.getMonth(), 1)), fim: diaLocal(new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0)) } : { inicio: diaLocal(hoje), fim: diaLocal(filtro === 'Hoje' ? hoje : fim) });
    }}>{filtro}</Button>)}{['Pendentes', 'Parabenizados'].map(filtro => <Button key={filtro} variant="outline" size="sm" disabled>{filtro}</Button>)}</div>}
    {item.id === 'operacao' && <PeriodoHorario filtros={filtros} alterar={alterarFiltros} />}
    <section className="min-w-0" aria-label={`Registros de ${item.titulo}`} aria-busy={carregando}>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={`Tabela de ${item.titulo}`}>
        <table className="w-full min-w-[520px] text-left text-sm"><caption className="sr-only">{item.titulo} · {nome}</caption><thead className="border-b border-border"><tr>{item.colunas.map(coluna => <th scope="col" key={coluna} className="px-3 py-3 text-xs font-medium text-muted-foreground">{coluna}</th>)}</tr></thead><tbody>
          {pagina?.registros.length ? pagina.registros.map(registro => <tr key={registro.id} className="border-b border-border">{registro.celulas.map((celula, index) => <td key={item.colunas[index]} className="max-w-64 break-words px-3 py-3">{celula ?? '—'}</td>)}</tr>) : <tr><td colSpan={item.colunas.length} className="px-4 py-12 text-center"><div role={resultado?.estado === 'erro' || resultado?.estado === 'sem_acesso' ? 'alert' : 'status'} className="mx-auto flex max-w-md flex-col items-center gap-3"><Unplug className="h-8 w-8 text-muted-foreground" aria-hidden="true" /><p className="font-medium text-foreground">{mensagem}</p>{!pagina && !carregando && <p className="text-sm text-muted-foreground">{item.dependencias}</p>}<Badge variant="outline">{nome}</Badge></div></td></tr>}
        </tbody></table>
      </div>
      {pagina && <nav aria-label="Paginação dos alunos" className="mt-3 flex items-center justify-end gap-3">
        <Button size="icon" variant="outline" aria-label="Página anterior" title="Página anterior" disabled={carregando || cursores.length === 1} onClick={() => setCursores(values => values.slice(0, -1))}><ChevronLeft className="h-4 w-4" /></Button>
        <span className="text-xs text-muted-foreground">Página {cursores.length}</span>
        <Button size="icon" variant="outline" aria-label="Próxima página" title="Próxima página" disabled={carregando || !pagina.proximoCursor || cursores.includes(pagina.proximoCursor)} onClick={() => { if (pagina.proximoCursor) setCursores(values => [...values, pagina.proximoCursor]); }}><ChevronRight className="h-4 w-4" /></Button>
      </nav>}
    </section>
    {pagina?.detalhes?.map(detalhe => <section key={detalhe.titulo} className="space-y-3 border-t border-border pt-4"><h3 className="text-sm font-semibold">{detalhe.titulo}</h3><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{detalhe.colunas.map(c => <th key={c} scope="col" className="px-3 py-2 text-xs text-muted-foreground">{c}</th>)}</tr></thead><tbody>{detalhe.registros.length ? detalhe.registros.map(r => <tr key={r.id} className="border-t border-border">{r.celulas.map((c, n) => <td key={n} className="px-3 py-2">{c ?? 'Indisponível'}</td>)}</tr>) : <tr><td colSpan={detalhe.colunas.length} className="px-3 py-4 text-muted-foreground">Indisponível</td></tr>}</tbody></table></div></section>)}
  </>;
}

function PeriodoHorario({ filtros, alterar }: { filtros: FiltrosDiretos; alterar: (f: FiltrosDiretos) => void }) {
  const [inicio, setInicio] = useState(filtros.inicio ?? '');
  const [fim, setFim] = useState(filtros.fim ?? '');
  const valido = inicio && fim && inicio <= fim && (Date.parse(fim) - Date.parse(inicio)) / 86400000 <= 29;
  return <div className="flex flex-wrap items-end gap-3"><label className="space-y-1 text-xs">Início<Input type="date" aria-label="Início do período" value={inicio} onChange={e => setInicio(e.target.value)} /></label><label className="space-y-1 text-xs">Fim<Input type="date" aria-label="Fim do período" value={fim} onChange={e => setFim(e.target.value)} /></label><Button variant="outline" disabled={!valido} onClick={() => alterar({ inicio, fim })}>Filtrar</Button><Button variant="ghost" onClick={() => { setInicio(''); setFim(''); alterar({}); }}>Limpar</Button></div>;
}

function ConteudoUnidade({ nome, unidadeId, usuarioId }: { nome: string; unidadeId: string; usuarioId: string }) {
  const [aba, setAba] = useState('renovacoes');
  return <main className="min-w-0 space-y-5 p-4 md:p-6" data-acompanhamento-teste>
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><Users className="h-4 w-4" aria-hidden="true" /><span>Relacionamento</span><span aria-hidden="true">/</span><span>{nome}</span></div>
        <h1 className="break-words text-2xl font-semibold text-foreground">Acompanhamento de Alunos</h1>
      </div>
      <Button asChild variant="outline" size="sm"><Link to="/crm"><ArrowLeft className="h-4 w-4" aria-hidden="true" />CRM</Link></Button>
    </header>
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-border py-3 text-xs">
      <span className="flex items-center gap-2"><Database className="h-4 w-4 text-muted-foreground" aria-hidden="true" />Fonte: EVO OS</span>
      <Badge variant="outline">Somente leitura</Badge>
    </div>
    <Tabs value={aba} onValueChange={setAba} className="min-w-0">
      <div className="overflow-x-auto pb-2">
        <TabsList aria-label="Áreas de acompanhamento" className="h-auto w-max justify-start gap-1 bg-transparent p-0">
          {abasDisponiveis.map(item => <TabsTrigger key={item.id} value={item.id} className="min-h-10 border-b-2 border-transparent px-3 data-[state=active]:border-primary data-[state=active]:text-primary">{item.titulo}</TabsTrigger>)}
        </TabsList>
      </div>
      {abasDisponiveis.map(item => <TabsContent key={item.id} value={item.id} className="space-y-5">
        <h2 className="sr-only">{item.titulo}</h2>
        {item.id === 'operacao' ? <FrequenciaHorario nome={nome} unidadeId={unidadeId} usuarioId={usuarioId} /> : <PainelLeitura key={item.id as AbaAcompanhamento} item={item} nome={nome} unidadeId={unidadeId} usuarioId={usuarioId} />}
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