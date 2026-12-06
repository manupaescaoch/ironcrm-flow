import { relatorioDiario } from '@/lib/gmailFinanceiroRelatorio';
import { documentosDaConta, execucoesDaConta, resumoGmailConta } from '@/lib/gmailFinanceiroResumoContas';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Mail, RefreshCw, PlugZap, Link2, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import GmailDocumentoDialog from './GmailDocumentoDialog';

const STATUS: Record<string, string> = {
  simulado: 'Seria lançado', duplicado: 'Duplicidade bloqueada', possivel_vinculo: 'Possível mesma obrigação',
  outra_unidade: 'Outra unidade', sem_unidade: 'Sem identificação fiscal', comprovante: 'Comprovante',
  ilegivel: 'Ilegível', sem_anexo: 'Sem anexo / link', conferencia_manual: 'Conferência manual', fora_escopo: 'Fora do Contas a Pagar', erro: 'Falha',
};
const brl = (v: any) => (typeof v === 'number' ? v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '—');
const dt = (d: any) => (d ? new Date(d).toLocaleString('pt-BR', { timeZone: 'America/Recife' }) : '—');

function IndicadoresConta({ documentos, execucoes }: { documentos: any[]; execucoes: any[] }) {
  const r = resumoGmailConta(documentos, execucoes);
  const itens = [
    ['E-mails processados', r.emails], ['Documentos', r.documentos], ['Obrigações únicas', r.obrigacoes],
    ['Valor das cobranças', brl(r.valorUnico)], ['Duplicidades', r.duplicidades], ['Pendências', r.pendencias],
    ['Falhas', r.falhas], ['Leituras de IA', r.ia],
  ];
  return <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">{itens.map(([label, valor]) => (
    <div key={label as string} className="border p-2"><div className="text-xs text-muted-foreground">{label}</div><div className="font-semibold">{valor}</div></div>
  ))}</div>;
}

function proximaExecucao(horarios: string[], ativo: boolean) {
  if (!ativo || !horarios?.length) return 'Não agendada — chave automática desligada';
  const agora = new Date();
  const hojeRecife = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit' }).format(agora);
  const ordenados = [...horarios].sort();
  for (const h of ordenados) {
    const candidato = new Date(`${hojeRecife}T${h}:00-03:00`);
    if (candidato > agora) return dt(candidato);
  }
  const amanha = new Date(`${hojeRecife}T12:00:00-03:00`);
  amanha.setUTCDate(amanha.getUTCDate() + 1);
  const dia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit' }).format(amanha);
  return dt(new Date(`${dia}T${ordenados[0]}:00-03:00`));
}

async function chamar(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('gmail-financeiro', { body });
  if (error) throw new Error((await (error as any).context?.text?.()) || error.message);
  return data;
}

export default function GmailFinanceiro() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [filtro, setFiltro] = useState('');
  const [selecionado, setSelecionado] = useState<any>(null);
  const [dias, setDias] = useState('7');
  const cfg = useQuery({ queryKey: ['gmail-fin-cfg'], queryFn: async () => {
    const { data, error } = await supabase.from('gmail_financeiro_config').select('*, unidades(nome)').eq('id', 1).maybeSingle();
    if (error) throw error;
    return data as any;
  } });
  const docs = useQuery({ queryKey: ['gmail-fin-docs'], queryFn: async () => {
    const { data, error } = await supabase.from('gmail_financeiro_documentos').select('*').order('recebido_em', { ascending: false }).limit(200);
    if (error) throw error;
    return data ?? [];
  } });
  const execs = useQuery({ queryKey: ['gmail-fin-exec'], queryFn: async () => {
    const { data, error } = await supabase.from('gmail_financeiro_execucoes').select('*').order('iniciado_em', { ascending: false }).limit(30);
    if (error) throw error;
    return data ?? [];
  } });
  const contadores = useQuery({ queryKey: ['gmail-fin-contadores'], queryFn: async () => {
    const consulta = async (filtroExtra?: (q: any) => any) => {
      let q = supabase.from('gmail_financeiro_documentos').select('id', { count: 'exact', head: true });
      if (filtroExtra) q = filtroExtra(q);
      return (await q).count ?? 0;
    };
    const [total, links, duplicidades, pendencias] = await Promise.all([
      consulta(), consulta((q) => q.eq('origem', 'link')), consulta((q) => q.eq('status', 'duplicado')),
      consulta((q) => q.in('status', ['conferencia_manual', 'sem_unidade', 'possivel_vinculo', 'ilegivel', 'erro'])),
    ]);
    return { total, links, duplicidades, pendencias };
  } });
  const contas = useQuery({ queryKey: ['gmail-fin-contas'], queryFn: async () => (await chamar({ acao: 'contas' }))?.contas ?? [] });
  const [marcador, setMarcador] = useState<string | null>(null);
  const [limite, setLimite] = useState<string | null>(null);

  const atualizar = () => {
    for (const key of ['gmail-fin-cfg', 'gmail-fin-docs', 'gmail-fin-exec', 'gmail-fin-contadores', 'gmail-fin-contas']) qc.invalidateQueries({ queryKey: [key] });
  };
  const acao = async (nome: string, body: Record<string, unknown>) => {
    setBusy(nome);
    try {
      const r = await chamar(body);
      if (r?.erro || r?.ok === false) toast({ title: 'Não deu certo', description: r.erro, variant: 'destructive' });
      else toast({ title: nome.startsWith('testar') ? `Conectado: ${r.email}` : nome.startsWith('sincronizar') ? `Teste concluído: ${r.emails_encontrados} e-mails encontrados e ${r.documentos} documentos` : 'Salvo' });
      atualizar();
    } catch (e: any) { toast({ title: 'Erro', description: e.message, variant: 'destructive' }); }
    setBusy(null);
  };

  const lista = (docs.data as any[]) ?? [];
  const visiveis = filtro ? lista.filter((d) => d.status === filtro) : lista;
  const c = cfg.data;
  const ultima = (execs.data as any[])?.[0];
  const ia = ((execs.data as any[]) ?? []).reduce((s, e) => s + (e.chamadas_ia ?? 0), 0);
  const erros = ((execs.data as any[]) ?? []).filter((e) => e.erro);
  const relDiario = relatorioDiario(lista, (execs.data as any[]) ?? []).slice(0, 7);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex flex-wrap items-center gap-2 text-base"><Mail className="w-4 h-4" /> Gmail Financeiro <Badge variant="secondary">{c?.ativo ? 'Operação assistida · 72h' : 'Homologação · dry-run'}</Badge></CardTitle>
          <p className="text-sm text-muted-foreground">Somente Setúbal. Lê documentos e simula o lançamento; não cria contas, não altera e-mails e não envia Telegram.</p>
        </CardHeader>
        <CardContent className="space-y-4">
          {cfg.isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : cfg.isError ? <p className="text-sm text-destructive">Não foi possível carregar a configuração.</p> : !c ? <p className="text-sm">Sem configuração.</p> : (
            <>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
                <div><span className="text-muted-foreground">Conta Gmail conectada</span><div className="font-medium break-all">{c.email_conta ?? 'Ainda não verificada'}</div></div>
                <div><span className="text-muted-foreground">Unidade autorizada</span><div className="font-medium">{c.unidades?.nome}</div></div>
                <div><span className="text-muted-foreground">Status da autenticação</span><div><Badge variant={c.autenticacao_status === 'conectada' ? 'default' : 'secondary'}>{c.autenticacao_status === 'conectada' ? 'Conectada' : c.autenticacao_status === 'falha' ? 'Falha na conexão' : 'Não verificada'}</Badge></div></div>
                <div><span className="text-muted-foreground">Modo atual</span><div className="font-medium">Homologação — sem lançamentos</div></div>
                <div><span className="text-muted-foreground">Última execução</span><div className="font-medium">{dt(ultima?.iniciado_em ?? c.ultima_sync_em)}</div></div>
                <div><span className="text-muted-foreground">Próxima execução</span><div className="font-medium">{proximaExecucao(c.horarios ?? [], !!c.ativo)}</div></div>
                {c.operacao_assistida_iniciada_em && <div><span className="text-muted-foreground">Janela assistida</span><div className="font-medium">{dt(c.operacao_assistida_iniciada_em)} até {dt(c.operacao_assistida_ate)}</div></div>}
              </div>
              <IndicadoresConta documentos={documentosDaConta(lista, 'financeiro')} execucoes={execucoesDaConta((execs.data as any[]) ?? [], 'financeiro')} />
              {c.checkpoint_ativa && <div className="border p-3 text-sm flex gap-2"><RefreshCw className="w-4 h-4 mt-0.5" /><span>Há uma sincronização parcial. A próxima execução retomará o checkpoint salvo, sem reiniciar a lista.</span></div>}
              <div className="grid lg:grid-cols-3 gap-3 items-end">
                <div className="space-y-1"><Label htmlFor="gm-marc">Marcador monitorado (opcional)</Label>
                  <div className="flex gap-2"><Input id="gm-marc" value={marcador ?? c.marcador ?? ''} onChange={(e) => setMarcador(e.target.value)} placeholder="EVO/Contas a Pagar" />
                    <Button variant="outline" disabled={!!busy} onClick={() => acao('salvar', { acao: 'salvar', marcador: marcador ?? c.marcador })}>Salvar</Button></div>
                </div>
                <div className="space-y-1"><Label htmlFor="gm-limite">Limite de e-mails por execução</Label>
                  <div className="flex gap-2"><Input id="gm-limite" type="number" min={1} max={2000} value={limite ?? c.limite_emails ?? 250} onChange={(e) => setLimite(e.target.value)} />
                    <Button variant="outline" disabled={!!busy} onClick={() => acao('salvar', { acao: 'salvar', limite_emails: Number(limite ?? c.limite_emails) })}>Salvar</Button></div>
                </div>
                <div className="flex items-center gap-3 pb-2">
                  <Switch id="gm-ativo" checked={!!c.ativo} disabled={!!busy} onCheckedChange={(v) => acao('salvar', { acao: 'salvar', ativo: v })} />
                  <Label htmlFor="gm-ativo">Leitura automática do Gmail</Label>
                </div>
              </div>
              <div className="flex flex-wrap gap-5 text-sm border-t pt-3">
                <div className="flex items-center gap-2"><Switch id="gm-contas" checked={!!c.criar_contas} disabled /><Label htmlFor="gm-contas">Criação de contas pendentes</Label></div>
                <div className="flex items-center gap-2"><Switch id="gm-telegram" checked={!!c.notificar_telegram} disabled /><Label htmlFor="gm-telegram">Notificações no Telegram</Label></div>
                <Badge variant="outline">{c.ativo ? `Somente leitura até ${dt(c.operacao_assistida_ate)}` : c.operacao_assistida_ate ? 'Período assistido encerrado ou pausado' : 'Pronta para operação assistida de 72h'}</Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                <div className="flex items-center gap-2"><Label htmlFor="gm-dias">Últimos dias</Label><Input id="gm-dias" className="w-20" type="number" min={1} max={30} value={dias} onChange={(e) => setDias(e.target.value)} /></div>
                <Button variant="outline" disabled={!!busy} onClick={() => acao('testar', { acao: 'testar' })}>{busy === 'testar' ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlugZap className="w-4 h-4" />} Testar conexão</Button>
                <Button disabled={!!busy || !Number.isInteger(Number(dias)) || Number(dias) < 1 || Number(dias) > 30} onClick={() => acao('sincronizar', { acao: 'sincronizar', dias: Number(dias) })}>{busy === 'sincronizar' ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Executar teste de sincronização</Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {((contas.data as any[]) ?? []).map((ct: any) => (
        <Card key={ct.chave}>
          <CardHeader className="pb-2">
            <CardTitle className="flex flex-wrap items-center gap-2 text-base"><Mail className="w-4 h-4" /> Segunda conta · {ct.email_esperado} <Badge variant="secondary">{ct.ativo_rotina ? 'Na rotina automática' : 'Fora da rotina · homologação'}</Badge></CardTitle>
            <p className="text-sm text-muted-foreground">Lê somente o marcador <b>{ct.marcador_obrigatorio}</b>, apenas leitura. Mesmas regras, duplicidades e painel da conta financeiro.</p>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="grid sm:grid-cols-3 gap-3">
              <div><span className="text-muted-foreground">Autenticação</span><div><Badge variant={ct.autenticacao_status === 'conectada' ? 'default' : 'secondary'}>{ct.autenticacao_status === 'conectada' ? 'Conectada' : ct.autenticacao_status === 'conta_divergente' ? 'Conta diferente da autorizada' : 'Não verificada'}</Badge></div></div>
              <div><span className="text-muted-foreground">Última verificação</span><div className="font-medium">{dt(ct.autenticacao_verificada_em)}</div></div>
              <div><span className="text-muted-foreground">Última sincronização completa</span><div className="font-medium">{dt(ct.ultima_sync_em)}</div></div>
              <div><span className="text-muted-foreground">Próxima sincronização</span><div className="font-medium">{proximaExecucao(c?.horarios ?? [], !!c?.ativo && !!ct.ativo_rotina)}</div></div>
            </div>
            <IndicadoresConta documentos={documentosDaConta(lista, ct.chave)} execucoes={execucoesDaConta((execs.data as any[]) ?? [], ct.chave)} />
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" disabled={!!busy} onClick={() => acao(`testar-${ct.chave}`, { acao: 'testar', conta: ct.chave })}>{busy === `testar-${ct.chave}` ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlugZap className="w-4 h-4" />} Testar conexão e marcador</Button>
              <Button disabled={!!busy || !Number.isInteger(Number(dias)) || Number(dias) < 1 || Number(dias) > 30} onClick={() => acao(`sincronizar-${ct.chave}`, { acao: 'sincronizar', conta: ct.chave, dias: Number(dias) })}>{busy === `sincronizar-${ct.chave}` ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Teste de sincronização ({dias} dias)</Button>
            </div>
          </CardContent>
        </Card>
      ))}

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {[
          ['', 'E-mails encontrados', ultima?.emails_encontrados ?? 0], ['docs', 'Documentos', contadores.data?.total ?? 0],
          ['link', 'Por link', contadores.data?.links ?? 0], ['duplicado', 'Duplicidades', contadores.data?.duplicidades ?? 0],
          ['pendencia', 'Pendências', contadores.data?.pendencias ?? 0], ['ia', 'Leituras IA', ia],
          ['erro', 'Falhas', erros.length], ['paginas', 'Páginas na última', ultima?.paginas ?? 0],
        ].map(([k, l, n]) => (
          <Button key={l as string} variant="outline" disabled={['ia', 'erro', 'paginas', 'link', 'docs', 'pendencia'].includes(k as string)} onClick={() => setFiltro(k as string)} className={`h-auto block whitespace-normal p-2 text-left ${filtro === k && k !== 'ia' ? 'border-primary' : ''}`}>
            <div className="text-xs text-muted-foreground">{l}</div><div className="text-lg font-semibold">{n as number}</div>
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Consolidado das contas monitoradas</CardTitle><p className="text-sm text-muted-foreground">Totais das execuções e dos documentos carregados neste painel.</p></CardHeader>
        <CardContent><IndicadoresConta documentos={lista} execucoes={(execs.data as any[]) ?? []} /></CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Acompanhamento diário</CardTitle><p className="text-sm text-muted-foreground">Somente prévias: nenhuma conta é criada e nenhum aviso é enviado.</p></CardHeader>
        <CardContent className="overflow-x-auto">
          {relDiario.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma execução registrada ainda.</p> : (
            <table className="w-full text-sm">
              <thead><tr className="text-left text-muted-foreground">{['Dia', 'E-mails', 'Documentos', 'Boletos', 'Notas', 'Obrigações simuladas', 'Valor único', 'Duplicidades', 'Pendências', 'Erros', 'Leituras IA'].map((h) => <th key={h} className="p-2 whitespace-nowrap">{h}</th>)}</tr></thead>
              <tbody>{relDiario.map((r) => (
                <tr key={r.dia} className="border-t">
                  <td className="p-2 whitespace-nowrap">{r.dia.split('-').reverse().join('/')}</td>
                  <td className="p-2">{r.emails}</td><td className="p-2">{r.documentos}</td><td className="p-2">{r.boletos}</td><td className="p-2">{r.notas}</td>
                  <td className="p-2">{r.obrigacoes}</td><td className="p-2 whitespace-nowrap">{brl(r.valorUnico)}</td><td className="p-2">{r.duplicidades}</td>
                  <td className="p-2">{r.pendencias}</td><td className="p-2">{r.erros}</td><td className="p-2">{r.ia}</td>
                </tr>))}</tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Documentos lidos {filtro && <Badge variant="outline">{STATUS[filtro]}</Badge>}</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          {docs.isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : docs.isError ? <p className="text-sm text-destructive">Não foi possível carregar os documentos.</p> : visiveis.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum documento neste filtro. Execute um teste de sincronização.</p> : (
            <table className="w-full text-sm">
              <thead><tr className="text-left text-muted-foreground"><th className="p-2">Recebido</th><th className="p-2">Remetente / assunto</th><th className="p-2">Origem</th><th className="p-2">Fornecedor</th><th className="p-2">Valor</th><th className="p-2">Vencimento</th><th className="p-2">Resultado</th><th className="p-2"></th></tr></thead>
              <tbody>{visiveis.map((d: any) => (
                <tr key={d.id} className="border-t align-top">
                  <td className="p-2 whitespace-nowrap">{dt(d.recebido_em)}</td>
                  <td className="p-2 max-w-[240px]"><div className="truncate">{d.remetente}</div><div className="truncate text-muted-foreground">{d.assunto}</div><div className="text-xs text-muted-foreground truncate">{d.nome_arquivo}</div><Badge variant="outline" className="mt-1 text-[10px]">{d.conta_origem === 'pessoal' ? 'Conta pessoal' : 'Conta financeiro'}</Badge></td>
                  <td className="p-2">{d.origem === 'link' ? <Badge variant="outline"><Link2 className="w-3 h-3" /> Link</Badge> : <Badge variant="outline">Anexo</Badge>}</td>
                  <td className="p-2">{d.dados?.fornecedor ?? '—'}</td>
                  <td className="p-2 whitespace-nowrap">{brl(d.dados?.valor)}</td>
                  <td className="p-2 whitespace-nowrap">{d.dados?.data_vencimento ? d.dados.data_vencimento.split('-').reverse().join('/') : '—'}</td>
                  <td className="p-2 min-w-[180px]"><Badge variant={d.status === 'simulado' ? 'default' : 'secondary'}>{STATUS[d.status] ?? d.status}</Badge><div className="text-xs text-muted-foreground mt-1">{d.motivo}</div></td>
                  <td className="p-2 space-y-2"><Button variant="outline" size="sm" onClick={() => setSelecionado(d)}>Conferir documento</Button><a className="block text-primary underline text-xs" href={d.link_email} target="_blank" rel="noreferrer">Abrir e-mail</a></td>
                </tr>))}</tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Histórico de execuções e erros</CardTitle></CardHeader>
        <CardContent className="text-sm space-y-2">
          {execs.isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : execs.isError ? <p className="text-destructive">Não foi possível carregar o histórico.</p> : ((execs.data as any[]) ?? []).length === 0 ? <p className="text-muted-foreground">Nenhuma execução ainda.</p> : (execs.data as any[]).map((e) => (
            <div key={e.id} className="border-t pt-2 space-y-1">
              <div className="flex flex-wrap items-center gap-2"><span>{dt(e.iniciado_em)}</span><Badge variant={e.status === 'ok' ? 'default' : e.status === 'erro' ? 'destructive' : 'secondary'}>{e.status}</Badge><span className="text-muted-foreground">{e.conta_origem === 'pessoal' ? 'Conta pessoal' : 'Conta financeiro'} · {e.origem} · {e.emails_encontrados ?? e.emails} e-mails · {e.documentos} docs · {e.documentos_link ?? 0} links · {e.chamadas_ia} IA · {Math.round((e.duracao_ms ?? 0) / 1000)}s</span></div>
              {e.erro && <div className="flex gap-1 text-destructive text-xs"><AlertTriangle className="w-3 h-3 mt-0.5" />{e.erro}</div>}
            </div>
          ))}
        </CardContent>
      </Card>
      {selecionado && <GmailDocumentoDialog key={selecionado.id} documento={selecionado} fechar={() => setSelecionado(null)} atualizado={atualizar} />}
    </div>
  );
}
