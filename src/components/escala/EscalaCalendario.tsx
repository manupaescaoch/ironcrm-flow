import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChevronLeft, ChevronRight, Plus, X, Repeat, Copy, Wand2, AlertTriangle, Clock, FileDown, CalendarDays } from 'lucide-react';
import { toast } from 'sonner';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { cn } from '@/lib/utils';
import {
  FUNCOES, FUNCAO_LABEL, HORARIOS_PADRAO_ATUAIS, Funcao, Horarios, Equipe, RegistroEscala,
  equipeVazia, equipeDoRegistro, mapaDoMes, diasDaSemana, isoData, partesIso, horariosDoRegistro,
  planejarLote, AlvoLote, temEquipe, contagemPlantoes, sugerirRodizio, substituirNome, funcaoDoCadastro,
  indicadoresDoMes, normalizarNome, juntarNomes, horarioValido,
} from '@/lib/escalaCalendario';

const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const SEMANA = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const fmtData = (iso: string) => { const p = partesIso(iso); return `${String(p.dia).padStart(2,'0')}/${String(p.mes).padStart(2,'0')} (${SEMANA[new Date(p.ano, p.mes-1, p.dia).getDay()]})`; };

interface Controle { ativo: () => boolean }

export function useHorariosPadrao(unidadeId: string | null) {
  return useQuery({
    queryKey: ['escala-horarios-padrao', unidadeId],
    enabled: !!unidadeId,
    queryFn: async (): Promise<Horarios> => {
      const { data, error } = await supabase.from('escala_horarios_padrao').select('funcao,inicio,fim').eq('unidade_id', unidadeId!);
      if (error) throw error;
      const out = { ...HORARIOS_PADRAO_ATUAIS };
      for (const r of data || []) if ((FUNCOES as string[]).includes(r.funcao)) out[r.funcao as Funcao] = { inicio: String(r.inicio).slice(0,5), fim: String(r.fim).slice(0,5) };
      return out;
    },
  });
}

interface Props { unidadeId: string; unidadeNome: string; canEdit: boolean; controle: Controle; onChanged: () => void }

export function EscalaCalendario({ unidadeId, unidadeNome, canEdit, controle, onChanged }: Props) {
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const hoje = new Date();
  const cal = params.get('mes') || `${hoje.getFullYear()}-${String(hoje.getMonth()+1).padStart(2,'0')}`;
  const [ano, mes] = cal.split('-').map(Number);
  const irPara = (a: number, m: number) => {
    const d = new Date(a, m - 1, 1);
    setSelecao([]); setPainel(false);
    setParams(p => { const n = new URLSearchParams(p); n.set('mes', `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`); return n; });
  };

  const registrosQ = useQuery({
    queryKey: ['escala-calendario', unidadeId, ano],
    queryFn: async () => {
      const { data, error } = await supabase.from('escala').select('*').eq('unidade_id', unidadeId).gte('ano', ano - 1).lte('ano', ano);
      if (error) throw error;
      return ((data || []) as RegistroEscala[]).filter(r => r.unidade_id === unidadeId);
    },
  });
  const feriadosQ = useQuery({
    queryKey: ['escala-feriados', unidadeId, ano],
    queryFn: async () => {
      const { data, error } = await supabase.from('escala_feriados').select('id,data,nome,unidade_id').eq('unidade_id', unidadeId).gte('data', `${ano-1}-01-01`).lte('data', `${ano}-12-31`);
      if (error) throw error;
      return (data || []).filter(f => f.unidade_id === unidadeId);
    },
  });
  const funcionariosQ = useQuery({
    queryKey: ['escala-funcionarios', unidadeId],
    queryFn: async () => {
      const { data, error } = await supabase.from('cronograma_funcionarios').select('id,nome,setor,cargo,unidade_id').eq('unidade_id', unidadeId).eq('ativo', true).order('nome');
      if (error) throw error;
      return (data || []).filter(f => f.unidade_id === unidadeId);
    },
  });
  const horariosQ = useHorariosPadrao(unidadeId);
  const padrao = horariosQ.data || HORARIOS_PADRAO_ATUAIS;

  const registros = registrosQ.data || [];
  const mapa = useMemo(() => mapaDoMes(registros, ano, mes), [registros, ano, mes]);
  const feriadosMap = useMemo(() => {
    const m = new Map<string, { id?: string; nome: string }>();
    for (const r of registros) if (r.feriado && r.ano === ano && r.mes === mes) {
      for (const [k, oc] of mapa) if (oc.some(o => o.registro.id === r.id)) m.set(k, { nome: r.observacoes || 'FERIADO' });
    }
    for (const f of feriadosQ.data || []) m.set(f.data, { id: f.id, nome: f.nome });
    return m;
  }, [registros, feriadosQ.data, mapa, ano, mes]);
  const indicadores = useMemo(() => indicadoresDoMes(registros, ano, mes, [...feriadosMap.keys()], padrao), [registros, ano, mes, feriadosMap, padrao]);
  const contagem = useMemo(() => contagemPlantoes(registros), [registros]);
  const elegiveis = useMemo(() => {
    const e: Record<Funcao, string[]> = { treinador: [], recepcao: [], servicos_gerais: [], seguranca: [] };
    for (const f of funcionariosQ.data || []) { const fn = funcaoDoCadastro(f.setor, f.cargo); if (fn) e[fn].push(f.nome); }
    return e;
  }, [funcionariosQ.data]);

  // Selection & form
  const [multi, setMulti] = useState(false);
  const [selecao, setSelecao] = useState<string[]>([]);
  const [painel, setPainel] = useState(false);
  const [equipe, setEquipe] = useState<Equipe>(equipeVazia());
  const [horarios, setHorarios] = useState<Horarios>(padrao);
  const [revisao, setRevisao] = useState<AlvoLote[] | null>(null);
  const [confirmaSobrescrever, setConfirmaSobrescrever] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [horariosOpen, setHorariosOpen] = useState(false);

  const abrirPainel = (datas: string[]) => {
    const unica = datas.length === 1 ? mapa.get(datas[0]) : undefined;
    const existente = unica?.length === 1 ? unica[0].registro : null;
    setEquipe(existente ? equipeDoRegistro(existente) : equipeVazia());
    setHorarios(horariosDoRegistro(existente, padrao));
    setSelecao(datas); setPainel(true);
  };
  const clicarData = (iso: string) => {
    if (multi) setSelecao(s => (s.includes(iso) ? s.filter(x => x !== iso) : [...s, iso]));
    else abrirPainel([iso]);
  };
  const selecionarDia = (dia: number) => setSelecao(s => Array.from(new Set([...s, ...diasDaSemana(ano, mes, dia)])));

  const datasComEquipe = useMemo(() => {
    const out: { iso: string; registro: RegistroEscala }[] = [];
    for (const m of [mes, mes - 1]) {
      const a = m < 1 ? ano - 1 : ano; const mm = m < 1 ? 12 : m;
      for (const [iso, oc] of mapaDoMes(registros, a, mm)) if (oc.length && temEquipe(equipeDoRegistro(oc[0].registro))) out.push({ iso, registro: oc[0].registro });
    }
    return out.sort((x, y) => y.iso.localeCompare(x.iso));
  }, [registros, ano, mes]);

  const iniciarRevisao = () => {
    if (!temEquipe(equipe)) { toast.error('Escolha ao menos um colaborador'); return; }
    if (!FUNCOES.every(f => horarioValido(horarios[f]))) { toast.error('Horário inválido: o fim deve ser depois do início'); return; }
    setConfirmaSobrescrever(false);
    setRevisao(planejarLote(selecao, equipe, horarios, mapa));
  };

  const salvar = async () => {
    if (!revisao || !canEdit || !controle.ativo()) return;
    const validos = revisao.filter(a => a.status !== 'bloqueado');
    if (revisao.some(a => a.conflitos.length)) { toast.error('Resolva os conflitos antes de salvar'); return; }
    if (validos.some(a => a.status === 'sobrescrever') && !confirmaSobrescrever) { toast.error('Confirme a substituição das escalas existentes'); return; }
    const overrides: Record<string, unknown> = {};
    for (const f of FUNCOES) if (horarios[f].inicio !== padrao[f].inicio || horarios[f].fim !== padrao[f].fim) overrides[f] = horarios[f];
    setSalvando(true);
    let ok = 0, falhas = 0;
    for (const alvo of validos) {
      if (!controle.ativo()) return;
      const p = partesIso(alvo.data);
      const existente = alvo.registroId ? registros.find(r => r.id === alvo.registroId) : null;
      const fer = feriadosMap.get(alvo.data);
      const payload = {
        unidade_id: unidadeId, mes: p.mes, ano: p.ano,
        final_de_semana: existente?.final_de_semana ?? String(p.dia).padStart(2, '0'),
        treinador: juntarNomes(equipe.treinador), recepcao: juntarNomes(equipe.recepcao),
        servicos_gerais: juntarNomes(equipe.servicos_gerais), seguranca: juntarNomes(equipe.seguranca),
        feriado: existente?.feriado || !!fer,
        observacoes: existente?.observacoes ?? (fer ? fer.nome : null),
        horarios: Object.keys(overrides).length ? overrides : null,
      };
      if (existente) {
        const { data, error } = await supabase.from('escala').update(payload as never).eq('id', existente.id).eq('unidade_id', unidadeId).select('id');
        if (error || data?.length !== 1) falhas++; else ok++;
      } else {
        const { error } = await supabase.from('escala').insert(payload as never);
        if (error) falhas++; else ok++;
      }
    }
    if (!controle.ativo()) return;
    setSalvando(false);
    if (falhas) toast.warning(`${ok} salvas, ${falhas} com erro`); else toast.success(`${ok} data(s) salva(s)`);
    setRevisao(null); setPainel(false); setSelecao([]);
    qc.invalidateQueries({ queryKey: ['escala-calendario', unidadeId] });
    onChanged();
  };

  const alternarFeriado = async (iso: string) => {
    if (!canEdit || !controle.ativo()) return;
    const atual = (feriadosQ.data || []).find(f => f.data === iso);
    const { error } = atual
      ? await supabase.from('escala_feriados').delete().eq('id', atual.id).eq('unidade_id', unidadeId)
      : await supabase.from('escala_feriados').insert({ unidade_id: unidadeId, data: iso, nome: 'FERIADO' });
    if (!controle.ativo()) return;
    if (error) toast.error('Não foi possível alterar o feriado'); else toast.success(atual ? 'Feriado removido' : 'Feriado marcado');
    qc.invalidateQueries({ queryKey: ['escala-feriados', unidadeId] });
  };

  const exportarPdf = () => {
    const linhas = [...mapa.entries()].sort(([a], [b]) => a.localeCompare(b));
    if (!linhas.length) { toast.error('Nenhuma escala neste mês'); return; }
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(18); doc.text('ESCALA DE TRABALHO', 148, 15, { align: 'center' });
    doc.setFontSize(12); doc.text(`${unidadeNome} - ${MESES[mes-1]}/${ano}`, 148, 23, { align: 'center' });
    doc.setFontSize(9);
    doc.text(`Horários padrão: ${FUNCOES.map(f => `${FUNCAO_LABEL[f]} ${padrao[f].inicio}-${padrao[f].fim}`).join(' | ')}`, 148, 30, { align: 'center' });
    autoTable(doc, {
      head: [['Data', ...FUNCOES.map(f => FUNCAO_LABEL[f]), 'Feriado', 'Observações']],
      body: linhas.map(([iso, oc]) => {
        const r = oc[0].registro; const h = horariosDoRegistro(r, padrao); const e = equipeDoRegistro(r);
        return [fmtData(iso), ...FUNCOES.map(f => (e[f].length ? `${e[f].join(' / ')}\n${h[f].inicio}-${h[f].fim}` : '-')), feriadosMap.has(iso) ? 'Sim' : 'Não', r.observacoes || '-'];
      }),
      startY: 35, styles: { fontSize: 8, cellPadding: 2 }, headStyles: { fillColor: [29, 78, 216], textColor: 255 },
    });
    doc.save(`escala_${unidadeNome.replace(/\s+/g, '_')}_${MESES[mes-1]}_${ano}.pdf`);
  };

  // Calendar grid
  const primeiro = new Date(ano, mes - 1, 1).getDay();
  const ultimo = new Date(ano, mes, 0).getDate();
  const celulas: (number | null)[] = [...Array(primeiro).fill(null), ...Array.from({ length: ultimo }, (_, i) => i + 1)];
  const hojeIso = isoData(hoje.getFullYear(), hoje.getMonth() + 1, hoje.getDate());
  const carregando = registrosQ.isLoading || feriadosQ.isLoading;
  const erro = registrosQ.isError || feriadosQ.isError;

  const unicaOcup = selecao.length === 1 ? mapa.get(selecao[0]) || [] : [];

  return (
    <div className="space-y-4">
      {/* Indicadores */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          ['Datas preenchidas', carregando || erro ? '—' : `${indicadores.preenchidas}/${indicadores.alvo}`],
          ['Pendentes', carregando || erro ? '—' : indicadores.pendentes],
          ['Colaboradores únicos', carregando || erro ? '—' : indicadores.colaboradores],
          ['Conflitos detectados', carregando || erro ? '—' : indicadores.conflitos],
        ].map(([t, v]) => (
          <Card key={t as string} className="bg-card"><CardContent className="p-4">
            <p className="text-xs text-muted-foreground">{t}</p>
            <p className={cn('text-2xl font-bold', t === 'Conflitos detectados' && indicadores.conflitos > 0 && !carregando && 'text-destructive')}>{v}</p>
          </CardContent></Card>
        ))}
      </div>

      <Card>
        <CardContent className="p-3 md:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <Button variant="outline" size="icon" aria-label="Mês anterior" onClick={() => irPara(ano, mes - 1)}><ChevronLeft className="w-4 h-4" /></Button>
              <h2 className="text-lg font-semibold min-w-[150px] text-center" aria-live="polite">{MESES[mes-1]} {ano}</h2>
              <Button variant="outline" size="icon" aria-label="Próximo mês" onClick={() => irPara(ano, mes + 1)}><ChevronRight className="w-4 h-4" /></Button>
              <Button variant="outline" size="sm" onClick={() => irPara(hoje.getFullYear(), hoje.getMonth() + 1)}>Hoje</Button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setHorariosOpen(true)}><Clock className="w-4 h-4 mr-1" />Horários padrão</Button>
              <Button variant="outline" size="sm" onClick={exportarPdf} disabled={!mapa.size}><FileDown className="w-4 h-4 mr-1" />PDF do mês</Button>
              {canEdit && (
                <label className="flex items-center gap-2 text-sm">
                  <Switch checked={multi} onCheckedChange={v => { setMulti(v); setSelecao([]); }} aria-label="Seleção múltipla" />
                  Seleção múltipla
                </label>
              )}
            </div>
          </div>

          {multi && canEdit && (
            <div className="flex flex-wrap items-center gap-2 rounded-md bg-primary/5 p-2">
              <Button size="sm" variant="outline" onClick={() => selecionarDia(6)}>Todos os sábados</Button>
              <Button size="sm" variant="outline" onClick={() => selecionarDia(0)}>Todos os domingos</Button>
              <Button size="sm" variant="ghost" onClick={() => setSelecao([])}>Limpar</Button>
              <Button size="sm" disabled={!selecao.length} onClick={() => abrirPainel([...selecao].sort())}>
                <Plus className="w-4 h-4 mr-1" />Lançar para {selecao.length} data(s)
              </Button>
            </div>
          )}

          {carregando ? (
            <div className="grid grid-cols-7 gap-1" aria-label="Carregando calendário">{Array.from({ length: 35 }).map((_, i) => <Skeleton key={i} className="h-16 md:h-24" />)}</div>
          ) : erro ? (
            <div className="py-10 text-center" role="alert">
              <p>Não foi possível carregar a escala deste mês.</p>
              <Button variant="outline" className="mt-2" onClick={() => { registrosQ.refetch(); feriadosQ.refetch(); }}>Tentar novamente</Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground">{SEMANA.map(s => <div key={s}>{s}</div>)}</div>
              <div className="grid grid-cols-7 gap-1">
                {celulas.map((dia, i) => {
                  if (!dia) return <div key={`v${i}`} />;
                  const iso = isoData(ano, mes, dia);
                  const dow = new Date(ano, mes - 1, dia).getDay();
                  const fds = dow === 0 || dow === 6;
                  const fer = feriadosMap.get(iso);
                  const oc = mapa.get(iso) || [];
                  const eq = oc[0] ? equipeDoRegistro(oc[0].registro) : null;
                  const n = eq ? FUNCOES.reduce((s, f) => s + eq[f].length, 0) : 0;
                  const sel = selecao.includes(iso);
                  const alvo = fds || !!fer;
                  return (
                    <button key={iso} type="button" onClick={() => clicarData(iso)} aria-pressed={multi ? sel : undefined}
                      aria-label={`${dia} de ${MESES[mes-1]}${fer ? `, feriado` : ''}${n ? `, ${n} escalados` : alvo ? ', pendente' : ''}`}
                      className={cn('min-h-16 md:min-h-24 rounded-md border p-1 text-left text-[10px] md:text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                        alvo ? 'bg-primary/5 border-primary/30' : 'bg-card', fer && 'bg-amber-500/10 border-amber-500/50',
                        sel && 'ring-2 ring-primary bg-primary/15', iso === hojeIso && 'font-bold')}>
                      <div className="flex items-center justify-between">
                        <span className={cn('text-xs md:text-sm', iso === hojeIso && 'text-primary')}>{dia}</span>
                        {oc.some(o => o.agrupado) && <span title="Registro agrupado antigo" className="text-muted-foreground">⧉</span>}
                      </div>
                      {fer && <div className="truncate text-amber-700 dark:text-amber-400">{fer.nome}</div>}
                      {eq && n > 0 ? (
                        <div className="hidden md:block space-y-0.5 mt-0.5">
                          {FUNCOES.filter(f => eq[f].length).map(f => <div key={f} className="truncate"><b>{FUNCAO_LABEL[f][0]}:</b> {eq[f].join(', ')}</div>)}
                        </div>
                      ) : null}
                      {n > 0 && <Badge variant="secondary" className="md:hidden px-1 py-0 text-[10px]">{n}</Badge>}
                      {alvo && !n && <div className="text-muted-foreground">pendente</div>}
                    </button>
                  );
                })}
              </div>
              {!mapa.size && <p className="text-center text-sm text-muted-foreground py-2">Nenhuma escala lançada neste mês.</p>}
              <p className="text-xs text-muted-foreground">Sábados, domingos e feriados da unidade aparecem destacados. ⧉ = registro antigo com datas agrupadas (editável na Tabela anual).</p>
            </>
          )}
        </CardContent>
      </Card>

      {/* Painel rápido */}
      <Sheet open={painel} onOpenChange={o => { setPainel(o); if (!o && !multi) setSelecao([]); }}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{selecao.length === 1 ? fmtData(selecao[0]) : `${selecao.length} datas selecionadas`}</SheetTitle>
            <SheetDescription>{selecao.length > 1 ? selecao.map(fmtData).join(', ') : unicaOcup.length ? 'Escala existente' : 'Novo lançamento'}</SheetDescription>
          </SheetHeader>

          <div className="space-y-4 py-4">
            {unicaOcup.some(o => o.agrupado) && (
              <Alert><AlertTriangle className="h-4 w-4" /><AlertDescription>
                Esta data está no registro antigo "{unicaOcup[0].registro.final_de_semana}". Ele aparece aqui só para consulta; edite-o na Tabela anual para não separar as datas.
              </AlertDescription></Alert>
            )}
            {selecao.length === 1 && canEdit && (
              <Button variant="outline" size="sm" onClick={() => alternarFeriado(selecao[0])}>
                <CalendarDays className="w-4 h-4 mr-1" />{(feriadosQ.data || []).some(f => f.data === selecao[0]) ? 'Remover feriado da unidade' : 'Marcar como feriado da unidade'}
              </Button>
            )}

            {canEdit && (
              <div className="flex flex-wrap gap-2">
                <Select onValueChange={v => { const d = datasComEquipe.find(x => x.iso === v); if (d) { setEquipe(equipeDoRegistro(d.registro)); setHorarios(horariosDoRegistro(d.registro, padrao)); toast.info(`Equipe de ${fmtData(v)} copiada. Revise antes de salvar.`); } }}>
                  <SelectTrigger className="w-auto" aria-label="Copiar equipe de outra data"><Copy className="w-4 h-4 mr-1" /><SelectValue placeholder="Copiar equipe de…" /></SelectTrigger>
                  <SelectContent>
                    {datasComEquipe.length ? datasComEquipe.map(d => <SelectItem key={d.iso} value={d.iso}>{fmtData(d.iso)}</SelectItem>)
                      : <div className="p-2 text-sm text-muted-foreground">Nenhuma data com equipe neste mês ou no anterior</div>}
                  </SelectContent>
                </Select>
                <Button variant="outline" size="sm" onClick={() => {
                  const nova = equipeVazia(); const usados: string[] = [];
                  for (const f of FUNCOES) { const s = sugerirRodizio(elegiveis[f], contagem, Math.max(1, equipe[f].length), usados); nova[f] = s.length ? s : equipe[f]; usados.push(...s); }
                  setEquipe(nova); toast.info('Sugestão aplicada no formulário. Nada foi salvo.');
                }}><Wand2 className="w-4 h-4 mr-1" />Sugerir rodízio</Button>
              </div>
            )}

            {FUNCOES.map(f => (
              <div key={f} className="rounded-md border p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-sm">{FUNCAO_LABEL[f]}</span>
                  <div className="flex items-center gap-1 text-xs">
                    <Input type="time" aria-label={`Início ${FUNCAO_LABEL[f]}`} className="h-8 w-[100px]" disabled={!canEdit} value={horarios[f].inicio} onChange={e => setHorarios(h => ({ ...h, [f]: { ...h[f], inicio: e.target.value } }))} />
                    <span>às</span>
                    <Input type="time" aria-label={`Fim ${FUNCAO_LABEL[f]}`} className="h-8 w-[100px]" disabled={!canEdit} value={horarios[f].fim} onChange={e => setHorarios(h => ({ ...h, [f]: { ...h[f], fim: e.target.value } }))} />
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {equipe[f].map(nome => (
                    <span key={nome} className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs">
                      {nome}<span className="text-muted-foreground">({contagem.get(normalizarNome(nome)) || 0})</span>
                      {canEdit && (
                        <>
                          <PickerPessoa titulo={`Substituir ${nome}`} icone={<Repeat className="w-3 h-3" />} opcoes={elegiveis[f]} contagem={contagem}
                            onPick={novo => setEquipe(e => ({ ...e, [f]: substituirNome(e[f], nome, novo) }))} />
                          <button type="button" aria-label={`Remover ${nome}`} onClick={() => setEquipe(e => ({ ...e, [f]: e[f].filter(x => x !== nome) }))}><X className="w-3 h-3" /></button>
                        </>
                      )}
                    </span>
                  ))}
                  {!equipe[f].length && <span className="text-xs text-muted-foreground">Ninguém escalado</span>}
                </div>
                {canEdit && (
                  <PickerPessoa titulo={`Adicionar ${FUNCAO_LABEL[f]}`} rotulo="Adicionar" icone={<Plus className="w-3 h-3" />} opcoes={elegiveis[f]} contagem={contagem}
                    onPick={nome => setEquipe(e => (e[f].some(x => normalizarNome(x) === normalizarNome(nome)) ? e : { ...e, [f]: [...e[f], nome] }))} />
                )}
                {!elegiveis[f].length && <p className="text-[11px] text-muted-foreground">Sem colaboradores desta função no cadastro da unidade; digite o nome.</p>}
              </div>
            ))}

            <Alert><AlertDescription className="text-xs">
              Folgas, férias e jornada 5x2 não estão cadastradas no CRM, então não foi possível verificar disponibilidade por elas. São verificados: pessoa repetida e choque de horário na mesma data.
            </AlertDescription></Alert>
          </div>

          {canEdit && !unicaOcup.some(o => o.agrupado) && (
            <div className="flex gap-2 justify-end sticky bottom-0 bg-background py-2">
              <Button variant="outline" onClick={() => setPainel(false)}>Cancelar</Button>
              <Button onClick={iniciarRevisao}>Revisar e salvar</Button>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Revisão */}
      <Dialog open={!!revisao} onOpenChange={o => !o && setRevisao(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Revisar lançamento</DialogTitle>
            <DialogDescription>Confira cada data antes de salvar.</DialogDescription></DialogHeader>
          <ul className="max-h-72 overflow-y-auto space-y-1 text-sm">
            {revisao?.map(a => (
              <li key={a.data} className="rounded border p-2">
                <div className="flex justify-between"><span>{fmtData(a.data)}</span>
                  <Badge variant={a.status === 'novo' ? 'default' : a.status === 'sobrescrever' ? 'secondary' : 'destructive'}>
                    {a.status === 'novo' ? 'Nova' : a.status === 'sobrescrever' ? 'Substitui a existente' : 'Bloqueada'}</Badge></div>
                {a.motivo && <p className="text-xs text-muted-foreground">{a.motivo}</p>}
                {a.conflitos.map((c, i) => <p key={i} className="text-xs text-destructive">Conflito: {c.nome} — {c.motivo}</p>)}
              </li>
            ))}
          </ul>
          {revisao?.some(a => a.status === 'sobrescrever') && (
            <label className="flex items-center gap-2 text-sm"><Checkbox checked={confirmaSobrescrever} onCheckedChange={v => setConfirmaSobrescrever(!!v)} />Confirmo substituir as escalas existentes</label>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setRevisao(null)}>Voltar</Button>
            <Button onClick={salvar} disabled={salvando || !revisao?.some(a => a.status !== 'bloqueado') || revisao?.some(a => a.conflitos.length) ||
              (revisao?.some(a => a.status === 'sobrescrever') && !confirmaSobrescrever)}>
              {salvando ? 'Salvando…' : 'Confirmar e salvar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <HorariosPadraoDialog open={horariosOpen} onOpenChange={setHorariosOpen} unidadeId={unidadeId} padrao={padrao} canEdit={canEdit} controle={controle} />
    </div>
  );
}

function PickerPessoa({ titulo, rotulo, icone, opcoes, contagem, onPick }: { titulo: string; rotulo?: string; icone: React.ReactNode; opcoes: string[]; contagem: Map<string, number>; onPick: (n: string) => void }) {
  const [open, setOpen] = useState(false);
  const [busca, setBusca] = useState('');
  const escolher = (n: string) => { onPick(n.toUpperCase().trim()); setOpen(false); setBusca(''); };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {rotulo ? <Button type="button" variant="outline" size="sm" className="h-7" aria-label={titulo}>{icone}<span className="ml-1">{rotulo}</span></Button>
          : <button type="button" aria-label={titulo}>{icone}</button>}
      </PopoverTrigger>
      <PopoverContent className="p-0 w-64 pointer-events-auto" align="start">
        <Command>
          <CommandInput placeholder="Buscar colaborador…" value={busca} onValueChange={setBusca} />
          <CommandList>
            <CommandEmpty>Nenhum no cadastro.</CommandEmpty>
            {busca.trim() && <CommandGroup><CommandItem value={`__digitado ${busca}`} onSelect={() => escolher(busca)}>Usar "{busca.toUpperCase()}"</CommandItem></CommandGroup>}
            <CommandGroup heading="Cadastro da unidade (plantões)">
              {opcoes.map(n => <CommandItem key={n} value={n} onSelect={() => escolher(n)}>{n} <span className="ml-auto text-xs text-muted-foreground">{contagem.get(normalizarNome(n)) || 0}</span></CommandItem>)}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function HorariosPadraoDialog({ open, onOpenChange, unidadeId, padrao, canEdit, controle }: { open: boolean; onOpenChange: (o: boolean) => void; unidadeId: string; padrao: Horarios; canEdit: boolean; controle: Controle }) {
  const qc = useQueryClient();
  const [h, setH] = useState<Horarios>(padrao);
  const [salvando, setSalvando] = useState(false);
  const salvar = async () => {
    if (!canEdit || !controle.ativo()) return;
    if (!FUNCOES.every(f => horarioValido(h[f]))) { toast.error('O fim deve ser depois do início'); return; }
    setSalvando(true);
    const { error } = await supabase.from('escala_horarios_padrao').upsert(
      FUNCOES.map(f => ({ unidade_id: unidadeId, funcao: f, inicio: h[f].inicio, fim: h[f].fim, updated_at: new Date().toISOString() })),
      { onConflict: 'unidade_id,funcao' });
    if (!controle.ativo()) return;
    setSalvando(false);
    if (error) { toast.error('Não foi possível salvar os horários'); return; }
    toast.success('Horários padrão salvos');
    qc.invalidateQueries({ queryKey: ['escala-horarios-padrao', unidadeId] });
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={o => { if (o) setH(padrao); onOpenChange(o); }}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Horários padrão da unidade</DialogTitle>
          <DialogDescription>Usados em novos lançamentos e no PDF. Cada plantão pode ter horário próprio.</DialogDescription></DialogHeader>
        <div className="space-y-2">
          {FUNCOES.map(f => (
            <div key={f} className="flex items-center justify-between gap-2">
              <span className="text-sm">{FUNCAO_LABEL[f]}</span>
              <div className="flex items-center gap-1">
                <Input type="time" aria-label={`Padrão início ${FUNCAO_LABEL[f]}`} className="w-[110px]" disabled={!canEdit} value={h[f].inicio} onChange={e => setH(x => ({ ...x, [f]: { ...x[f], inicio: e.target.value } }))} />
                <span className="text-xs">às</span>
                <Input type="time" aria-label={`Padrão fim ${FUNCAO_LABEL[f]}`} className="w-[110px]" disabled={!canEdit} value={h[f].fim} onChange={e => setH(x => ({ ...x, [f]: { ...x[f], fim: e.target.value } }))} />
              </div>
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Fechar</Button>
          {canEdit && <Button onClick={salvar} disabled={salvando}>Salvar</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
