import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Loader2, LogOut, RefreshCw, ShieldCheck, ShieldOff, ShieldAlert } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { chamarSegurancaTermo, ErroSegurancaTermo, gerarCsvAceites } from '@/lib/segurancaTermo';

interface UsuarioPainel {
  user_id: string; nome: string | null; email: string | null; papel: string | null; unidades: string[];
  situacao: 'aceito' | 'pendente' | 'revogado' | 'dispensado' | 'isento'; aceito_em: string | null; versao_aceita: number | null;
  acesso: 'liberado' | 'revogado';
}
interface UnidadePainel { id: string; nome: string; ativo: boolean; alvo: boolean; acesso: 'liberado' | 'revogado' }
interface VersaoPainel { id: string; versao: number; titulo: string; conteudo: string; conteudo_hash: string; unidades_alvo: string[]; ativo: boolean; publicado_em: string }
const ROTULOS_DETALHE: Record<string, string> = { alvo: 'alvo', acao: 'ação', versao: 'versão', unidades_exigidas: 'unidades', registros: 'registros', escopo: 'tipo', motivo: 'motivo', rota: 'página' };

interface EventoPainel { id: string; tipo: string; severidade: string; origem: string; user_id: string | null; email: string | null; detalhes: Record<string, unknown>; ip: string | null; criado_em: string }
interface ControlePainel { id: string; escopo: string; alvo_user_id: string | null; alvo_unidade_id: string | null; acao: string; motivo: string | null; criado_por: string; criado_em: string }
interface AvisoTelegram {
  id: string; tipo: 'aceite' | 'unidade_completa' | 'recusa' | 'ativacao' | 'alerta'; aceite_id: string | null; unidade_id: string | null; status: string;
  tentativas: number; ultimo_erro: string | null; enviado_em: string | null; proxima_tentativa_em: string; criado_em: string;
}
interface Painel {
  modo: string; termo_ativo_id: string | null; versoes: VersaoPainel[]; unidades: UnidadePainel[]; usuarios: UsuarioPainel[];
  eventos: EventoPainel[]; controles: ControlePainel[]; total_aceites: number; avisos_telegram?: AvisoTelegram[];
}
interface SimulacaoSessoes {
  modo: string; unidades: Array<{ id: string; nome: string; usuarios: number; tambem_em_outras: number }>;
  total_usuarios: number; usuarios_tambem_em_outras_unidades: number; usuarios_com_sessao_aberta: number; sessoes: number;
  ja_executado?: boolean; pode_executar?: boolean; sessoes_encerradas?: number;
}
const STATUS_AVISO: Record<string, string> = {
  pendente: 'Na fila', enviando: 'Enviando', enviado: 'Enviado', falhou: 'Falhou (vai tentar de novo)',
  incerto: 'Sem confirmação (confira no Telegram)', sem_destino: 'Sem destino',
};

const fmt = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Recife', dateStyle: 'short', timeStyle: 'medium' });
const dataHora = (iso: string | null) => (iso ? fmt.format(new Date(iso)) : '—');

const NOMES_EVENTO: Record<string, string> = {
  termo_aceito: 'Aceite do termo',
  termo_recusado: 'Saiu sem aceitar',
  violacao_permissao: 'Tentativa de abrir o painel de segurança',
  rota_nao_autorizada: 'Acesso negado a uma página',
  exportacao_dados: 'Exportação de dados',
  padrao_extracao_anormal: 'Exportações acima do normal',
  acesso_suspenso: 'Conta suspensa tentou acessar',
  acesso_revogado: 'Acesso revogado',
  acesso_liberado: 'Acesso liberado',
  exportacao_registros_aceite: 'Exportação dos registros de aceite',
  sessoes_encerradas: 'Encerramento coletivo das sessões',
  tentativa_contornar_aviso: 'Tentativa de contornar o aviso',
  aviso_ativado: 'Aviso ativado para todos',
};
const TIPOS_AVISO: Record<string, string> = { aceite: 'Novo aceite', recusa: 'Termo recusado', ativacao: 'Ativação do aviso', alerta: 'Alerta de segurança' };
const MODOS: Record<string, string> = { desligado: 'Desligado', teste: 'Em teste', ativo: 'Ativo' };
const PAPEIS: Record<string, string> = { admin: 'Administrador', gerente: 'Gerente', coordenador: 'Coordenador', moderator: 'Recepção', user: 'Comercial' };

function SituacaoBadge({ s }: { s: UsuarioPainel['situacao'] }) {
  if (s === 'aceito') return <Badge className="bg-primary/15 text-primary hover:bg-primary/15">Aceito</Badge>;
  if (s === 'revogado') return <Badge variant="destructive">Revogado</Badge>;
  if (s === 'dispensado') return <Badge variant="secondary">Administrador geral</Badge>;
  if (s === 'isento') return <Badge variant="secondary">Isento do aceite</Badge>;
  return <Badge variant="outline">Pendente</Badge>;
}

interface PedidoConfirmacao { escopo: 'usuario' | 'unidade'; alvo: string; nome: string; acao: 'revogar' | 'liberar' }

export default function SegurancaPropriedade() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [busca, setBusca] = useState('');
  const [pedido, setPedido] = useState<PedidoConfirmacao | null>(null);
  const [motivo, setMotivo] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [exportando, setExportando] = useState(false);
  const [pedindoEncerrar, setPedindoEncerrar] = useState(false);
  const [confirmacaoTexto, setConfirmacaoTexto] = useState('');
  const [encerrando, setEncerrando] = useState(false);

  const chave = ['seguranca-propriedade-painel', user?.id ?? null];
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: chave,
    enabled: !!user,
    staleTime: 30_000,
    retry: (n, e) => !(e instanceof ErroSegurancaTermo && e.status === 403) && n < 2,
    queryFn: () => chamarSegurancaTermo<Painel>('painel'),
  });

  const chaveSessoes = ['seguranca-propriedade-sessoes', user?.id ?? null];
  const { data: simulacao } = useQuery({
    queryKey: chaveSessoes,
    enabled: !!user && !!data,
    staleTime: 30_000,
    queryFn: () => chamarSegurancaTermo<SimulacaoSessoes>('sessoes', { simular: true }),
  });
  const encerramentoFeito = useMemo(
    () => (data?.eventos || []).find((e) => e.tipo === 'sessoes_encerradas' && e.detalhes?.operacao === 'encerramento_coletivo'),
    [data],
  );

  const encerrarSessoes = async () => {
    setEncerrando(true);
    try {
      const r = await chamarSegurancaTermo<{ ja_ativo?: boolean; reativado?: boolean; encerramento?: SimulacaoSessoes }>('ativar');
      const enc = r.encerramento;
      toast({
        title: r.ja_ativo ? 'O aviso já estava ativo' : 'Aviso ativado',
        description: enc ? `${enc.total_usuarios} pessoas desconectadas, ${enc.sessoes_encerradas ?? 0} sessões encerradas.` : 'As sessões não foram encerradas de novo.',
      });
      setPedindoEncerrar(false);
      setConfirmacaoTexto('');
      await queryClient.invalidateQueries({ queryKey: chave });
      await queryClient.invalidateQueries({ queryKey: chaveSessoes });
    } catch (e) {
      const c = e instanceof ErroSegurancaTermo ? e.codigo : '';
      toast({
        title: 'Não foi possível ativar',
        description: c === 'ja_executado' ? 'O encerramento coletivo já foi feito.' : 'Tente de novo.',
        variant: 'destructive',
      });
    } finally {
      setEncerrando(false);
    }
  };

  const nomeUnidade = useMemo(() => new Map((data?.unidades || []).map((u) => [u.id, u.nome])), [data]);
  const nomeUsuario = useMemo(() => new Map((data?.usuarios || []).map((u) => [u.user_id, u.nome || u.email || u.user_id])), [data]);
  const usuariosFiltrados = useMemo(() => {
    const t = busca.trim().toLowerCase();
    const lista = data?.usuarios || [];
    if (!t) return lista;
    return lista.filter((u) => `${u.nome || ''} ${u.email || ''}`.toLowerCase().includes(t));
  }, [data, busca]);

  const contagem = useMemo(() => {
    const l = data?.usuarios || [];
    return {
      aceitos: l.filter((u) => u.situacao === 'aceito').length,
      pendentes: l.filter((u) => u.situacao === 'pendente').length,
      revogados: l.filter((u) => u.situacao === 'revogado').length + (data?.unidades || []).filter((u) => u.acesso === 'revogado').length,
    };
  }, [data]);

  const confirmarControle = async () => {
    if (!pedido) return;
    setSalvando(true);
    try {
      await chamarSegurancaTermo('controle', { escopo: pedido.escopo, alvo: pedido.alvo, acao_controle: pedido.acao, motivo });
      toast({ title: pedido.acao === 'revogar' ? 'Acesso revogado' : 'Acesso liberado', description: pedido.nome });
      setPedido(null);
      setMotivo('');
      await queryClient.invalidateQueries({ queryKey: chave });
    } catch (e) {
      toast({ title: 'Não foi possível salvar', description: e instanceof ErroSegurancaTermo && e.codigo === 'nao_pode_revogar_a_propria_conta' ? 'Você não pode revogar a própria conta.' : 'Tente de novo.', variant: 'destructive' });
    } finally {
      setSalvando(false);
    }
  };

  const exportarCsv = async () => {
    setExportando(true);
    try {
      const { registros } = await chamarSegurancaTermo<{ registros: Array<Record<string, unknown>> }>('exportar');
      const csv = gerarCsvAceites(registros, (iso) => fmt.format(new Date(iso)));
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `aceites_propriedade_intelectual_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: registros.length === 1 ? '1 registro exportado' : `${registros.length} registros exportados` });
    } catch {
      toast({ title: 'Não foi possível exportar', variant: 'destructive' });
    } finally {
      setExportando(false);
    }
  };

  const negado = error instanceof ErroSegurancaTermo && error.status === 403;

  return (
    <Layout>
      <div className="space-y-6 p-4 sm:p-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
              <ShieldCheck className="h-6 w-6 text-primary" /> Segurança e Propriedade Intelectual
            </h1>
            <p className="text-sm text-muted-foreground">Aceites do aviso legal, controle de acesso e eventos de segurança.</p>
          </div>
          {!negado && (
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
                <RefreshCw className={`mr-2 h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} /> Atualizar
              </Button>
              <Button onClick={exportarCsv} disabled={exportando || !data}>
                {exportando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />} Exportar CSV
              </Button>
            </div>
          )}
        </div>

        {negado ? (
          <Card><CardContent className="py-10 text-center text-muted-foreground">Esta área é exclusiva do administrador geral.</CardContent></Card>
        ) : isLoading || !data ? (
          error ? (
            <Card><CardContent className="py-10 text-center text-muted-foreground">Não foi possível carregar agora. Tente atualizar.</CardContent></Card>
          ) : (
            <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
          )
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Card><CardHeader className="pb-2"><CardDescription>Aceitaram</CardDescription><CardTitle className="text-3xl">{contagem.aceitos}</CardTitle></CardHeader></Card>
              <Card><CardHeader className="pb-2"><CardDescription>Aceite pendente</CardDescription><CardTitle className="text-3xl">{contagem.pendentes}</CardTitle></CardHeader></Card>
              <Card><CardHeader className="pb-2"><CardDescription>Acessos revogados</CardDescription><CardTitle className="text-3xl">{contagem.revogados}</CardTitle></CardHeader></Card>
              <Card><CardHeader className="pb-2"><CardDescription>Situação do aviso</CardDescription><CardTitle className="text-xl">{MODOS[data.modo] || data.modo}</CardTitle></CardHeader></Card>
            </div>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base"><LogOut className="h-4 w-4" /> Encerramento das sessões</CardTitle>
                <CardDescription>
                  Desconecta, uma única vez, todas as pessoas ligadas às unidades do aviso, em todos os aparelhos. Sua sessão fica de fora; contas, senhas e permissões não mudam.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {simulacao ? (
                  <div className="flex flex-wrap gap-x-6 gap-y-1">
                    {simulacao.unidades.map((u) => (
                      <span key={u.id}><b>{u.nome}:</b> {u.usuarios} pessoas{u.tambem_em_outras ? ` (${u.tambem_em_outras} também em outra unidade)` : ''}</span>
                    ))}
                    <span><b>Total:</b> {simulacao.total_usuarios} pessoas · {simulacao.sessoes} sessões abertas agora</span>
                  </div>
                ) : <span className="text-muted-foreground">Calculando…</span>}
                {encerramentoFeito && (
                  <p className="text-muted-foreground">Encerramento feito em {dataHora(encerramentoFeito.criado_em)} por {encerramentoFeito.email || 'administrador geral'}. Ele não se repete.</p>
                )}
                {data.modo !== 'ativo' && (
                  <div className="flex flex-wrap items-center gap-3">
                    <Button variant="destructive" size="sm" onClick={() => setPedindoEncerrar(true)} disabled={!simulacao}>
                      <LogOut className="mr-2 h-4 w-4" /> {encerramentoFeito ? 'Ligar o aviso de novo' : 'Ativar aviso e encerrar sessões'}
                    </Button>
                    <span className="text-xs text-muted-foreground">Liga o aviso para Boa Viagem e Madalena{encerramentoFeito ? '' : ' e desconecta todos uma única vez'}.</span>
                  </div>
                )}
              </CardContent>
            </Card>

            <Tabs defaultValue="usuarios">
              <TabsList className="flex h-auto flex-wrap">
                <TabsTrigger value="usuarios">Usuários</TabsTrigger>
                <TabsTrigger value="unidades">Unidades</TabsTrigger>
                <TabsTrigger value="eventos">Eventos de segurança</TabsTrigger>
                <TabsTrigger value="versoes">Versões do termo</TabsTrigger>
                <TabsTrigger value="controles">Histórico de controles</TabsTrigger>
                <TabsTrigger value="telegram">Avisos no Telegram</TabsTrigger>
              </TabsList>

              <TabsContent value="usuarios" className="space-y-3">
                <Input placeholder="Buscar por nome ou e-mail" value={busca} onChange={(e) => setBusca(e.target.value)} className="max-w-sm" />
                <Card><CardContent className="overflow-x-auto p-0">
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead>Usuário</TableHead><TableHead>Unidades</TableHead><TableHead>Situação</TableHead>
                      <TableHead>Aceite</TableHead><TableHead className="text-right">Acesso</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {usuariosFiltrados.map((u) => (
                        <TableRow key={u.user_id}>
                          <TableCell>
                            <div className="font-medium">{u.nome || '—'}</div>
                            <div className="text-xs text-muted-foreground">{u.email}{u.papel ? ` · ${PAPEIS[u.papel] || u.papel}` : ''}</div>
                          </TableCell>
                          <TableCell className="text-xs">{u.unidades.map((id) => nomeUnidade.get(id) || id).join(', ')}</TableCell>
                          <TableCell><SituacaoBadge s={u.situacao} /></TableCell>
                          <TableCell className="whitespace-nowrap text-xs">{u.aceito_em ? `${dataHora(u.aceito_em)} · v${u.versao_aceita}` : '—'}</TableCell>
                          <TableCell className="text-right">
                            {u.situacao !== 'dispensado' && (u.acesso === 'revogado' ? (
                              <Button size="sm" variant="outline" onClick={() => setPedido({ escopo: 'usuario', alvo: u.user_id, nome: u.nome || u.email || '', acao: 'liberar' })}>
                                <ShieldCheck className="mr-1 h-4 w-4" /> Liberar
                              </Button>
                            ) : (
                              <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setPedido({ escopo: 'usuario', alvo: u.user_id, nome: u.nome || u.email || '', acao: 'revogar' })}>
                                <ShieldOff className="mr-1 h-4 w-4" /> Revogar
                              </Button>
                            ))}
                          </TableCell>
                        </TableRow>
                      ))}
                      {usuariosFiltrados.length === 0 && (
                        <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">Nenhum usuário encontrado.</TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent></Card>
              </TabsContent>

              <TabsContent value="unidades">
                <Card><CardContent className="overflow-x-auto p-0">
                  <Table>
                    <TableHeader><TableRow><TableHead>Unidade</TableHead><TableHead>Aviso obrigatório</TableHead><TableHead>Acesso</TableHead><TableHead className="text-right">Controle</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {data.unidades.map((u) => (
                        <TableRow key={u.id}>
                          <TableCell className="font-medium">{u.nome}</TableCell>
                          <TableCell>{u.alvo ? <Badge className="bg-primary/15 text-primary hover:bg-primary/15">Sim</Badge> : <span className="text-xs text-muted-foreground">Não</span>}</TableCell>
                          <TableCell>{u.acesso === 'revogado' ? <Badge variant="destructive">Revogado</Badge> : <Badge variant="secondary">Liberado</Badge>}</TableCell>
                          <TableCell className="text-right">
                            {u.acesso === 'revogado' ? (
                              <Button size="sm" variant="outline" onClick={() => setPedido({ escopo: 'unidade', alvo: u.id, nome: u.nome, acao: 'liberar' })}><ShieldCheck className="mr-1 h-4 w-4" /> Liberar</Button>
                            ) : (
                              <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setPedido({ escopo: 'unidade', alvo: u.id, nome: u.nome, acao: 'revogar' })}><ShieldOff className="mr-1 h-4 w-4" /> Revogar</Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent></Card>
              </TabsContent>

              <TabsContent value="eventos">
                <Card><CardContent className="overflow-x-auto p-0">
                  <Table>
                    <TableHeader><TableRow><TableHead>Quando</TableHead><TableHead>Evento</TableHead><TableHead>Conta</TableHead><TableHead>Detalhes</TableHead><TableHead>Origem</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {data.eventos.map((e) => (
                        <TableRow key={e.id}>
                          <TableCell className="whitespace-nowrap text-xs">{dataHora(e.criado_em)}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              {e.severidade !== 'info' && <ShieldAlert className="h-4 w-4 text-destructive" />}
                              <span className="text-sm">{NOMES_EVENTO[e.tipo] || e.tipo}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-xs">{e.email || (e.user_id ? nomeUsuario.get(e.user_id) : '—')}</TableCell>
                          <TableCell className="max-w-[280px] truncate text-xs text-muted-foreground">
                            {Object.entries(e.detalhes || {}).filter(([k]) => !['usuarios', 'termo_versao_id'].includes(k)).map(([k, v]) => {
                              if (Array.isArray(v)) return `${k}: ${v.map((x) => (x && typeof x === 'object' ? `${(x as { nome?: string }).nome} (${(x as { usuarios?: number }).usuarios})` : String(x))).join(', ')}`;
                              const valor = String(v);
                              const nome = k === 'alvo' ? nomeUsuario.get(valor) || nomeUnidade.get(valor) : undefined;
                              return `${(ROTULOS_DETALHE[k] || k).replace(/_/g, ' ')}: ${nome || valor}`;
                            }).join(' · ') || '—'}
                          </TableCell>
                          <TableCell className="text-xs">{e.origem === 'navegador' ? 'Informado pela tela' : 'Servidor'}{e.ip ? ` · ${e.ip}` : ''}</TableCell>
                        </TableRow>
                      ))}
                      {data.eventos.length === 0 && <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">Nenhum evento registrado.</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </CardContent></Card>
              </TabsContent>

              <TabsContent value="versoes" className="space-y-3">
                {data.versoes.map((v) => (
                  <Card key={v.id}>
                    <CardHeader>
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle className="text-base">Versão {v.versao}</CardTitle>
                        {v.ativo && <Badge className="bg-primary/15 text-primary hover:bg-primary/15">Em vigor</Badge>}
                      </div>
                      <CardDescription>
                        Publicada em {dataHora(v.publicado_em)} · Unidades: {v.unidades_alvo.map((id) => nomeUnidade.get(id) || id).join(', ')}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                      <p className="font-semibold">{v.titulo}</p>
                      {v.conteudo.split(/\n\s*\n/).map((p, i) => <p key={i} className="text-muted-foreground">{p}</p>)}
                      <p className="break-all pt-2 text-[11px] text-muted-foreground">Código de integridade: {v.conteudo_hash}</p>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              <TabsContent value="controles">
                <Card><CardContent className="overflow-x-auto p-0">
                  <Table>
                    <TableHeader><TableRow><TableHead>Quando</TableHead><TableHead>Ação</TableHead><TableHead>Alvo</TableHead><TableHead>Motivo</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {data.controles.map((c) => (
                        <TableRow key={c.id}>
                          <TableCell className="whitespace-nowrap text-xs">{dataHora(c.criado_em)}</TableCell>
                          <TableCell>{c.acao === 'revogar' ? <Badge variant="destructive">Revogou</Badge> : <Badge variant="secondary">Liberou</Badge>}</TableCell>
                          <TableCell className="text-sm">{c.escopo === 'unidade' ? `Unidade ${nomeUnidade.get(c.alvo_unidade_id || '') || ''}` : nomeUsuario.get(c.alvo_user_id || '') || c.alvo_user_id}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">{c.motivo || '—'}</TableCell>
                        </TableRow>
                      ))}
                      {data.controles.length === 0 && <TableRow><TableCell colSpan={4} className="py-8 text-center text-muted-foreground">Nenhum controle manual registrado.</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </CardContent></Card>
              </TabsContent>
              <TabsContent value="telegram">
                <Card><CardContent className="overflow-x-auto p-0">
                  <Table>
                    <TableHeader><TableRow><TableHead>Criado em</TableHead><TableHead>Aviso</TableHead><TableHead>Situação</TableHead><TableHead>Tentativas</TableHead><TableHead>Observação</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {(data.avisos_telegram || []).map((a) => (
                        <TableRow key={a.id}>
                          <TableCell className="whitespace-nowrap text-xs">{dataHora(a.criado_em)}</TableCell>
                          <TableCell className="text-sm">{a.tipo === 'unidade_completa' ? `Unidade completa · ${nomeUnidade.get(a.unidade_id || '') || ''}` : TIPOS_AVISO[a.tipo] || a.tipo}</TableCell>
                          <TableCell>
                            <Badge variant={a.status === 'enviado' ? 'secondary' : a.status === 'falhou' || a.status === 'incerto' ? 'destructive' : 'outline'}>
                              {STATUS_AVISO[a.status] || a.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs">{a.tentativas}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {a.status === 'enviado' ? `Enviado em ${dataHora(a.enviado_em)}` : a.ultimo_erro || (a.status === 'falhou' ? `Próxima tentativa ${dataHora(a.proxima_tentativa_em)}` : '—')}
                          </TableCell>
                        </TableRow>
                      ))}
                      {(data.avisos_telegram || []).length === 0 && <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">Nenhum aviso enviado ainda.</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </CardContent></Card>
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>

      <AlertDialog open={!!pedido} onOpenChange={(o) => { if (!o && !salvando) { setPedido(null); setMotivo(''); } }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{pedido?.acao === 'revogar' ? 'Revogar acesso' : 'Liberar acesso'}</AlertDialogTitle>
            <AlertDialogDescription>
              {pedido?.acao === 'revogar'
                ? pedido?.escopo === 'unidade'
                  ? `Ninguém, exceto o administrador geral, verá ou alterará os dados da unidade ${pedido?.nome}. As outras unidades continuam normais.`
                  : `${pedido?.nome} perde o acesso aos dados de todas as unidades até ser liberado.`
                : `O acesso de ${pedido?.nome} volta ao que era antes da revogação.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea placeholder="Motivo (opcional)" value={motivo} onChange={(e) => setMotivo(e.target.value.toUpperCase())} maxLength={500} />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={salvando}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); void confirmarControle(); }} disabled={salvando}
              className={pedido?.acao === 'revogar' ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90' : ''}>
              {salvando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={pedindoEncerrar} onOpenChange={(o) => { if (!o && !encerrando) { setPedindoEncerrar(false); setConfirmacaoTexto(''); } }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{encerramentoFeito ? 'Ligar o aviso de novo?' : 'Ativar o aviso e encerrar as sessões?'}</AlertDialogTitle>
            <AlertDialogDescription>
              {!encerramentoFeito && simulacao ? `${simulacao.total_usuarios} pessoas serão desconectadas de todos os aparelhos e terão de entrar de novo e aceitar o aviso. O encerramento só acontece uma vez. ` : ''}
              Digite ATIVAR para confirmar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input value={confirmacaoTexto} onChange={(e) => setConfirmacaoTexto(e.target.value.toUpperCase())} placeholder="ATIVAR" />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={encerrando}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); void encerrarSessoes(); }} disabled={encerrando || confirmacaoTexto !== 'ATIVAR'}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {encerrando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Ativar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
}
