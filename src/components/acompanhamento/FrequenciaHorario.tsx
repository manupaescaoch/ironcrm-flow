import { useEffect, useRef, useState } from 'react';
import { RefreshCw, Unplug } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { lerAcompanhamento, type ResultadoLeitura } from '@/lib/acompanhamentoAlunosLeitura';
import { lerPaginasHorario } from '@/lib/acompanhamentoHorarioPaginas';
import { DIAS_SEMANA, indicadoresHorario, intervaloPeriodo, mapaHorario, type PeriodoHorario } from '@/lib/frequenciaHorario';
import { cn } from '@/lib/utils';
import type { EstadoCabecalho } from './CabecalhoLeitura';
import { useEffect as useEfeito } from 'react';

const PERIODOS: { id: PeriodoHorario; rotulo: string }[] = [
  { id: 'quatro_semanas', rotulo: '4 semanas' }, { id: 'ultima_semana', rotulo: 'Última semana' }, { id: 'mes_anterior', rotulo: 'Mês anterior' },
];
const num = (v: number | null, casas = 0) => v === null ? null : v.toLocaleString('pt-BR', { maximumFractionDigits: casas, minimumFractionDigits: casas });
const br = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

type Estado = { chave: string; resultado: ResultadoLeitura; paginasFaltando: boolean };

export function FrequenciaHorario({ nome, unidadeId, usuarioId, onEstado, ativo = true }: { nome: string; unidadeId: string; usuarioId: string; onEstado?: (e: EstadoCabecalho) => void; ativo?: boolean }) {
  const [periodo, setPeriodo] = useState<PeriodoHorario>('quatro_semanas');
  const [versao, setVersao] = useState(0);
  const [estado, setEstado] = useState<Estado | null>(null);
  const [carregandoPaginas, setCarregandoPaginas] = useState(false);
  const forcar = useRef(false);
  const intervalo = intervaloPeriodo(periodo);
  const chave = JSON.stringify([usuarioId, unidadeId, intervalo.inicio, intervalo.fim, versao]);

  useEffect(() => {
    if (!ativo) return;
    const controller = new AbortController();
    const renovar = forcar.current;
    forcar.current = false;
    setEstado(null);
    setCarregandoPaginas(true);
    void lerPaginasHorario({ usuarioId, unidadeId, aba: 'operacao', cursor: null, inicio: intervalo.inicio, fim: intervalo.fim }, controller.signal,
      lerAcompanhamento, progresso => {
        if (!controller.signal.aborted) setEstado({ chave, ...progresso });
      }, renovar).catch(() => {
        if (!controller.signal.aborted) setEstado({ chave, resultado: { estado: 'erro', motivo: 'falha_leitura' }, paginasFaltando: false });
      }).finally(() => { if (!controller.signal.aborted) setCarregandoPaginas(false); });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, ativo]);

  const carregando = estado?.chave !== chave;
  const resultado = carregando ? null : estado?.resultado ?? null;
  const pagina = resultado?.estado === 'ok' ? resultado.pagina : null;
  const horario = pagina?.horario ?? null;
  const ind = horario ? indicadoresHorario(horario) : null;
  const mapa = horario ? mapaHorario(horario) : null;
  const parcial = Boolean(pagina?.parcial || estado?.paginasFaltando || intervalo.diasForaDoLimite);
  const erroPeriodo = resultado?.estado === 'erro' && resultado.motivo === 'periodo_nao_fechado';
  const mensagem = carregando ? 'Consultando dados…' : resultado?.estado === 'sem_acesso' ? 'Acesso não autorizado.' : erroPeriodo ? 'Período inválido: há dias ainda não encerrados. Selecione um intervalo até ontem.' : resultado?.estado === 'erro' ? 'Não foi possível consultar os dados.' : 'Dados ainda indisponíveis';

  useEfeito(() => { onEstado?.({ carregando, status: pagina ? parcial ? 'parcial' : 'ok' : 'indisponivel', atualizadoEm: pagina?.atualizadoEm ?? null }); }, [carregando, pagina, parcial, onEstado]);

  const cards: [string, string | null, string?][] = [
    ['Entradas válidas', num(ind?.entradas ?? null)],
    ['Média de check-ins por dia', num(ind?.mediaDia ?? null, 1)],
    ['Cobertura', ind?.cobertura == null ? null : `${num(ind.cobertura * 100)}%`, horario?.diasCobertos != null && horario.diasEsperados != null ? `${horario.diasCobertos} de ${horario.diasEsperados} dias` : undefined],
    ['Maior média por faixa', num(ind?.maior?.media ?? null, 1), ind?.maior ? `${DIAS_SEMANA[ind.maior.dia]} · ${String(ind.maior.hora).padStart(2, '0')}h` : undefined],
  ];

  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div role="group" aria-label="Período" className="flex flex-wrap border border-border">
        {PERIODOS.map(p => <Button key={p.id} size="sm" variant={p.id === periodo ? 'default' : 'ghost'} aria-pressed={p.id === periodo} className="rounded-none" onClick={() => setPeriodo(p.id)}>{p.rotulo}</Button>)}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span className="text-muted-foreground">{br(intervalo.inicio)} a {br(intervalo.fim)}</span>
        {pagina && <Badge variant={parcial ? 'secondary' : 'outline'}>{parcial ? 'Parcial' : 'Completo'}</Badge>}
        {carregandoPaginas && !carregando && <span role="status" className="text-muted-foreground">Carregando demais horários…</span>}
        <Button variant="outline" size="sm" disabled={carregando || carregandoPaginas} onClick={() => { forcar.current = true; setVersao(v => v + 1); }}><RefreshCw className="h-4 w-4" aria-hidden="true" />Atualizar</Button>
      </div>
    </div>
    {horario && <p role="status" className="text-xs text-muted-foreground">Período solicitado: {br(intervalo.inicio)} a {br(intervalo.fim)} · {horario.diasCobertos ?? 'Quantidade indisponível'} dias cobertos{horario.datasCobertas?.length ? ` · Cobertura disponível: ${br(horario.datasCobertas[0])} a ${br(horario.datasCobertas[horario.datasCobertas.length - 1])}` : ''}{intervalo.diasForaDoLimite > 0 ? ' · Mês anterior parcial: limite de 30 dias por consulta.' : ''}</p>}

    <section aria-label="Indicadores de frequência por horário" className="grid grid-cols-2 gap-4 border-b border-border pb-4 lg:grid-cols-4">
      {cards.map(([titulo, valor, extra]) => <div key={titulo} className="min-w-0">
        <p className="text-xs text-muted-foreground">{titulo}</p>
        <p className="mt-2 text-2xl font-semibold tabular-nums">{valor ?? '—'}</p>
        <p className="mt-1 text-xs text-muted-foreground">{valor === null ? 'Indisponível' : extra ?? '\u00a0'}</p>
      </div>)}
    </section>

    {mapa && mapa.horas.length ? <section aria-label={`Mapa de calor de entradas · ${nome}`} className="space-y-3">
      <div className="overflow-x-auto">
        {/* Inline widths: the global wide-table rule targets 8-column lists, not this 7-day grid. */}
        <table style={{ minWidth: 560 }} className="w-full table-fixed border-separate border-spacing-1 text-center text-xs">
          <caption className="sr-only">Média de entradas por horário e dia da semana · {nome}</caption>
          <thead><tr><th scope="col" className="w-14 text-left font-medium text-muted-foreground">Horário</th>{DIAS_SEMANA.map(d => <th key={d} scope="col" className="font-medium text-muted-foreground">{d}</th>)}</tr></thead>
          <tbody>{mapa.horas.map(hora => <tr key={hora}>
            <th scope="row" className="text-left font-medium tabular-nums text-muted-foreground">{String(hora).padStart(2, '0')}:00</th>
            {DIAS_SEMANA.map((dia, d) => {
              const c = mapa.celula(d, hora); const media = c?.media ?? null; const i = mapa.intensidade(media); const top = mapa.destaque(d, hora);
              const rotulo = `${dia} ${String(hora).padStart(2, '0')}h: ${media === null ? 'indisponível' : `média de ${num(media, 1)} entradas`}${top ? ', horário de maior movimento' : ''}`;
              return <td key={dia} title={rotulo} aria-label={rotulo}
                style={{ minWidth: 48, ...(media !== null ? { backgroundColor: `hsl(var(--primary) / ${(0.08 + i * 0.92).toFixed(2)})` } : {}) }}
                className={cn('h-9 min-w-12 tabular-nums', media === null ? 'border border-dashed border-border text-muted-foreground' : i > 0.55 ? 'text-primary-foreground' : 'text-foreground', top && 'font-semibold outline outline-2 -outline-offset-2 outline-foreground')}>
                {media === null ? '—' : num(media, 1)}
              </td>;
            })}
          </tr>)}</tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        <div className="flex items-center gap-2" aria-label="Legenda de intensidade">
          <span>Menor</span>
          <span aria-hidden="true" className="flex">{[0.08, 0.31, 0.54, 0.77, 1].map(a => <span key={a} className="inline-block h-3 w-6" style={{ backgroundColor: `hsl(var(--primary) / ${a})` }} />)}</span>
          <span>Maior ({num(mapa.max, 1)} entradas/média)</span>
          <span className="ml-3 inline-block h-3 w-3 outline outline-2 -outline-offset-2 outline-foreground" aria-hidden="true" /><span>Maior movimento</span>
        </div>
        <span>Média por ocorrência do dia/horário no período · reservas e capacidade: Indisponível</span>
      </div>
      <ul className="space-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
        <li>Cobertura: {horario?.diasCobertos != null && horario.diasEsperados != null ? `${horario.diasCobertos} de ${horario.diasEsperados} dias com registros de entrada` : 'Indisponível'}.</li>
        {intervalo.diasForaDoLimite > 0 && <li>Mês anterior consultado até o dia 30: a consulta aceita no máximo 30 dias, {intervalo.diasForaDoLimite} dia ficou de fora.</li>}
        {estado?.paginasFaltando && <li>O EVO OS tem mais horários que o limite carregado; o mapa está parcial.</li>}
        {pagina?.parcial && <li>O EVO OS marcou a leitura como parcial.</li>}
        <li>Ocupação não é calculada a partir de entradas físicas.</li>
      </ul>
    </section> : <div role={resultado?.estado === 'erro' || resultado?.estado === 'sem_acesso' ? 'alert' : 'status'} aria-busy={carregando} className="mx-auto flex max-w-md flex-col items-center gap-3 py-12 text-center">
      <Unplug className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
      <p className="font-medium text-foreground">{pagina && !carregando ? 'Nenhum horário com entradas neste período.' : mensagem}</p>
      {!pagina && !carregando && !erroPeriodo && resultado?.estado !== 'sem_acesso' && <p className="text-sm text-muted-foreground">Aguardando entradas físicas e cobertura do período no EVO OS.</p>}
      <Badge variant="outline">{nome}</Badge>
    </div>}
  </div>;
}
