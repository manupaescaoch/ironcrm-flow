import { useState } from 'react';
import { Download, Paperclip, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { STATUS_TECNICOS, type RegistroTecnico, type StatusTecnico } from '@/lib/fuTecnico';
import { type RegistroGerencial } from '@/lib/fuGerencial';
import type { FormularioLab, OperacaoLoteLab } from '@/lib/operacionalLabContratos';
import type { ItemLab, LaboratorioOperacional } from '@/lib/gestaoOperacionalLaboratorio';

function Escolher({ nome, valor, opcoes, mudar }: { nome: string; valor: string; opcoes: { value: string; label: string }[]; mudar: (v: string) => void }) {
  return <Select value={valor} onValueChange={mudar}><SelectTrigger aria-label={nome}><SelectValue /></SelectTrigger><SelectContent>{opcoes.map(o => <SelectItem value={o.value} key={o.value}>{o.label}</SelectItem>)}</SelectContent></Select>;
}
export function FormularioEspecificoLab({ item, ocupado, salvar }: { item: ItemLab; ocupado: boolean; salvar: (f: FormularioLab) => void }) {
  const [tipo, setTipo] = useState(item.formulario?.tipo ?? 'tecnico');
  const [etapa, setEtapa] = useState(item.formulario?.etapa ?? 'M+7');
  const [status, setStatus] = useState<StatusTecnico>(item.formulario?.status ?? 'pendente');
  const [registro, setRegistro] = useState<Record<string, string>>({ data: '', coordenador: '', gerente: '', canal: 'presencial', observacoes: '', dificuldades: '', ajustes: '', encaminhamentos: '', percepcao: '', reclamacoes: '', melhorias: '', providencias: '', ...item.formulario?.registro });
  const change = (k: string, v: string) => setRegistro(r => ({ ...r, [k]: v }));
  const tecnico = tipo === 'tecnico';
  const campos = tecnico ? [['observacoes', 'Observações'], ['dificuldades', 'Dificuldades identificadas'], ['ajustes', 'Ajustes necessários'], ['encaminhamentos', 'Pendências encaminhadas']] : [['percepcao', 'Percepção do aluno'], ['reclamacoes', 'Reclamações identificadas'], ['melhorias', 'Oportunidades de melhoria'], ['providencias', 'Providências necessárias']];
  return <section className="space-y-3 border-t border-border pt-4" aria-label="Formulário específico local">
    <h3 className="text-sm font-semibold">Acompanhamento específico · fictício</h3>
    <form className="space-y-3" onSubmit={e => { e.preventDefault(); salvar(tecnico ? { tipo: 'tecnico', etapa: etapa as 'M+7' | 'M+21', status, registro: registro as RegistroTecnico } : { tipo: 'gerencial', etapa: etapa as 'M+15' | 'M+30', status, registro: registro as RegistroGerencial }); }}>
      <fieldset disabled={ocupado || item.arquivada || item.status === 'concluida'} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Escolher nome="Tipo do formulário local" valor={tipo} mudar={v => { if (!item.formulario) { setTipo(v as 'tecnico' | 'gerencial'); setEtapa(v === 'tecnico' ? 'M+7' : 'M+15'); } }} opcoes={[{ value: 'tecnico', label: 'Técnico' }, { value: 'gerencial', label: 'Gerencial' }]} />
          <Escolher key={tipo} nome="Etapa do formulário local" valor={etapa} mudar={v => { if (!item.formulario && (tecnico ? ['M+7', 'M+21'] : ['M+15', 'M+30']).includes(v)) setEtapa(v as typeof etapa); }} opcoes={(tecnico ? ['M+7', 'M+21'] : ['M+15', 'M+30']).map(value => ({ value, label: value }))} />
          <Escolher nome="Situação do formulário local" valor={status} mudar={v => setStatus(v as StatusTecnico)} opcoes={STATUS_TECNICOS} />
          <Escolher nome="Canal do acompanhamento local" valor={registro.canal} mudar={v => change('canal', v)} opcoes={[{ value: 'presencial', label: 'Presencial' }, { value: 'whatsapp', label: 'WhatsApp' }]} />
          <div><Label htmlFor="lab-fu-data">Data do acompanhamento</Label><Input id="lab-fu-data" type="date" value={registro.data} onChange={e => change('data', e.target.value)} /></div>
          <div><Label htmlFor="lab-fu-responsavel">{tecnico ? 'Coordenador responsável' : 'Gerente responsável'}</Label><Input id="lab-fu-responsavel" value={registro[tecnico ? 'coordenador' : 'gerente']} onChange={e => change(tecnico ? 'coordenador' : 'gerente', e.target.value.toUpperCase())} /></div>
        </div>
        {campos.map(([k, label]) => <div key={k}><Label htmlFor={`lab-fu-${k}`}>{label}</Label><Textarea id={`lab-fu-${k}`} value={registro[k]} onChange={e => change(k, e.target.value.toUpperCase())} rows={2} /></div>)}
        <Button type="submit" variant="outline"><Save className="mr-2 h-4 w-4" />Salvar formulário local</Button>
      </fieldset>
    </form>
  </section>;
}

export function ArquivosOcorrenciaLab({ item, ocupado, anexar, local }: { item: ItemLab; ocupado: boolean; anexar: (file: File) => void; local: LaboratorioOperacional | null }) {
  const [erro, setErro] = useState('');
  async function baixar(arquivo: ItemLab['arquivos'][number]) {
    if (!local) return;
    try {
      const bytes = await local.lerArquivo(item.id, item.unidade, arquivo.id);
      const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: arquivo.tipo }));
      const a = document.createElement('a'); a.href = url; a.download = arquivo.nome; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000); setErro('');
    } catch { setErro('Arquivo indisponível nesta ocorrência.'); }
  }
  return <section className="space-y-3 border-t border-border pt-4"><h3 className="text-sm font-semibold">Arquivos da ocorrência · locais</h3>
    <Label htmlFor="lab-arquivo" className="flex items-center gap-2"><Paperclip className="h-4 w-4" />Foto ou PDF fictício</Label>
    <Input id="lab-arquivo" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" disabled={ocupado} onChange={e => { const file = e.target.files?.[0]; if (file) anexar(file); e.target.value = ''; }} />
    {item.arquivos.map(a => <Button key={a.id} variant="outline" className="h-auto max-w-full whitespace-normal text-left" disabled={ocupado} onClick={() => void baixar(a)}><Download className="mr-2 h-4 w-4 shrink-0" /><span className="min-w-0 break-all">{a.nome} · {a.tamanho} bytes</span></Button>)}
    {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
  </section>;
}

export function LoteOperacionalLab({ itens, ocupado, executar }: { itens: ItemLab[]; ocupado: boolean; executar: (ids: string[], op: OperacaoLoteLab) => Promise<void> }) {
  const [ids, setIds] = useState<string[]>([]);
  const [tipo, setTipo] = useState('reatribuir');
  const [valor, setValor] = useState('');
  const [confirmando, setConfirmando] = useState(false);
  const alvos = itens.filter(i => ids.includes(i.id));
  return <details className="border-y border-border py-3"><summary className="cursor-pointer text-sm font-semibold">Operações em lote · locais</summary>
    <div className="space-y-3 pt-3">
      <fieldset disabled={ocupado || confirmando} className="space-y-2">{itens.map(i => <div key={i.id} className="flex items-start gap-2"><Checkbox id={`lote-${i.id}`} checked={ids.includes(i.id)} onCheckedChange={v => setIds(prev => v === true ? [...prev, i.id] : prev.filter(id => id !== i.id))} /><Label htmlFor={`lote-${i.id}`} className="min-w-0 break-words">{i.titulo} · {i.prazo}</Label></div>)}
        <Escolher nome="Operação em lote local" valor={tipo} mudar={setTipo} opcoes={[{ value: 'reatribuir', label: 'Reatribuir' }, { value: 'concluir', label: 'Concluir' }, { value: 'arquivar', label: 'Arquivar' }, { value: 'restaurar', label: 'Restaurar' }, { value: 'cancelar', label: 'Cancelar atividade' }]} />
        {['reatribuir', 'cancelar'].includes(tipo) && <Input aria-label={tipo === 'cancelar' ? 'Motivo do cancelamento em lote' : 'Responsável fictício do lote'} value={valor} onChange={e => setValor(e.target.value.toUpperCase())} />}
      </fieldset>
      {!confirmando ? <Button variant="outline" disabled={ocupado || !alvos.length} onClick={() => setConfirmando(true)}>Revisar lote · {alvos.length}</Button> : <div role="group" aria-label="Confirmação do lote" className="space-y-2 border-l-2 border-primary pl-3">
        <p className="text-sm">{tipo} · {alvos.length} ocorrências</p><ul className="text-sm">{alvos.map(i => <li key={i.id} className="break-words">{i.titulo} · {i.prazo}</li>)}</ul>
        <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={ocupado} onClick={() => setConfirmando(false)}>Cancelar lote</Button><Button disabled={ocupado} onClick={async () => { const op: OperacaoLoteLab = tipo === 'concluir' ? { tipo: 'concluir' } : tipo === 'reatribuir' ? { tipo: 'reatribuir', responsavel: valor } : tipo === 'cancelar' ? { tipo: 'cancelar', motivo: valor } : { tipo: 'arquivar', valor: tipo === 'arquivar' }; await executar(alvos.map(i => i.id), op); setConfirmando(false); setIds([]); }}>Confirmar lote local</Button></div>
      </div>}
    </div>
  </details>;
}