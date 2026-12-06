import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { Activity, AlertTriangle, CheckCircle2, Loader2, Mail, MessageSquare, Send, Zap } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useCronJobs } from '@/hooks/useCronJobs';
import CronogramaAutomacoes from './CronogramaAutomacoes';
import WhatsAppComercial from './WhatsAppComercial';
import TelegramIntegracao from '@/pages/configuracoes/TelegramIntegracao';
import GmailFinanceiro from './GmailFinanceiro';
import EvoOsFinanceiro from './EvoOsFinanceiro';

const ABAS = ['visao', 'automacoes', 'canais'] as const;
type Aba = (typeof ABAS)[number];

const fmt = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Recife' }) : '—';

function Indicador({ titulo, valor, icone: Icone, tom }: { titulo: string; valor: React.ReactNode; icone: typeof Zap; tom?: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Icone className="w-3.5 h-3.5" />{titulo}</div>
        <div className={`mt-1 text-2xl font-bold ${tom ?? ''}`}>{valor}</div>
      </CardContent>
    </Card>
  );
}

function StatusCanal({ nome, estado, detalhe }: { nome: string; estado: 'ok' | 'erro' | 'sem_dados'; detalhe: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
      <div className="min-w-0">
        <div className="font-medium text-sm">{nome}</div>
        <div className="text-xs text-muted-foreground truncate">{detalhe}</div>
      </div>
      {estado === 'ok' ? <Badge>Conectado</Badge> : estado === 'erro' ? <Badge variant="destructive">Desconectado</Badge> : <Badge variant="outline">Sem verificação</Badge>}
    </div>
  );
}

function VisaoGeral() {
  const { jobs, isLoading: loadingJobs } = useCronJobs();
  // Mesmos endpoints das telas de canais; ambos devolvem o último estado guardado (sem forçar consulta externa).
  const zapi = useQuery({
    queryKey: ['central-automacoes', 'zapi-health'],
    queryFn: async () => { const { data, error } = await supabase.functions.invoke('zapi-health'); if (error) throw error; return data as any; },
    staleTime: 60_000,
  });
  const telegram = useQuery({
    queryKey: ['central-automacoes', 'telegram-health'],
    queryFn: async () => { const { data, error } = await supabase.functions.invoke('telegram-health', { body: { forcar: false } }); if (error) throw error; return data as any; },
    staleTime: 60_000,
  });
  const envios = useQuery({
    queryKey: ['central-automacoes', 'ultimos-envios'],
    queryFn: async () => {
      const desde = new Date(Date.now() - 86_400_000).toISOString();
      const [ultimos, falhasTg] = await Promise.all([
        supabase.from('whatsapp_envios_log').select('id, created_at, canal, funcao, sucesso, motivo_skip').in('canal', ['comercial', 'telegram']).order('created_at', { ascending: false }).limit(10),
        supabase.from('telegram_message_logs').select('id', { count: 'exact', head: true }).eq('status', 'erro').gte('created_at', desde),
      ]);
      if (ultimos.error) throw ultimos.error;
      return { ultimos: ultimos.data ?? [], falhasTelegram: falhasTg.error ? null : (falhasTg.count ?? 0) };
    },
    staleTime: 60_000,
  });

  const com = zapi.data?.zapiByChannel?.comercial;
  const zEstado: 'ok' | 'erro' | 'sem_dados' = !com ? 'sem_dados' : com.connected ? 'ok' : 'erro';
  const tEstado: 'ok' | 'erro' | 'sem_dados' = !telegram.data ? 'sem_dados' : telegram.data.status === 'conectado' ? 'ok' : 'erro';
  const conexoes = [zEstado, tEstado];
  const conectados = conexoes.filter((e) => e === 'ok').length;
  const verificados = conexoes.filter((e) => e !== 'sem_dados').length;
  const ativos = jobs.filter((j) => j.active).length;
  const falhasZ = zapi.data?.totais24?.erros;
  const falhasT = envios.data?.falhasTelegram;
  const falhas = falhasZ == null && falhasT == null ? null : (falhasZ ?? 0) + (falhasT ?? 0);
  const carregando = (q: { isLoading: boolean }) => q.isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Indicador titulo="Canais conectados" icone={Activity} valor={zapi.isLoading || telegram.isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : verificados ? `${conectados}/2` : '—'} />
        <Indicador titulo="Agendamentos ativos" icone={Zap} valor={loadingJobs ? <Loader2 className="w-5 h-5 animate-spin" /> : `${ativos}/${jobs.length}`} />
        <Indicador titulo="Falhas (24h)" icone={AlertTriangle} tom={falhas ? 'text-destructive' : undefined} valor={carregando(zapi) ?? (falhas == null ? '—' : falhas)} />
        <Indicador titulo="Envios WhatsApp (24h)" icone={Send} valor={carregando(zapi) ?? (zapi.data?.totais24?.total ?? '—')} />
      </div>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">Conexões</CardTitle></CardHeader>
        <CardContent className="grid gap-2 md:grid-cols-2">
          <StatusCanal nome="Telegram (bot Nina)" estado={tEstado} detalhe={telegram.isError ? 'Não foi possível verificar agora' : `Verificado em ${fmt(telegram.data?.checkedAt)}`} />
          <StatusCanal nome="Z-API Comercial" estado={zEstado} detalhe={zapi.isError ? 'Não foi possível verificar agora' : `Verificado em ${fmt(com?.checkedAt)}`} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">Últimos disparos</CardTitle></CardHeader>
        <CardContent>
          {envios.isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : envios.isError ? (
            <p className="text-sm text-muted-foreground">Não foi possível carregar os disparos agora.</p>
          ) : envios.data!.ultimos.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum disparo registrado.</p>
          ) : (
            <div className="divide-y">
              {envios.data!.ultimos.map((e: any) => (
                <div key={e.id} className="flex items-center gap-2 py-2 text-xs">
                  {e.motivo_skip ? <Badge variant="outline">Pulado</Badge> : e.sucesso ? <CheckCircle2 className="w-4 h-4 text-primary shrink-0" /> : <AlertTriangle className="w-4 h-4 text-destructive shrink-0" />}
                  <span className="w-20 shrink-0 font-mono">{fmt(e.created_at)}</span>
                  <span className="truncate flex-1 font-mono text-muted-foreground" title={e.funcao}>{e.funcao}</span>
                  <Badge variant="secondary" className="shrink-0">{e.canal === 'telegram' ? 'Telegram' : 'Comercial'}</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function CentralAutomacoes() {
  const [params, setParams] = useSearchParams();
  const aba = (ABAS as readonly string[]).includes(params.get('aba') ?? '') ? (params.get('aba') as Aba) : 'visao';
  const canalParam = params.get('canal'); const canal = canalParam === 'zapi' || canalParam === 'gmail' || canalParam === 'evo-os-financeiro' ? canalParam : 'telegram';
  const set = (k: string, v: string) => { const p = new URLSearchParams(params); p.set(k, v); setParams(p, { replace: true }); };

  return (
    <Layout>
      <div className="p-4 md:p-6 space-y-5 max-w-6xl mx-auto w-full">
        <div className="flex items-center gap-3">
          <Zap className="w-6 h-6 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">Automações</h1>
            <p className="text-sm text-muted-foreground">Disparos, canais e status em um só lugar</p>
          </div>
        </div>
        <Tabs value={aba} onValueChange={(v) => set('aba', v)}>
          <TabsList className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex">
            <TabsTrigger value="visao">Visão Geral</TabsTrigger>
            <TabsTrigger value="automacoes">Automações</TabsTrigger>
            <TabsTrigger value="canais">Canais</TabsTrigger>
          </TabsList>
          <TabsContent value="visao" className="mt-4"><VisaoGeral /></TabsContent>
          <TabsContent value="automacoes" className="mt-4"><CronogramaAutomacoes embedded /></TabsContent>
          <TabsContent value="canais" className="mt-4">
            <Tabs value={canal} onValueChange={(v) => set('canal', v)}>
              <TabsList className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex">
                <TabsTrigger value="telegram" className="gap-1.5"><Send className="w-4 h-4" /> Telegram</TabsTrigger>
                <TabsTrigger value="zapi" className="gap-1.5"><MessageSquare className="w-4 h-4" /> Z-API Comercial</TabsTrigger>
                <TabsTrigger value="gmail" className="gap-1.5"><Mail className="w-4 h-4" /> Gmail Financeiro</TabsTrigger>
                <TabsTrigger value="evo-os-financeiro" className="gap-1.5">EVO OS Financeiro</TabsTrigger>
              </TabsList>
              <TabsContent value="telegram" className="mt-4"><TelegramIntegracao embedded /></TabsContent>
              <TabsContent value="zapi" className="mt-4"><WhatsAppComercial embedded /></TabsContent>
              <TabsContent value="gmail" className="mt-4"><GmailFinanceiro /></TabsContent>
              <TabsContent value="evo-os-financeiro" className="mt-4"><EvoOsFinanceiro /></TabsContent>
            </Tabs>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
