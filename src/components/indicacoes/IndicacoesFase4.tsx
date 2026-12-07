// Fase 4 (homologação, somente Setúbal): registro pela recepção com IDs ABC, fila de conferência humana e painel.
// Não aplica descontos, não envia mensagens e não altera contratos no ABC.
import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { classificarIndicacao, normalizarNome, NOMES_GRUPOS, type PessoaCadastro } from '@/lib/clubeIndicacoesRegularizacao';
import { processarCompetencia } from '@/lib/clubeIndicacoesMotor';
import { CentralBeneficios } from './CentralBeneficios';
import { ConferenciaFinanceiraManual } from './ConferenciaFinanceiraManual';

export const UNIDADE_HOMOLOGACAO = '00000000-0000-0000-0000-000000000000';
const ORIGENS = ['INDICAÇÃO', 'WHATSAPP', 'INSTAGRAM', 'TRÁFEGO PAGO', 'VISITA PRESENCIAL', 'TERCEIROS', 'NÃO INFORMADO'];
const CANAIS = ['PRESENCIAL', 'WHATSAPP', 'TELEFONE', 'INSTAGRAM', 'OUTRO'];
const ERROS: Record<string, string> = {
  autoindicacao: 'O aluno não pode indicar a si mesmo.',
  indicado_ja_possui_indicador: 'Este aluno já tem um indicador confirmado.',
  indicacao_ja_confirmada: 'Esta indicação já foi confirmada.',
  indicador_nao_localizado: 'Indicador não encontrado no cadastro oficial da unidade.',
  indicado_nao_localizado: 'Indicado não encontrado no cadastro oficial da unidade.',
  motivo_obrigatorio: 'Informe o motivo da rejeição.',
  unidade_nao_autorizada: 'Você não tem acesso a esta unidade.',
  unidade_fora_da_homologacao: 'Disponível só em Setúbal durante a homologação.',
};
const brl = (v: number | null) => v == null ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
type Oficial = { evo_id: number; nome: string; status: string | null; sincronizado_em: string | null };

async function lerTodos<T>(build: (de: number, ate: number) => any): Promise<T[]> {
  const out: T[] = [];
  for (let de = 0; de < 20000; de += 1000) {
    const { data, error } = await build(de, de + 999);
    if (error) throw error;
    out.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

function BuscaAluno({ id, rotulo, oficiais, valor, onChange }: { id: string; rotulo: string; oficiais: Oficial[]; valor: Oficial | null; onChange: (o: Oficial | null) => void }) {
  const [q, setQ] = useState('');
  const res = useMemo(() => {
    const t = q.trim(); if (t.length < 2) return [];
    const n = normalizarNome(t);
    return oficiais.filter(o => String(o.evo_id) === t || (n && normalizarNome(o.nome).includes(n))).slice(0, 8);
  }, [q, oficiais]);
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{rotulo}</Label>
      {valor ? (
        <div className="flex items-center justify-between border p-2 text-sm">
          <span><strong>{valor.nome}</strong> · código {valor.evo_id}</span>
          <Button size="sm" variant="ghost" onClick={() => onChange(null)}>Trocar</Button>
        </div>
      ) : (
        <>
          <Input id={id} placeholder="Nome ou código do aluno" value={q} onChange={e => setQ(e.target.value.toUpperCase())} />
          {res.length > 0 && (
            <div className="border divide-y max-h-56 overflow-y-auto">
              {res.map(o => (
                <button key={o.evo_id} type="button" className="w-full text-left p-2 text-sm hover:bg-muted" onClick={() => { onChange(o); setQ(''); }}>
                  {o.nome} <span className="text-muted-foreground">· código {o.evo_id} · {o.status ?? 'situação não informada'}</span>
                </button>
              ))}
            </div>
          )}
          {q.trim().length >= 2 && res.length === 0 && <p className="text-xs text-muted-foreground">Nenhum aluno no cadastro oficial.</p>}
        </>
      )}
    </div>
  );
}

export function IndicacoesFase4({ unidadeId, userId }: { unidadeId: string; userId?: string }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const chave = ['indicacoes-fase4', userId, unidadeId];
  const { data, isLoading, isError } = useQuery({
    queryKey: chave,
    queryFn: async () => {
      const [oficiais, registros, ind, valores, historico] = await Promise.all([
        lerTodos<Oficial>((a, b) => supabase.rpc('indicacoes_cadastro', { p_unidade_id: unidadeId, p_de: a, p_ate: b })),
        lerTodos<any>((a, b) => supabase.from('indicacoes_registro').select('*').eq('unidade_id', unidadeId).order('registrado_em', { ascending: false }).range(a, b)),
        supabase.from('interacoes').select('id, lead_id, quem_indicou, indicador_lead_id, valor_plano, leads!inner(nome)').eq('unidade_id', unidadeId).not('quem_indicou', 'is', null).neq('quem_indicou', ''),
        lerTodos<{ lead_id: string; valor_plano: number | null }>((a, b) => supabase.from('interacoes').select('lead_id, valor_plano').eq('unidade_id', unidadeId).eq('fechou_matricula', true).not('valor_plano', 'is', null).range(a, b)),
        lerTodos<any>((a, b) => supabase.from('indicacoes_beneficios_revalidacoes').select('id,competencia,indicador_abc_id,motivo_alteracao,criado_em').eq('unidade_id', unidadeId).order('criado_em', { ascending: false }).range(a, b)),
      ]);
      if (ind.error) throw ind.error;
      return { oficiais, registros, ind: ind.data ?? [], valores, historico };
    },
    enabled: unidadeId === UNIDADE_HOMOLOGACAO && !!userId,
  });

  const [indicado, setIndicado] = useState<Oficial | null>(null);
  const [indicador, setIndicador] = useState<Oficial | null>(null);
  const [origem, setOrigem] = useState('INDICAÇÃO');
  const [canal, setCanal] = useState('PRESENCIAL');
  const [salvando, setSalvando] = useState<string | null>(null);
  const [escolhas, setEscolhas] = useState<Record<string, { indicado?: Oficial | null; indicador?: Oficial | null; motivo?: string }>>({});

  async function chamar(tag: string, args: Record<string, unknown>) {
    setSalvando(tag);
    const { error } = await supabase.rpc('indicacao_registrar' as any, { p_unidade_id: unidadeId, ...args } as any);
    setSalvando(null);
    if (error) {
      const k = Object.keys(ERROS).find(e => error.message.includes(e));
      toast({ title: 'Não foi salvo', description: k ? ERROS[k] : 'Tente novamente.', variant: 'destructive' });
      return false;
    }
    await qc.invalidateQueries({ queryKey: chave });
    return true;
  }

  const analise = useMemo(() => {
    if (!data) return null;
    const pessoas: PessoaCadastro[] = data.oficiais.map(o => ({ id: String(o.evo_id), nome: o.nome }));
    const confirmadas = data.registros.filter((r: any) => r.status === 'confirmada');
    const decididas = new Map<string, any[]>();
    for (const r of data.registros) if (r.interacao_id) decididas.set(r.interacao_id, [...(decididas.get(r.interacao_id) ?? []), r]);
    const fila = data.ind.filter((i: any) => !(decididas.get(i.id) ?? []).some(r => r.status === 'confirmada')).map((i: any) => ({
      i, rejeicoes: (decididas.get(i.id) ?? []).filter(r => r.status === 'rejeitada'),
      c: classificarIndicacao({ id: i.id, quem_indicou: i.quem_indicou, indicado_nome: i.leads?.nome ?? '', indicador_lead_id: null }, pessoas, []),
    }));
    const status = new Map(data.oficiais.map(o => [String(o.evo_id), o.status]));
    const ativo = (id: string) => /ativ/i.test(status.get(id) ?? '') && !/inativ/i.test(status.get(id) ?? '');
    const valorLead = new Map(data.valores.map(v => [v.lead_id, Number(v.valor_plano)]));
    const ranking = new Map<string, { nome: string; total: number; ativos: number }>();
    for (const r of confirmadas) {
      const k = String(r.indicador_abc_id); const a = ranking.get(k) ?? { nome: r.indicador_nome, total: 0, ativos: 0 };
      a.total++; if (ativo(String(r.indicado_abc_id))) a.ativos++; ranking.set(k, a);
    }
    const competencia = new Date().toISOString().slice(0, 7);
    // Sem mensalidade contratual nem pagamentos oficiais: motor bloqueia e o desconto simulado fica nulo.
    const sims = [...ranking.keys()].map(k => processarCompetencia({ abcId: k, mensalidadeContratual: null,
      indicados: confirmadas.filter((r: any) => String(r.indicador_abc_id) === k).map((r: any) => ({ abcId: String(r.indicado_abc_id), situacao: null, pagamentosConfirmados: null, indicadoEm: r.registrado_em.slice(0, 10) })) }, competencia));
    const receita = confirmadas.reduce((s: number, r: any) => s + (r.lead_indicado_id && valorLead.has(r.lead_indicado_id) ? valorLead.get(r.lead_indicado_id)! : 0), 0);
    return {
      fila, confirmadas, rejeitadas: data.registros.filter((r: any) => r.status === 'rejeitada').length,
      ativos: confirmadas.filter((r: any) => ativo(String(r.indicado_abc_id))).length,
      elegiveis: sims.reduce((s, x) => s + x.linhas.filter(l => l.status === 'elegivel').length, 0),
      ranking: [...ranking.values()].sort((a, b) => b.total - a.total), receita,
    };
  }, [data]);

  if (unidadeId !== UNIDADE_HOMOLOGACAO) return null;
  if (isLoading) return <Card><CardContent className="p-6 text-sm text-muted-foreground">Carregando Clube de Indicações…</CardContent></Card>;
  if (isError || !data || !analise) return <Card><CardContent className="p-6 text-sm text-destructive">Não foi possível carregar o Clube de Indicações.</CardContent></Card>;

  return (
    <><Card data-testid="indicacoes-fase4">
      <CardHeader>
        <div className="flex items-center gap-2"><CardTitle className="text-lg">Clube de Indicações — homologação</CardTitle><Badge variant="outline">Somente Setúbal</Badge></div>
        <CardDescription>Registro feito pela recepção com o código oficial do aluno. Nenhum desconto é aplicado e nenhuma mensagem é enviada.</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="registrar">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="registrar">Registrar indicação</TabsTrigger>
            <TabsTrigger value="fila">Fila de conferência ({analise.fila.length})</TabsTrigger>
            <TabsTrigger value="painel">Painel</TabsTrigger>
            <TabsTrigger value="historico">Histórico</TabsTrigger>
          </TabsList>

          <TabsContent value="registrar" className="space-y-4 max-w-2xl">
            <BuscaAluno id="f4-indicado" rotulo="Aluno indicado" oficiais={data.oficiais} valor={indicado} onChange={setIndicado} />
            <BuscaAluno id="f4-indicador" rotulo="Quem indicou?" oficiais={data.oficiais} valor={indicador} onChange={setIndicador} />
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Origem da aquisição</Label>
                <Select value={origem} onValueChange={setOrigem}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{ORIGENS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-1"><Label>Canal de atendimento</Label>
                <Select value={canal} onValueChange={setCanal}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{CANAIS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select></div>
            </div>
            {indicado && indicador && indicado.evo_id === indicador.evo_id && <p className="text-sm text-destructive">O aluno não pode indicar a si mesmo.</p>}
            <Button disabled={!indicado || !indicador || indicado.evo_id === indicador.evo_id || salvando === 'novo'}
              onClick={async () => {
                if (await chamar('novo', { p_acao: 'registrar', p_indicado_abc_id: indicado!.evo_id, p_indicador_abc_id: indicador!.evo_id, p_origem_aquisicao: origem, p_canal_atendimento: canal })) {
                  toast({ title: 'Indicação registrada' }); setIndicado(null); setIndicador(null);
                }
              }}>Registrar indicação</Button>
            <p className="text-xs text-muted-foreground">O sistema guarda o código oficial dos dois alunos, quem registrou, a data e o horário. Após registrar, o benefício permanece pendente até validar os dados financeiros oficiais.</p>
          </TabsContent>

          <TabsContent value="fila" className="space-y-3">
            <p className="text-sm text-muted-foreground">Indicações antigas, digitadas por nome. Nada é confirmado automaticamente: escolha o aluno pelo código oficial, confirme ou rejeite. O texto original é preservado.</p>
            {analise.fila.length === 0 && <p className="text-sm">Nenhuma indicação aguardando conferência.</p>}
            {analise.fila.map(({ i, c, rejeicoes }) => {
              const e = escolhas[i.id] ?? {};
              const sugIndicado = c.indicadoOficial.length === 1 ? data.oficiais.find(o => String(o.evo_id) === c.indicadoOficial[0].id) ?? null : null;
              const sel = { indicado: e.indicado === undefined ? sugIndicado : e.indicado, indicador: e.indicador ?? null };
              const set = (p: Partial<typeof e>) => setEscolhas(s => ({ ...s, [i.id]: { ...e, ...p } }));
              return (
                <div key={i.id} className="border p-3 space-y-3" data-testid="f4-fila-item">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <strong>{i.leads?.nome}</strong><span className="text-muted-foreground">indicado por “{i.quem_indicou}”</span>
                    <Badge variant="outline">{NOMES_GRUPOS[c.grupo]}</Badge>
                    {rejeicoes.length > 0 && <Badge variant="secondary">Rejeitada {rejeicoes.length}x</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground">{c.motivo}{c.candidatosOficiais.length ? ` Candidatos: ${c.candidatosOficiais.map(x => `${x.nome} (${x.id})`).join(' · ')}` : ''}</p>
                  <div className="grid md:grid-cols-2 gap-3">
                    <BuscaAluno id={`f4-a-${i.id}`} rotulo="Indicado (cadastro oficial)" oficiais={data.oficiais} valor={sel.indicado} onChange={o => set({ indicado: o })} />
                    <BuscaAluno id={`f4-b-${i.id}`} rotulo="Indicador (cadastro oficial)" oficiais={data.oficiais} valor={sel.indicador} onChange={o => set({ indicador: o })} />
                  </div>
                  <div className="flex flex-wrap gap-2 items-end">
                    <Button size="sm" disabled={!sel.indicado || !sel.indicador || sel.indicado.evo_id === sel.indicador.evo_id || salvando === i.id}
                      onClick={() => chamar(i.id, { p_acao: 'confirmar', p_interacao_id: i.id, p_lead_indicado_id: i.lead_id, p_indicado_abc_id: sel.indicado!.evo_id, p_indicador_abc_id: sel.indicador!.evo_id, p_origem_aquisicao: 'INDICAÇÃO' })}>Confirmar</Button>
                    <Input className="max-w-xs h-9" placeholder="Motivo da rejeição" value={e.motivo ?? ''} onChange={ev => set({ motivo: ev.target.value.toUpperCase() })} />
                    <Button size="sm" variant="outline" disabled={!sel.indicado || (e.motivo ?? '').trim().length < 5 || salvando === i.id}
                      onClick={() => chamar(i.id, { p_acao: 'rejeitar', p_interacao_id: i.id, p_lead_indicado_id: i.lead_id, p_indicado_abc_id: sel.indicado!.evo_id, p_indicador_abc_id: sel.indicador?.evo_id ?? null, p_motivo: e.motivo })}>Rejeitar</Button>
                  </div>
                  {!sel.indicado && <p className="text-xs text-muted-foreground">Indicado não localizado no cadastro oficial: permanece pendente até a recepção encontrá-lo.</p>}
                </div>
              );
            })}
          </TabsContent>

          <TabsContent value="painel" className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                ['Total de indicações', String(analise.confirmadas.length + analise.fila.length)],
                ['Confirmadas', String(analise.confirmadas.length)],
                ['Pendentes de conferência', String(analise.fila.length)],
                ['Indicados ativos', String(analise.ativos)],
                ['Indicados elegíveis', `${analise.elegiveis} (sem dados de pagamento)`],
                ['Valor de planos registrado no CRM', brl(analise.receita)],
                ['Receita recebida', 'Não disponível'],
                ['Descontos simulados', 'Não calculável'],
              ].map(([t, v]) => <div key={t} className="border p-3"><p className="text-xs text-muted-foreground">{t}</p><p className="text-lg font-semibold">{v}</p></div>)}
            </div>
            <p className="text-xs text-muted-foreground">Elegibilidade, desconto e impacto líquido dependem da mensalidade contratual e dos pagamentos confirmados no cadastro oficial, que ainda não chegam ao CRM. Enquanto isso, nenhum benefício é concedido. O valor de planos registrado no CRM é uma referência comercial, não receita contratual oficial nem receita recebida.</p>
            <div>
              <h3 className="text-sm font-semibold mb-2">Ranking de indicadores (confirmadas)</h3>
              {analise.ranking.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma indicação confirmada ainda.</p> : (
                <Table><TableHeader><TableRow><TableHead>#</TableHead><TableHead>Indicador</TableHead><TableHead>Indicações</TableHead><TableHead>Indicados ativos</TableHead></TableRow></TableHeader>
                  <TableBody>{analise.ranking.map((r, n) => <TableRow key={r.nome + n}><TableCell>{n + 1}</TableCell><TableCell>{r.nome}</TableCell><TableCell>{r.total}</TableCell><TableCell>{r.ativos}</TableCell></TableRow>)}</TableBody></Table>
              )}
            </div>
          </TabsContent>

          <TabsContent value="historico">
            {data.registros.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum registro ainda.</p> : (
              <div className="overflow-x-auto"><Table>
                <TableHeader><TableRow><TableHead>Data</TableHead><TableHead>Indicado</TableHead><TableHead>Indicador</TableHead><TableHead>Situação</TableHead><TableHead>Origem</TableHead><TableHead>Canal</TableHead><TableHead>Texto original / motivo</TableHead></TableRow></TableHeader>
                <TableBody>{data.registros.map((r: any) => (
                  <TableRow key={r.id}>
                    <TableCell className="whitespace-nowrap">{new Date(r.registrado_em).toLocaleString('pt-BR', { timeZone: 'America/Recife' })}</TableCell>
                    <TableCell>{r.indicado_nome} <span className="text-xs text-muted-foreground">({r.indicado_abc_id})</span></TableCell>
                    <TableCell>{r.indicador_nome ?? '—'} {r.indicador_abc_id && <span className="text-xs text-muted-foreground">({r.indicador_abc_id})</span>}</TableCell>
                    <TableCell><Badge variant={r.status === 'confirmada' ? 'default' : 'secondary'}>{r.status === 'confirmada' ? 'Confirmada' : 'Rejeitada'}</Badge></TableCell>
                    <TableCell>{r.origem_registro === 'recepcao' ? 'Recepção' : 'Regularização'} · {r.origem_aquisicao ?? '—'}</TableCell>
                    <TableCell>{r.canal_atendimento ?? '—'}</TableCell>
                    <TableCell className="text-xs">{[r.nome_original, r.motivo].filter(Boolean).join(' — ') || '—'}</TableCell>
                  </TableRow>))}</TableBody>
              </Table></div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
    <ConferenciaFinanceiraManual key={`${userId}-${unidadeId}`} unidadeId={unidadeId} registros={data.registros} />
    <CentralBeneficios historicos={data.ind.map((i: any) => ({ id: i.id, quem_indicou: i.quem_indicou, indicado_nome: i.leads?.nome ?? '', indicador_lead_id: null }))} registros={data.registros} oficiais={data.oficiais.map(o => ({ ...o, id: String(o.evo_id) }))} historico={data.historico} />
    </>
  );
}
