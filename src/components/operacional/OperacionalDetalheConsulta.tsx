import { useQuery } from '@tanstack/react-query';
import { Loader2, CheckSquare, Square, FileText } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { fetchAllRows } from '@/lib/fetchAllRows';
import { formatDateOnly, formatTimestampInBrasilia } from '@/lib/brasilia';
import type { ItemOperacional, ExecucaoRotinaLeitura } from '@/lib/gestaoOperacionalTeste';
import type { Rotina, RotinaAtividade } from '@/hooks/useRotinasData';
import type { SubtarefaLeitura } from '@/hooks/useGestaoOperacionalTeste';
import { ORIGEM_LABEL, StatusConsulta } from './OperacionalItensConsulta';
import { separarPorOcorrencia } from '@/lib/operacionalOcorrencia';

type Registro = { id: string; created_at: string; nome?: string | null; texto: string };
async function ler<T>(q: (a: number, b: number) => PromiseLike<{ data: T[] | null; error: unknown; count?: number | null }>) {
  const res = await fetchAllRows(q);
  if (res.error || !res.data) throw new Error('Não foi possível carregar o histórico.');
  return res.data;
}
export function OperacionalDetalheConsulta({ item, unidadeNome, onClose, subtarefas, checklist, rotinas, execucoesRotina }: {
  item: ItemOperacional | null; unidadeNome?: string; onClose: () => void;
  subtarefas: SubtarefaLeitura[]; checklist: RotinaAtividade[]; rotinas: Rotina[]; execucoesRotina: ExecucaoRotinaLeitura[];
}) {
  const { user } = useAuth();
  const detalhes = useQuery({
    queryKey: ['gestao-operacional-teste', 'detalhe', user?.id, item?.unidade_id, item?.origem, item?.id, item?.dia],
    enabled: !!item && !!user, retry: 1,
    queryFn: async () => {
      if (!item) return { registros: [] as Registro[], anexos: [] as { id: string; nome_arquivo: string | null; arquivo_url: string }[], contexto: [] as Registro[], anexosGerais: [] as { id: string; nome_arquivo: string | null; arquivo_url: string }[] };
      let registros: Registro[] = [];
      let anexos: { id: string; nome_arquivo: string | null; arquivo_url: string }[] = [];
      let contexto: Registro[] = [];
      let anexosGerais: typeof anexos = [];
      if (item.origem === 'tarefa') {
        const [hist, com] = await Promise.all([
          ler((a, b) => supabase.from('task_history').select('id,campo,valor_anterior,valor_novo,created_at,user_name', { count: 'exact' }).eq('task_id', item.id).order('created_at', { ascending: false }).order('id').range(a, b)),
          ler((a, b) => supabase.from('task_comments').select('id,content,created_at,user_name', { count: 'exact' }).eq('task_id', item.id).order('created_at', { ascending: false }).order('id').range(a, b)),
        ]);
        registros = [...hist.map(h => ({ id: h.id, created_at: h.created_at, nome: h.user_name, texto: `${h.campo}: ${h.valor_anterior || '—'} → ${h.valor_novo || '—'}` })), ...com.map(c => ({ id: c.id, created_at: c.created_at, nome: c.user_name, texto: c.content }))];
      }
      if (item.origem === 'atividade') {
        const [hist, com, files, execucoes] = await Promise.all([
          ler((a, b) => supabase.from('cronograma_atividades_historico').select('id,campo,valor_anterior,valor_novo,created_at,user_name', { count: 'exact' }).eq('atividade_id', item.id).order('created_at', { ascending: false }).order('id').range(a, b)),
          ler((a, b) => supabase.from('ops_comentarios').select('id,comentario,created_at,usuario_nome,execucao_id', { count: 'exact' }).eq('atividade_id', item.id).order('created_at', { ascending: false }).order('id').range(a, b)),
          ler((a, b) => supabase.from('ops_anexos').select('id,nome_arquivo,arquivo_url,execucao_id', { count: 'exact' }).eq('atividade_id', item.id).order('id').range(a, b)),
          ler((a, b) => supabase.from('ops_execucoes').select('id', { count: 'exact' }).eq('atividade_id', item.id).eq('unidade_id', item.unidade_id).eq('data_execucao', item.dia).order('id').range(a, b)),
        ]);
        const ids = execucoes.map(e => e.id);
        const comentarios = separarPorOcorrencia(com, ids);
        const arquivos = separarPorOcorrencia(files, ids);
        registros = comentarios.ocorrencia.map(c => ({ id: c.id, created_at: c.created_at, nome: c.usuario_nome, texto: c.comentario }));
        contexto = [...hist.map(h => ({ id: h.id, created_at: h.created_at, nome: h.user_name, texto: `${h.campo}: ${h.valor_anterior || '—'} → ${h.valor_novo || '—'}` })), ...comentarios.geral.map(c => ({ id: c.id, created_at: c.created_at, nome: c.usuario_nome, texto: c.comentario }))];
        anexos = arquivos.ocorrencia;
        anexosGerais = arquivos.geral;
      }
      return { registros: registros.sort((a, b) => b.created_at.localeCompare(a.created_at)), anexos, contexto, anexosGerais };
    },
  });
  const rotina = item?.origem === 'rotina' ? rotinas.find(r => r.id === item.id) : null;
  const itensChecklist = item?.origem === 'tarefa' ? subtarefas.filter(s => s.task_id === item.id).map(s => ({ id: s.id, titulo: s.titulo, concluido: s.concluido })) : item?.origem === 'rotina' ? checklist.filter(c => c.rotina_id === item.id).sort((a, b) => a.ordem - b.ordem).map(c => ({ id: c.id, titulo: c.titulo, concluido: execucoesRotina.some(e => e.rotina_id === item.id && e.atividade_id === c.id && e.data_execucao === item.dia && e.concluida) })) : [];
  const confirmacoes = item?.origem === 'rotina' ? execucoesRotina.filter(e => e.rotina_id === item.id && e.data_execucao === item.dia && !e.atividade_id) : [];
  return <Dialog open={!!item} onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
      <DialogHeader><DialogTitle className="break-words pr-5">{item?.titulo}</DialogTitle><DialogDescription>{item ? ORIGEM_LABEL[item.origem] : ''} · {unidadeNome || '—'} · Consulta</DialogDescription></DialogHeader>
      {item && <div className="space-y-5">
        <div className="flex flex-wrap gap-2"><StatusConsulta status={item.status} /><Badge variant="outline">{item.prioridade}</Badge></div>
        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          {[['Responsável', item.responsavel || 'Sem responsável'], ['Setor', item.setor || 'Sem setor'], ['Data e horário', `${formatDateOnly(item.dia)} ${item.horario?.slice(0, 5) || ''}`], ['Turno', item.turno || 'Não informado'], ...(rotina ? [['Recorrência', rotina.frequencia], ['Conferência', rotina.responsavel_conferencia || 'Não informado']] : [])].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="break-words">{value}</dd></div>)}
        </dl>
        {item.descricao && <p className="whitespace-pre-wrap break-words border-t border-border pt-4 text-sm">{item.descricao}</p>}
        {itensChecklist.length > 0 && <section className="space-y-2 border-t border-border pt-4"><h3 className="text-sm font-semibold">Checklist</h3>{itensChecklist.map(c => <div key={c.id} className="flex items-start gap-2 text-sm">{c.concluido ? <CheckSquare className="h-4 w-4 shrink-0 text-primary" /> : <Square className="h-4 w-4 shrink-0 text-muted-foreground" />}<span className="break-words">{c.titulo}</span></div>)}</section>}
        {confirmacoes.length > 0 && <section className="space-y-2 border-t border-border pt-4"><h3 className="text-sm font-semibold">Confirmações da rotina</h3>{confirmacoes.map(e => <div key={e.id} className="space-y-1 text-sm"><p>{e.concluida ? 'Confirmada' : 'Não confirmada'} · {formatTimestampInBrasilia(e.concluida_em)}</p>{e.observacao && <p className="break-words">{e.observacao}</p>}{e.foto_url && /^https:\/\//.test(e.foto_url) && <Button asChild variant="link" className="px-0"><a href={e.foto_url} target="_blank" rel="noopener noreferrer">Consultar evidência</a></Button>}</div>)}</section>}
        {['tarefa', 'atividade'].includes(item.origem) && <section className="space-y-3 border-t border-border pt-4"><h3 className="text-sm font-semibold">Histórico, comentários e evidências desta ocorrência</h3>
          {detalhes.isPending ? <Loader2 className="h-5 w-5 animate-spin" aria-label="Carregando histórico" /> : detalhes.isError ? <div role="alert" className="space-y-2 text-sm text-destructive"><p>Histórico indisponível. Nenhum registro foi alterado.</p><Button variant="outline" onClick={() => detalhes.refetch()}>Tentar novamente</Button></div> : <>
            {!detalhes.data?.registros.length && !detalhes.data?.anexos.length && <p className="text-sm text-muted-foreground">Nenhum registro de histórico ou evidência disponível.</p>}
            {detalhes.data?.anexos.filter(a => /^https:\/\//.test(a.arquivo_url)).map(a => <Button key={a.id} variant="link" asChild className="h-auto whitespace-normal px-0"><a href={a.arquivo_url} target="_blank" rel="noopener noreferrer"><FileText className="h-4 w-4 shrink-0" />{a.nome_arquivo || 'Evidência'}</a></Button>)}
            {detalhes.data?.registros.map(r => <div key={r.id} className="space-y-1 border-l-2 border-border pl-3"><p className="break-words text-sm">{r.texto}</p><p className="text-xs text-muted-foreground">{r.nome || 'Não informado'} · {formatTimestampInBrasilia(r.created_at)}</p></div>)}
            {item.origem === 'atividade' && <details className="space-y-3 border-t border-border pt-3"><summary className="cursor-pointer text-sm font-semibold">Contexto geral da atividade · sem vínculo com esta ocorrência</summary>
              {!detalhes.data?.contexto.length && !detalhes.data?.anexosGerais.length && <p className="text-sm text-muted-foreground">Nenhum registro geral disponível.</p>}
              {detalhes.data?.contexto.map(r => <div key={r.id} className="space-y-1 border-l border-border pl-3"><p className="break-words text-sm">{r.texto}</p><p className="text-xs text-muted-foreground">{r.nome || 'Não informado'} · {formatTimestampInBrasilia(r.created_at)}</p></div>)}
              {detalhes.data?.anexosGerais.filter(a => /^https:\/\//.test(a.arquivo_url)).map(a => <Button key={a.id} variant="link" asChild className="h-auto whitespace-normal px-0"><a href={a.arquivo_url} target="_blank" rel="noopener noreferrer">{a.nome_arquivo || 'Evidência geral'}</a></Button>)}
            </details>}
          </>}
        </section>}
      </div>}
    </DialogContent>
  </Dialog>;
}