import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/hooks/use-toast';
import { previaCorrespondencia, type CategoriaOficial } from '@/lib/evoCategorias';

const STATUS: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  nao_configurado: { label: 'Não configurado', variant: 'outline' },
  conectado: { label: 'Conectado', variant: 'default' },
  desatualizado: { label: 'Dados desatualizados', variant: 'secondary' },
  bloqueado: { label: 'Bloqueado', variant: 'destructive' },
  erro: { label: 'Erro', variant: 'destructive' },
};
const dt = (v: string | null) => (v ? new Date(v).toLocaleString('pt-BR', { timeZone: 'America/Recife' }) : '—');

export default function EvoOsFinanceiro() {
  const qc = useQueryClient();
  const [acao, setAcao] = useState<string | null>(null);

  const cfg = useQuery({
    queryKey: ['evo-os-financeiro-config'],
    queryFn: async () => {
      const { data, error } = await supabase.from('evo_os_financeiro_config').select('*, unidades(nome)').eq('unidade_codigo', 'setubal').maybeSingle();
      if (error) throw error;
      const { data: fn } = await supabase.functions.invoke('evo-os-categorias', { body: { acao: 'status' } });
      return { ...data, credencial: Boolean(fn?.credencial) };
    },
  });
  const unidadeId = cfg.data?.unidade_id as string | undefined;

  const previa = useQuery({
    queryKey: ['evo-os-previa', unidadeId, cfg.data?.versao_cadastro],
    enabled: !!unidadeId,
    queryFn: async () => {
      const [{ data: cat }, { data: contas }] = await Promise.all([
        supabase.from('evo_os_categorias_cache').select('categoria_id,nome,tipo,grupo_dre,natureza,palavras_chave,aliases').eq('unidade_id', unidadeId!),
        supabase.from('contas_pagar').select('categoria').eq('unidade_id', unidadeId!).not('categoria', 'is', null).is('categoria_oficial_id', null).limit(5000),
      ]);
      const legados: Record<string, number> = {};
      for (const c of contas ?? []) if (c.categoria) legados[c.categoria] = (legados[c.categoria] ?? 0) + 1;
      return previaCorrespondencia(legados, (cat ?? []) as CategoriaOficial[], 'expense');
    },
  });
  const resumo = useMemo(() => {
    const r = { sugerida: 0, ambigua: 0, sem_correspondencia: 0 };
    for (const p of previa.data ?? []) r[p.situacao]++;
    return r;
  }, [previa.data]);

  const executar = async (a: 'sincronizar' | 'ativar' | 'desativar') => {
    setAcao(a);
    const { data, error } = await supabase.functions.invoke('evo-os-categorias', { body: { acao: a } });
    setAcao(null);
    if (error || data?.error) toast({ title: 'Não foi possível concluir', description: data?.error ?? 'Tente novamente', variant: 'destructive' });
    else toast({ title: 'Concluído', description: data?.motivo ?? (data?.resultado ? `Resultado: ${data.resultado}` : undefined) });
    qc.invalidateQueries({ queryKey: ['evo-os-financeiro-config'] });
    qc.invalidateQueries({ queryKey: ['evo-os-categorias'] });
    qc.invalidateQueries({ queryKey: ['evo-os-previa'] });
  };

  if (cfg.isLoading) return <div className="p-6 flex justify-center"><Loader2 className="h-5 w-5 animate-spin" /></div>;
  if (cfg.isError || !cfg.data) return <p className="p-4 text-sm text-destructive">Não foi possível carregar a integração.</p>;
  const c = cfg.data;
  const st = STATUS[c.status] ?? STATUS.erro;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
          <div>
            <CardTitle>EVO OS Financeiro</CardTitle>
            <CardDescription>Catálogo oficial de categorias, somente leitura. Unidade autorizada: {c.unidades?.nome ?? 'Setúbal'}.</CardDescription>
          </div>
          <Badge variant={st.variant}>{st.label}</Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <div><dt className="text-muted-foreground">Endereço e chave</dt><dd>{c.credencial ? 'Cadastrados no servidor' : 'Não cadastrados'}</dd></div>
            <div><dt className="text-muted-foreground">Última sincronização</dt><dd>{dt(c.ultima_sincronizacao)}</dd></div>
            <div><dt className="text-muted-foreground">Última tentativa</dt><dd>{dt(c.ultima_tentativa)}</dd></div>
            <div><dt className="text-muted-foreground">Versão do catálogo</dt><dd className="break-all">{c.versao_cadastro ?? '—'}</dd></div>
            <div><dt className="text-muted-foreground">Categorias disponíveis</dt><dd>{c.total_categorias}</dd></div>
            <div><dt className="text-muted-foreground">Revalidação automática</dt><dd>{c.ativo ? 'A cada 6 horas' : 'Desligada'}</dd></div>
          </dl>
          {(c.bloqueio_motivo || c.ultimo_erro) && (
            <p className="text-sm text-destructive">{c.bloqueio_motivo ?? c.ultimo_erro}</p>
          )}
          {c.status === 'desatualizado' && <p className="text-sm text-muted-foreground">O último catálogo válido continua em uso até a API voltar.</p>}
          <div className="flex flex-wrap items-center gap-4">
            <Button onClick={() => executar('sincronizar')} disabled={!!acao || !c.credencial}>
              {acao === 'sincronizar' ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              <span className="ml-2">Sincronizar agora</span>
            </Button>
            <label className="flex items-center gap-2 text-sm">
              <Switch aria-label="Integração ativa" checked={c.ativo} disabled={!!acao || !c.credencial}
                onCheckedChange={(v) => executar(v ? 'ativar' : 'desativar')} />
              Integração ativa
            </label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Prévia de correspondência das categorias antigas</CardTitle>
          <CardDescription>Somente para conferência. Nenhuma conta antiga é reclassificada.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2 text-sm">
            <Badge variant="default">{resumo.sugerida} sugeridas</Badge>
            <Badge variant="secondary">{resumo.ambigua} ambíguas (validação humana)</Badge>
            <Badge variant="outline">{resumo.sem_correspondencia} sem correspondência</Badge>
          </div>
          {previa.isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : (previa.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">Sem categorias antigas pendentes.</p>
          ) : (
            <div className="divide-y border rounded-md text-sm">
              {previa.data!.map((p) => (
                <div key={p.legado} className="flex flex-col sm:flex-row sm:justify-between gap-1 p-2">
                  <span><strong>{p.legado}</strong> · {p.contas} conta(s)</span>
                  <span className="text-muted-foreground">
                    {p.situacao === 'sugerida' ? `→ ${p.categoria.nome} (${p.categoria.grupo_dre ?? 'sem grupo DRE'})`
                      : p.situacao === 'ambigua' ? `Ambígua: ${p.opcoes.map((o) => o.nome).join(', ')}` : 'Sem correspondência no catálogo'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
