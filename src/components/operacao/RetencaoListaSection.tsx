import { useEffect, useState } from 'react';
import { AlertTriangle, Check, Loader2, MessageCircle } from 'lucide-react';
import { WhatsAppLink } from '@/components/WhatsAppLink';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { mensagemRetencao, telefoneWhatsApp, type ItemRetencao, type TipoRetencao } from '@/lib/retencaoListas';

const TITULOS: Record<TipoRetencao, string> = { nps: 'NPS', aniversario: 'Aniversariantes da Semana', renovacao: 'Renovações', faltante: 'Faltantes D+7' };
const SUBTITULOS: Record<TipoRetencao, string> = { nps: 'Convites do mês', aniversario: 'Próximos 7 dias', renovacao: 'Vencem em até 7 dias', faltante: 'Sem treinar há 7+ dias' };
const chave = (ref: string, referencia: string) => `${ref}|${referencia}`;

/** Same pattern as FU Matriculados: Abrir opens WhatsApp, Enviado is recorded only after the server confirms. */
export function RetencaoListaSection({ tipo, itens, carregando, indisponivel, unidadeId, unidadeNome }: {
  tipo: TipoRetencao; itens: ItemRetencao[]; carregando: boolean; indisponivel: boolean; unidadeId: string; unidadeNome: string;
}) {
  const { user } = useAuth();
  const [enviados, setEnviados] = useState<Map<string, string>>(new Map());
  const [salvando, setSalvando] = useState<Set<string>>(new Set());

  useEffect(() => {
    let vivo = true;
    setEnviados(new Map());
    const refs = itens.map(i => i.ref);
    if (tipo === 'nps') { setEnviados(new Map(itens.filter(i => i.enviadoPor).map(i => [chave(i.ref, i.referencia), i.enviadoPor as string]))); return; }
    if (!refs.length) return;
    void supabase.from('operacao_contatos_retencao').select('aluno_ref,referencia,confirmado_por_nome,confirmado_em')
      .eq('unidade_id', unidadeId).eq('tipo', tipo).in('aluno_ref', refs.slice(0, 300))
      .then(({ data }) => { if (vivo) setEnviados(new Map((data ?? []).map(r => [chave(r.aluno_ref, r.referencia), r.confirmado_por_nome ?? 'Equipe']))); });
    return () => { vivo = false; };
  }, [itens, tipo, unidadeId]);

  const confirmar = async (item: ItemRetencao) => {
    const k = chave(item.ref, item.referencia);
    if (salvando.has(k) || enviados.has(k)) return;
    setSalvando(s => new Set(s).add(k));
    if (tipo === 'nps') {
      const { data, error } = await supabase.rpc('nps_convite_confirmar_crm', { p_id: item.ref });
      setSalvando(s => { const n = new Set(s); n.delete(k); return n; });
      const r = data as { ok?: boolean; erro?: string; responsavel?: string } | null;
      if (error || !r?.ok) { toast.error(r?.erro ?? `Não consegui registrar o envio de ${item.nome}. Tente de novo.`); return; }
      setEnviados(m => new Map(m).set(k, r.responsavel ?? 'Equipe'));
      toast.success(`Enviado: ${item.nome}`);
      return;
    }
    const nome = (user?.user_metadata?.nome ?? user?.user_metadata?.full_name ?? user?.email ?? 'Equipe') as string;
    const { error } = await supabase.from('operacao_contatos_retencao').insert({
      unidade_id: unidadeId, tipo, aluno_ref: item.ref, aluno_nome: item.nome, referencia: item.referencia, confirmado_por: user?.id ?? '', confirmado_por_nome: nome,
    });
    setSalvando(s => { const n = new Set(s); n.delete(k); return n; });
    if (error && error.code !== '23505') { toast.error(`Não consegui registrar o envio de ${item.nome}. Tente de novo.`); return; }
    setEnviados(m => new Map(m).set(k, nome));
    toast.success(`Enviado: ${item.nome}`);
  };

  const pendentes = itens.filter(i => !enviados.has(chave(i.ref, i.referencia)));
  const feitos = itens.filter(i => enviados.has(chave(i.ref, i.referencia)));

  const linha = (item: ItemRetencao) => {
    const k = chave(item.ref, item.referencia);
    const tel = telefoneWhatsApp(item.telefone);
    const link = tel ? `https://wa.me/${tel}?text=${encodeURIComponent(mensagemRetencao(tipo, item.nome, unidadeNome, item.tag))}` : null;
    const feito = enviados.get(k);
    const msg = mensagemRetencao(tipo, item.nome, unidadeNome, item.tag);
    return (
      <div key={k} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-lg border bg-background gap-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          {item.tag && <Badge className="shrink-0 bg-green-100 text-green-700">{item.tag}</Badge>}
          <div className="flex-1 min-w-0">
            <p className="font-semibold break-words">{item.nome}</p>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {tel && item.telefone && <WhatsAppLink phone={item.telefone} message={msg} showIcon className="text-green-600 hover:text-green-700" />}
              {item.detalhe && <span className="text-xs text-muted-foreground">{item.detalhe}</span>}
              {!tel && <Badge variant="outline" className="text-xs text-amber-700 bg-amber-100">sem telefone</Badge>}
              {feito && <Badge variant="outline" className="text-xs text-emerald-700 bg-emerald-100">Enviado · {feito}</Badge>}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {!feito && <Button variant="ghost" size="sm" onClick={() => confirmar(item)} disabled={salvando.has(k)} title="Marcar como enviado" aria-label={`Marcar contato de ${item.nome} como enviado`}>
            {salvando.has(k) ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4 text-green-600" />}
          </Button>}
          {link && <Button variant="outline" size="sm" asChild><a href={link} target="_blank" rel="noopener noreferrer" aria-label={`Enviar para ${item.nome} pelo WhatsApp`}><MessageCircle className="w-4 h-4 mr-2" />WhatsApp</a></Button>}
        </div>
      </div>
    );
  };

  return (
    <Card className="border-red-200 bg-red-50/30 dark:bg-red-950/10">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-red-500" /><span>{TITULOS[tipo]}</span></div>
          <Badge variant="destructive">{pendentes.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className="text-sm text-muted-foreground mb-3">{SUBTITULOS[tipo]}</p>
        {carregando ? <p className="text-sm text-muted-foreground">Carregando lista…</p>
          : indisponivel ? <p className="text-sm text-muted-foreground">Dados indisponíveis no momento.</p>
          : !itens.length ? <p className="text-sm text-muted-foreground">Nenhum aluno nesta lista.</p>
          : <div className="max-h-[500px] overflow-y-auto space-y-2">{pendentes.map(linha)}{feitos.map(linha)}</div>}
      </CardContent>
    </Card>
  );
}
