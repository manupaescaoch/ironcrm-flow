import { useState } from 'react';
import { ClipboardCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

type Caso = { unidade: string; consulta: string; registrosAbas: number | null; registrosRotinas: number | null; correspondentes: number;
  somenteAbas: number; somenteRotinas: number; camposDivergentes: number; diferencas: string[]; resultado: 'aprovado' | 'divergente' | 'inconclusivo'; coberturaRotinas: string | null };
const NOMES: Record<string, string> = { renovacoes: 'Renovações', frequencia: 'Ausentes', treinos: 'Treinos', aniversariantes: 'Aniversariantes' };
const VARIANTE = { aprovado: 'default', divergente: 'destructive', inconclusivo: 'secondary' } as const;

/** Admin-only read-only check; shows counts and differences, never student data. */
export function ConferirRotinas() {
  const [aberto, setAberto] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [dados, setDados] = useState<{ executadoEm: string; filtros: string; resultados: Caso[] } | null>(null);
  const conferir = async () => {
    setAberto(true); setCarregando(true); setErro(null); setDados(null);
    const { data, error } = await supabase.functions.invoke('retencao-conferencia', { body: {} });
    setCarregando(false);
    if (error || !data?.resultados) setErro('Não foi possível concluir a conferência. Tente novamente em instantes.');
    else setDados(data);
  };
  const resumo = dados ? (['aprovado', 'divergente', 'inconclusivo'] as const).map(r => `${dados.resultados.filter(c => c.resultado === r).length} ${r}`).join(' · ') : '';
  return <>
    <Button variant="outline" size="sm" onClick={conferir} disabled={carregando}><ClipboardCheck className="h-4 w-4" aria-hidden="true" />Conferir com rotinas</Button>
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogContent className="max-h-[85vh] max-w-4xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Conferência das abas com as rotinas</DialogTitle>
          <DialogDescription>Somente leitura. Nada é gravado, ligado ou enviado. Sem dados de alunos.</DialogDescription>
        </DialogHeader>
        {carregando && <p role="status" className="text-sm text-muted-foreground">Lendo as 12 consultas… pode levar até um minuto.</p>}
        {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
        {dados && <div className="space-y-3 text-sm">
          <p className="text-muted-foreground">Filtros: {dados.filtros}. Resultado: {resumo}.</p>
          {dados.resultados.map(c => <div key={c.unidade + c.consulta} className="space-y-1 border border-border p-3" data-conferencia={`${c.unidade}|${c.consulta}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong>{c.unidade} · {NOMES[c.consulta] ?? c.consulta}</strong>
              <Badge variant={VARIANTE[c.resultado]}>{c.resultado}</Badge>
            </div>
            <p className="text-muted-foreground">Abas: {c.registrosAbas ?? '—'} · Rotinas: {c.registrosRotinas ?? '—'} · Correspondentes: {c.correspondentes} · Só abas: {c.somenteAbas} · Só rotinas: {c.somenteRotinas} · Campos diferentes: {c.camposDivergentes}{c.coberturaRotinas ? ` · Cobertura: ${c.coberturaRotinas}` : ''}</p>
            {c.diferencas.length > 0 && <ul className="list-disc pl-5">{c.diferencas.map(d => <li key={d}>{d}</li>)}</ul>}
          </div>)}
        </div>}
      </DialogContent>
    </Dialog>
  </>;
}
