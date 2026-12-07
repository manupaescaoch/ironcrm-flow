import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Eye } from 'lucide-react';
import {
  classificarIndicacao, simularBeneficio, somaMensal, NOMES_GRUPOS, ORDEM_GRUPOS,
  type GrupoRegularizacao, type PessoaCadastro,
} from '@/lib/clubeIndicacoesRegularizacao';

const brl = (v: number | null) => v == null ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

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

export function RegularizacaoIndicacoesPrevia({ unidadeId, userId }: { unidadeId: string; userId?: string }) {
  const [grupo, setGrupo] = useState<GrupoRegularizacao | 'todos'>('todos');
  const competencia = new Date().toISOString().slice(0, 7);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['indicacoes-fase3-previa', userId, unidadeId],
    queryFn: async () => {
      const [ind, oficiais, crm, valores] = await Promise.all([
        supabase.from('interacoes').select('id, lead_id, quem_indicou, indicador_lead_id, valor_plano, fechou_matricula, leads!inner(nome)')
          .eq('unidade_id', unidadeId).not('quem_indicou', 'is', null).neq('quem_indicou', ''),
        lerTodos<{ evo_id: number; nome: string; status: string | null }>((a, b) => supabase.from('evo_alunos_espelho').select('evo_id, nome, status').eq('unidade_id', unidadeId).range(a, b)),
        lerTodos<{ id: string; nome: string }>((a, b) => supabase.from('leads').select('id, nome').eq('unidade_id', unidadeId).range(a, b)),
        lerTodos<{ lead_id: string; valor_plano: number | null }>((a, b) => supabase.from('interacoes').select('lead_id, valor_plano').eq('unidade_id', unidadeId).eq('fechou_matricula', true).not('valor_plano', 'is', null).range(a, b)),
      ]);
      if (ind.error) throw ind.error;
      return { ind: ind.data ?? [], oficiais, crm, valores };
    },
  });

  const analise = useMemo(() => {
    if (!data) return null;
    const oficiais: PessoaCadastro[] = data.oficiais.map(o => ({ id: String(o.evo_id), nome: o.nome }));
    const statusOficial = new Map(data.oficiais.map(o => [String(o.evo_id), o.status]));
    const valorCrm = new Map(data.valores.map(v => [v.lead_id, Number(v.valor_plano)]));
    const linhas = data.ind.map((i: any, n: number) => {
      const c = classificarIndicacao({ id: i.id, quem_indicou: i.quem_indicou, indicado_nome: i.leads?.nome ?? '', indicador_lead_id: i.indicador_lead_id }, oficiais, data.crm.filter(x => x.id !== i.lead_id));
      return { n: n + 1, i, c, indicado: i.leads?.nome ?? '', valor: i.valor_plano == null ? null : Number(i.valor_plano) };
    });
    const porGrupo = Object.fromEntries(ORDEM_GRUPOS.map(g => [g, linhas.filter(l => l.c.grupo === g).length])) as Record<GrupoRegularizacao, number>;
    // Simulação por indicador sugerido (identidade oficial única)
    const mapa = new Map<string, { nome: string; refCrm: number | null; indicados: { id: string; nome: string; ativo: boolean | null }[] }>();
    for (const l of linhas.filter(l => l.c.grupo === 'localizada')) {
      const of = l.c.candidatosOficiais[0];
      const crmUnico = l.c.candidatosCrm.length === 1 ? l.c.candidatosCrm[0] : null;
      const atual = mapa.get(of.id) ?? { nome: of.nome, refCrm: crmUnico ? valorCrm.get(crmUnico.id) ?? null : null, indicados: [] };
      const indOf = l.c.indicadoOficial.length === 1 ? l.c.indicadoOficial[0] : null;
      atual.indicados.push({ id: indOf?.id ?? l.i.lead_id, nome: l.indicado, ativo: indOf ? /ativ/i.test(statusOficial.get(indOf.id) ?? '') : null });
      mapa.set(of.id, atual);
    }
    const sim = [...mapa.entries()].map(([id, v]) => {
      const indicados = v.indicados.map(x => ({ id: x.id, ativo: x.ativo, adimplente: null, segundoPagamento: null }));
      const oficial = simularBeneficio({ indicadorId: id, competencia, mensalidade: null, percentual: 5, teto: null, indicados });
      const hipotese = simularBeneficio({ indicadorId: id, competencia, mensalidade: v.refCrm, percentual: 5, teto: null,
        indicados: indicados.filter(x => x.ativo).map(x => ({ ...x, adimplente: true, segundoPagamento: true })) });
      return { id, ...v, oficial, hipotese };
    }).sort((a, b) => b.indicados.length - a.indicados.length);
    return {
      linhas, porGrupo, sim,
      receitaMensal: somaMensal(linhas.map(l => l.valor)),
      receitaAtivos: somaMensal(linhas.filter(l => l.c.indicadoOficial.some(o => /ativ/i.test(statusOficial.get(o.id) ?? ''))).map(l => l.valor)),
      descontoHipotese: somaMensal(sim.map(s => s.hipotese.desconto)),
    };
  }, [data, competencia]);

  if (isLoading) return <Card><CardContent className="p-6 text-sm text-muted-foreground">Carregando prévia da regularização…</CardContent></Card>;
  if (isError || !analise) return <Card><CardContent className="p-6 text-sm text-destructive">Não foi possível carregar a prévia. Nada foi alterado.</CardContent></Card>;

  const visiveis = analise.linhas.filter(l => grupo === 'todos' || l.c.grupo === grupo);
  return (
    <Card data-testid="fase3-previa">
      <CardHeader>
        <div className="flex items-center gap-2"><Eye className="w-5 h-5" /><CardTitle className="text-lg">Regularização — prévia para aprovação</CardTitle></div>
        <CardDescription>Somente leitura: nenhum vínculo é confirmado, nenhum desconto é aplicado e nada é gravado. Sugestões por nome exigem conferência humana.</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="fila">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="fila">Fila de regularização</TabsTrigger>
            <TabsTrigger value="beneficios">Simulação de benefícios</TabsTrigger>
            <TabsTrigger value="visao">Visão geral</TabsTrigger>
            <TabsTrigger value="regras">Regras</TabsTrigger>
          </TabsList>

          <TabsContent value="fila" className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant={grupo === 'todos' ? 'default' : 'outline'} onClick={() => setGrupo('todos')}>Todos ({analise.linhas.length})</Button>
              {ORDEM_GRUPOS.map(g => <Button key={g} size="sm" variant={grupo === g ? 'default' : 'outline'} onClick={() => setGrupo(g)}>{NOMES_GRUPOS[g]} ({analise.porGrupo[g]})</Button>)}
            </div>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow><TableHead>#</TableHead><TableHead>Indicado</TableHead><TableHead>Quem indicou (texto)</TableHead><TableHead>Situação</TableHead><TableHead>Candidatos no cadastro oficial</TableHead><TableHead>Motivo</TableHead></TableRow></TableHeader>
                <TableBody>
                  {visiveis.map(l => (
                    <TableRow key={l.i.id}>
                      <TableCell>{l.n}</TableCell>
                      <TableCell className="font-medium">{l.indicado}</TableCell>
                      <TableCell>{l.i.quem_indicou}</TableCell>
                      <TableCell><Badge variant="outline">{NOMES_GRUPOS[l.c.grupo]}</Badge></TableCell>
                      <TableCell className="text-xs">{l.c.candidatosOficiais.map(c => c.nome).join(' · ') || '—'}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{l.c.motivo}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="beneficios" className="space-y-3">
            <p className="text-sm text-muted-foreground">Competência {competencia}. Desconto oficial = R$ 0 até confirmar mensalidade contratual, adimplência e segundo pagamento no cadastro oficial. A coluna “Hipótese” usa o valor do plano registrado no CRM e supõe todos os ativos adimplentes — serve só para dimensionar impacto. Teto ainda não aprovado.</p>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow><TableHead>Indicador sugerido</TableHead><TableHead>Indicados</TableHead><TableHead>Ativos</TableHead><TableHead>Elegíveis confirmados</TableHead><TableHead>Mensalidade (ref. CRM)</TableHead><TableHead>Hipótese de desconto</TableHead><TableHead>Hipótese após benefício</TableHead></TableRow></TableHeader>
                <TableBody>
                  {analise.sim.map(s => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{s.nome}</TableCell>
                      <TableCell>{s.indicados.length}</TableCell>
                      <TableCell>{s.indicados.filter(i => i.ativo).length}</TableCell>
                      <TableCell>{s.oficial.elegiveis.length}</TableCell>
                      <TableCell>{s.refCrm == null ? 'Sem valor no CRM' : brl(s.refCrm)}</TableCell>
                      <TableCell>{s.hipotese.desconto == null ? '—' : `${brl(s.hipotese.desconto)} (${s.hipotese.percentualTotal}%)`}</TableCell>
                      <TableCell>{brl(s.hipotese.final)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <p className="text-sm">Soma das hipóteses de desconto (linhas acima): <strong>{brl(analise.descontoHipotese)}</strong> por mês.</p>
          </TabsContent>

          <TabsContent value="visao">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                ['Indicações registradas', String(analise.linhas.length)],
                ['Vínculos confirmados', String(analise.porGrupo.aguardando_financeiro)],
                ['Sugestões para conferir', String(analise.porGrupo.localizada)],
                ['Pendentes (demais grupos)', String(analise.linhas.length - analise.porGrupo.localizada - analise.porGrupo.aguardando_financeiro)],
                ['Receita mensal contratada (CRM)', brl(analise.receitaMensal)],
                ['…dos indicados ativos no cadastro', brl(analise.receitaAtivos)],
                ['Descontos aplicados', brl(0)],
                ['Receita recebida', 'Não verificável'],
              ].map(([t, v]) => (
                <div key={t} className="border p-3"><p className="text-xs text-muted-foreground">{t}</p><p className="text-lg font-semibold">{v}</p></div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-3">Receita mensal = soma do valor mensal do plano de cada matrícula indicada (já é mensal, sem divisão por 12). Sem conversão, CAC, ROI ou impacto na evasão: o universo de leads indicados não matriculados e os custos não são conhecidos.</p>
          </TabsContent>

          <TabsContent value="regras" className="text-sm space-y-2">
            <p><strong>Referência (Fase 2, falta localizar documento original):</strong> 5% por indicado elegível sobre a mensalidade do indicador, cumulativo; indicado ativo e adimplente; liberação após o 2º pagamento; revalidação mensal.</p>
            <p><strong>Pendentes de decisão da direção:</strong> teto máximo, inadimplência, trancamento, cancelamento, data de corte mensal e reativação.</p>
            <p><strong>Responsabilidades:</strong> CRM registra a indicação e a identidade; cadastro oficial guarda contrato, mensalidade e pagamentos; EVO OS calcula, aprova e controla os benefícios.</p>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
