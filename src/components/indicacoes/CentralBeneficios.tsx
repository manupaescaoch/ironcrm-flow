import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { competenciaRecife, montarCentral, type CadastroIndicacoes, type RegistroCentral } from '@/lib/clubeIndicacoesCentral';
import type { IndicacaoHistorica } from '@/lib/clubeIndicacoesRegularizacao';

const dinheiro = (v: number | null) => v === null ? 'Não disponível' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export function CentralBeneficios({ historicos, registros, oficiais, historico }: { historicos: IndicacaoHistorica[]; registros: RegistroCentral[]; oficiais: CadastroIndicacoes[]; historico: { id: string; competencia: string; indicador_abc_id: number; motivo_alteracao: string; criado_em: string }[] }) {
  const [params, setParams] = useSearchParams();
  const competencia = params.get('beneficios_mes') || competenciaRecife();
  const nome = params.get('beneficios_nome') || '';
  const situacao = params.get('beneficios_situacao') || 'todas';
  const valido = /^\d{4}-(0[1-9]|1[0-2])$/.test(competencia);
  const central = useMemo(() => montarCentral(historicos, registros, oficiais, valido ? competencia : competenciaRecife()), [historicos, registros, oficiais, competencia, valido]);
  const mudar = (chave: string, valor: string) => setParams(p => { const next = new URLSearchParams(p); next.set(chave, valor); return next; }, { replace: true });
  const grupos = central.grupos.filter(g => g.nome.toUpperCase().includes(nome.toUpperCase()) && (situacao === 'todas' || (situacao === 'elegivel' ? g.elegiveis > 0 : g.pendentes > 0)));
  const ultima = oficiais.map(o => o.sincronizado_em).filter(Boolean).sort().slice(-1)[0];
  return <Card data-testid="central-beneficios">
    <CardHeader>
      <div className="flex flex-wrap gap-2 items-center"><CardTitle className="text-lg">Central de benefícios — simulação</CardTitle><Badge variant="outline">Somente Setúbal</Badge></div>
      <CardDescription>Conferência por indicador e competência. Nada é concedido, enviado ou alterado no contrato.</CardDescription>
    </CardHeader>
    <CardContent className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div><Label htmlFor="beneficios-nome">Nome do indicador</Label><Input id="beneficios-nome" value={nome} onChange={e => mudar('beneficios_nome', e.target.value.toUpperCase())} /></div>
        <div><Label htmlFor="beneficios-situacao">Situação do benefício</Label><select id="beneficios-situacao" className="h-10 w-full border bg-background px-3 text-sm" value={situacao} onChange={e => mudar('beneficios_situacao', e.target.value)}><option value="todas">Todas</option><option value="pendente">Com pendências</option><option value="elegivel">Com elegíveis</option></select></div>
        <div><Label htmlFor="beneficios-mes">Competência</Label><Input id="beneficios-mes" type="month" value={competencia} onChange={e => mudar('beneficios_mes', e.target.value)} /></div>
      </div>
      {!valido && <p role="alert" className="text-sm text-destructive">Selecione uma competência válida.</p>}
      <div className="grid grid-cols-3 gap-3">{[['Indicações analisadas', central.total], ['Elegíveis comprovadas', central.elegiveis], ['Pendentes', central.pendentes]].map(([t, v]) => <div key={t} className="border p-3"><p className="text-xs text-muted-foreground">{t}</p><p className="text-xl font-semibold">{v}</p></div>)}</div>
      <div role="status" className="border p-3 space-y-1 text-sm">
        <p><strong>Concessão real bloqueada.</strong> As regras comerciais pendentes continuam sem aprovação.</p>
        <p>Cadastro oficial sincronizado: {ultima ? new Date(ultima).toLocaleString('pt-BR', { timeZone: 'America/Recife' }) : 'Não disponível'}.</p>
        <p>Mensalidade vigente, contrato, pagamentos, inadimplência, trancamento, cancelamento e reativação: sem cobertura financeira oficial homologada. Situação cadastral não comprova situação contratual.</p>
        <p>Receita mensal oficial dos indicados, receita recebida, custo potencial e impacto líquido: <strong>não disponíveis</strong>. Valores das matrículas no CRM não substituem esses dados.</p>
        <p>Trocar a competência não reconstrói o passado: abaixo estão as pendências atuais. Históricos oficiais só aparecem quando houver revalidação registrada.</p>
      </div>
      {grupos.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum indicador corresponde aos filtros.</p> : grupos.map(g => <details key={g.chave} className="border p-3">
        <summary className="cursor-pointer text-sm"><strong>{g.nome}</strong> · {g.codigo ? `código ${g.codigo}` : 'texto legado, identidade não confirmada'} · {g.total} indicações · {g.pendentes} pendentes</summary>
        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3 my-3 text-sm">{[['Mensalidade vigente', dinheiro(g.mensalidade)], ['Indicados elegíveis', g.elegiveis], ['Percentual acumulado', g.percentual === null ? 'Não disponível' : `${g.percentual}%`], ['Desconto simulado', dinheiro(g.desconto)], ['Mensalidade após desconto', dinheiro(g.mensalidadeFinal)]].map(([t, v]) => <div key={t}><dt className="text-xs text-muted-foreground">{t}</dt><dd>{v}</dd></div>)}</dl>
        <ul className="space-y-3">{g.linhas.map(l => <li key={l.id} className="border-t pt-2 text-sm"><strong>{l.indicado}</strong><Badge variant="secondary" className="ml-2">{l.elegivel ? 'Elegível em simulação' : 'Pendente'}</Badge><ul className="list-disc pl-5 text-xs text-muted-foreground mt-1">{l.motivos.map(m => <li key={m}>{m}</li>)}</ul></li>)}</ul>
      </details>)}
      <div className="border-t pt-4 space-y-2">
        <h3 className="font-semibold text-sm">Revalidação mensal e histórico</h3>
        <p className="text-sm text-muted-foreground">Execução automática desativada. O registro de simulações é exclusivo do serviço, preserva cada revisão e evita duplicar a mesma evidência. Aguarda dados oficiais e homologação; nenhum agendamento foi criado.</p>
        {historico.filter(h => h.competencia === competencia).length === 0 ? <p className="text-sm">Nenhuma revalidação registrada nesta competência.</p> : <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Competência</TableHead><TableHead>Indicador (código)</TableHead><TableHead>Motivo</TableHead><TableHead>Registro</TableHead></TableRow></TableHeader><TableBody>{historico.filter(h => h.competencia === competencia).map(h => <TableRow key={h.id}><TableCell>{h.competencia}</TableCell><TableCell>{h.indicador_abc_id}</TableCell><TableCell>{h.motivo_alteracao}</TableCell><TableCell>{new Date(h.criado_em).toLocaleString('pt-BR', { timeZone: 'America/Recife' })}</TableCell></TableRow>)}</TableBody></Table></div>}
      </div>
    </CardContent>
  </Card>;
}