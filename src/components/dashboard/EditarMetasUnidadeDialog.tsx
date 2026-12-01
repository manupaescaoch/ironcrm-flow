import { useState } from 'react';
import { Pencil, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

// Lançamentos manuais que antes ficavam só na Gestão da Rede. O EVO OS lê
// evasão e ticket médio de gestao_metas; meta/supermeta alimentam o Dashboard e o Telegram.
type Campos = { meta_alunos_mes: number; meta_intermediaria_alunos_mes: number; supermeta_alunos_mes: number; evasao_pct_manual: number };
const CAMPOS: { k: keyof Campos; label: string; step?: string }[] = [
  { k: 'meta_alunos_mes', label: 'Meta Mínima' },
  { k: 'meta_intermediaria_alunos_mes', label: 'Meta (0 = sem meta)' },
  { k: 'supermeta_alunos_mes', label: 'Supermeta (0 = sem supermeta)' },
  { k: 'evasao_pct_manual', label: 'Evasão do mês (%)', step: '0.01' },
];

export function EditarMetasUnidadeDialog({ unidadeId, unidadeNome, onSaved }: { unidadeId: string; unidadeNome?: string; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [metaId, setMetaId] = useState<string | null>(null);
  const [v, setV] = useState<Campos | null>(null);

  const abrir = async () => {
    setOpen(true); setV(null);
    const { data, error } = await supabase.from('gestao_metas')
      .select('id, meta_alunos_mes, meta_intermediaria_alunos_mes, supermeta_alunos_mes, evasao_pct_manual')
      .eq('unidade_id', unidadeId).maybeSingle();
    if (error) { toast.error('Não foi possível carregar as metas.'); setOpen(false); return; }
    const d: any = data ?? {};
    setMetaId(d.id ?? null);
    setV({
      meta_alunos_mes: d.meta_alunos_mes ?? 0, meta_intermediaria_alunos_mes: d.meta_intermediaria_alunos_mes ?? 0,
      supermeta_alunos_mes: d.supermeta_alunos_mes ?? 0, evasao_pct_manual: d.evasao_pct_manual ?? 0,
    });
  };

  const salvar = async () => {
    if (!v) return;
    if (v.supermeta_alunos_mes > 0 && v.supermeta_alunos_mes < v.meta_alunos_mes) {
      toast.error('A Supermeta não pode ser menor que a Meta Mínima.'); return;
    }
    if (v.meta_intermediaria_alunos_mes > 0 && (v.meta_intermediaria_alunos_mes < v.meta_alunos_mes || (v.supermeta_alunos_mes > 0 && v.meta_intermediaria_alunos_mes > v.supermeta_alunos_mes))) {
      toast.error('A Meta deve ficar entre a Meta Mínima e a Supermeta.'); return;
    }
    setSaving(true);
    const res = metaId
      ? await supabase.from('gestao_metas').update(v).eq('id', metaId).select('id')
      : await supabase.from('gestao_metas').insert({ unidade_id: unidadeId, ...v }).select('id');
    setSaving(false);
    if (res.error || !res.data?.length) { toast.error('Não foi possível salvar: ' + (res.error?.message ?? 'sem permissão para esta unidade.')); return; }
    toast.success('Metas atualizadas');
    setOpen(false); onSaved();
  };

  return (
    <>
      <Button size="sm" variant="ghost" className="h-6 px-2 text-[11px] gap-1 ml-auto" onClick={abrir}>
        <Pencil className="w-3 h-3" /> Editar
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Metas{unidadeNome ? ` — ${unidadeNome}` : ''}</DialogTitle>
            <DialogDescription>Valores informados manualmente.</DialogDescription>
          </DialogHeader>
          {!v ? <Loader2 className="w-5 h-5 animate-spin mx-auto my-6" /> : (
            <div className="py-2 space-y-3">
              {CAMPOS.map((c) => (
                <div key={c.k}>
                  <Label className="text-xs">{c.label}</Label>
                  <Input type="number" step={c.step} min={0} value={v[c.k]} onChange={(e) => setV({ ...v, [c.k]: +e.target.value })} />
                </div>
              ))}
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={salvar} disabled={saving || !v}>{saving && <Loader2 className="w-3 h-3 mr-2 animate-spin" />}Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
