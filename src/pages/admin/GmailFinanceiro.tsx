import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Mail, RefreshCw, PlugZap } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';

const STATUS: Record<string, string> = {
  simulado: 'Seria lançado', duplicado: 'Duplicidade bloqueada', possivel_vinculo: 'Possível mesma obrigação',
  outra_unidade: 'Outra unidade', sem_unidade: 'Sem identificação fiscal', comprovante: 'Comprovante',
  ilegivel: 'Ilegível', sem_anexo: 'Sem anexo / link', erro: 'Falha',
};
const brl = (v: any) => (typeof v === 'number' ? v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '—');
const dt = (d: any) => (d ? new Date(d).toLocaleString('pt-BR', { timeZone: 'America/Recife' }) : '—');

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
  const cfg = useQuery({ queryKey: ['gmail-fin-cfg'], queryFn: async () => (await supabase.from('gmail_financeiro_config').select('*, unidades(nome)').eq('id', 1).maybeSingle()).data as any });
  const docs = useQuery({ queryKey: ['gmail-fin-docs'], queryFn: async () => (await supabase.from('gmail_financeiro_documentos').select('*').order('recebido_em', { ascending: false }).limit(200)).data ?? [] });
  const execs = useQuery({ queryKey: ['gmail-fin-exec'], queryFn: async () => (await supabase.from('gmail_financeiro_execucoes').select('*').order('iniciado_em', { ascending: false }).limit(10)).data ?? [] });
  const [marcador, setMarcador] = useState<string | null>(null);

  const acao = async (nome: string, body: Record<string, unknown>) => {
    setBusy(nome);
    try {
      const r = await chamar(body);
      if (r?.erro || r?.ok === false) toast({ title: 'Não deu certo', description: r.erro, variant: 'destructive' });
      else toast({ title: nome === 'testar' ? `Conectado: ${r.email}` : nome === 'sincronizar' ? `Lidos ${r.emails} e-mails, ${r.documentos} documentos (teste)` : 'Salvo' });
      qc.invalidateQueries({ queryKey: ['gmail-fin-cfg'] }); qc.invalidateQueries({ queryKey: ['gmail-fin-docs'] }); qc.invalidateQueries({ queryKey: ['gmail-fin-exec'] });
    } catch (e: any) { toast({ title: 'Erro', description: e.message, variant: 'destructive' }); }
    setBusy(null);
  };

  const lista = (docs.data as any[]) ?? [];
  const cont = (s: string) => lista.filter((d) => d.status === s).length;
  const ia = ((execs.data as any[]) ?? []).reduce((s, e) => s + (e.chamadas_ia ?? 0), 0);
  const visiveis = filtro ? lista.filter((d) => d.status === filtro) : lista;
  const c = cfg.data;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base"><Mail className="w-4 h-4" /> Gmail Financeiro <Badge variant="secondary">Modo de teste</Badge></CardTitle>
          <p className="text-sm text-muted-foreground">Lê boletos e notas recebidos por e-mail e mostra o que seria lançado. Nesta fase nenhuma conta é criada e nenhum aviso vai ao Telegram.</p>
        </CardHeader>
        <CardContent className="space-y-4">
          {cfg.isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : !c ? <p className="text-sm">Sem configuração.</p> : (
            <>
              <div className="grid sm:grid-cols-3 gap-3 text-sm">
                <div><span className="text-muted-foreground">Unidade autorizada</span><div className="font-medium">{c.unidades?.nome}</div></div>
                <div><span className="text-muted-foreground">Horários (Recife)</span><div className="font-medium">{(c.horarios ?? []).join(' · ')}</div></div>
                <div><span className="text-muted-foreground">Última sincronização</span><div className="font-medium">{dt(c.ultima_sync_em)}</div></div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1"><Label htmlFor="gm-marc">Marcador monitorado (opcional)</Label>
                  <div className="flex gap-2"><Input id="gm-marc" value={marcador ?? c.marcador ?? ''} onChange={(e) => setMarcador(e.target.value)} placeholder="EVO/Contas a Pagar" />
                    <Button variant="outline" disabled={!!busy} onClick={() => acao('salvar', { acao: 'salvar', marcador: marcador ?? c.marcador })}>Salvar</Button></div>
                  <p className="text-xs text-muted-foreground">Sem marcador, usa a busca por palavras como boleto, fatura e nota fiscal com anexo.</p>
                </div>
                <div className="flex items-center gap-3">
                  <Switch id="gm-ativo" checked={!!c.ativo} disabled={!!busy} onCheckedChange={(v) => acao('salvar', { acao: 'salvar', ativo: v })} />
                  <Label htmlFor="gm-ativo">Leitura automática nos horários (continua só em teste)</Label>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" disabled={!!busy} onClick={() => acao('testar', { acao: 'testar' })}>{busy === 'testar' ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlugZap className="w-4 h-4" />} Testar conexão</Button>
                <Button disabled={!!busy} onClick={() => acao('sincronizar', { acao: 'sincronizar', dias: 7 })}>{busy === 'sincronizar' ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Ler últimos 7 dias</Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {[['', 'Documentos', lista.length], ['simulado', 'Seriam lançados', cont('simulado')], ['duplicado', 'Duplicidades', cont('duplicado')], ['possivel_vinculo', 'Possível vínculo', cont('possivel_vinculo')], ['outra_unidade', 'Outras unidades', cont('outra_unidade')], ['sem_unidade', 'Sem CNPJ', cont('sem_unidade')], ['erro', 'Falhas', cont('erro')], ['ia', 'Leituras IA', ia]].map(([k, l, n]) => (
          <button key={l as string} type="button" disabled={k === 'ia'} onClick={() => setFiltro(k as string)} className={`border bg-card p-2 text-left ${filtro === k && k !== 'ia' ? 'border-primary' : ''}`}>
            <div className="text-xs text-muted-foreground">{l}</div><div className="text-lg font-semibold">{n as number}</div>
          </button>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Documentos lidos {filtro && <Badge variant="outline">{STATUS[filtro]}</Badge>}</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          {docs.isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : visiveis.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum documento ainda. Use "Ler últimos 7 dias".</p> : (
            <table className="w-full text-sm">
              <thead><tr className="text-left text-muted-foreground"><th className="p-2">Recebido</th><th className="p-2">Remetente / assunto</th><th className="p-2">Fornecedor</th><th className="p-2">Valor</th><th className="p-2">Vencimento</th><th className="p-2">Resultado</th><th className="p-2"></th></tr></thead>
              <tbody>{visiveis.map((d: any) => (
                <tr key={d.id} className="border-t align-top">
                  <td className="p-2 whitespace-nowrap">{dt(d.recebido_em)}</td>
                  <td className="p-2 max-w-[260px]"><div className="truncate">{d.remetente}</div><div className="truncate text-muted-foreground">{d.assunto}</div><div className="text-xs text-muted-foreground truncate">{d.nome_arquivo}</div></td>
                  <td className="p-2">{d.dados?.fornecedor ?? '—'}</td>
                  <td className="p-2 whitespace-nowrap">{brl(d.dados?.valor)}</td>
                  <td className="p-2 whitespace-nowrap">{d.dados?.data_vencimento ? d.dados.data_vencimento.split('-').reverse().join('/') : '—'}</td>
                  <td className="p-2"><Badge variant={d.status === 'simulado' ? 'default' : 'secondary'}>{STATUS[d.status] ?? d.status}</Badge><div className="text-xs text-muted-foreground mt-1">{d.motivo}</div></td>
                  <td className="p-2"><a className="text-primary underline text-xs" href={d.link_email} target="_blank" rel="noreferrer">Abrir e-mail</a></td>
                </tr>))}</tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Histórico de sincronizações</CardTitle></CardHeader>
        <CardContent className="text-sm space-y-1">
          {((execs.data as any[]) ?? []).length === 0 ? <p className="text-muted-foreground">Nenhuma ainda.</p> : (execs.data as any[]).map((e) => (
            <div key={e.id} className="flex flex-wrap gap-2 border-t pt-1"><span>{dt(e.iniciado_em)}</span><Badge variant={e.status === 'ok' ? 'default' : 'destructive'}>{e.status}</Badge><span className="text-muted-foreground">{e.origem} · {e.emails} e-mails · {e.documentos} docs · {e.chamadas_ia} IA</span>{e.erro && <span className="text-destructive text-xs">{e.erro}</span>}</div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
