import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { ESTADOS_FINANCEIROS, avaliarConferenciaManual, podeConferirFinanceiro, type ConferenciaManual } from '@/lib/clubeIndicacoesFinanceiroManual';
import type { RegistroCentral } from '@/lib/clubeIndicacoesCentral';

export function ConferenciaFinanceiraManual({ unidadeId, registros }: { unidadeId: string; registros: RegistroCentral[] }) {
  const { userRole, papelStatus } = useAuth();
  const gerencia = podeConferirFinanceiro(unidadeId, userRole, papelStatus === 'ok');
  const [registroId, setRegistroId] = useState('');
  const [contrato, setContrato] = useState('');
  const [referencia, setReferencia] = useState('');
  const [completa, setCompleta] = useState(false);
  const [meses, setMeses] = useState([{ competencia: '', devido: '', pago: '', referencia: '', integral: false }]);
  const [resultado, setResultado] = useState<ReturnType<typeof avaliarConferenciaManual> | null>(null);
  const confirmadas = registros.filter(r => r.status === 'confirmada');
  const selecionada = confirmadas.find(r => r.id === registroId);
  const limpar = () => setResultado(null);
  return <Card data-testid="conferencia-financeira-manual">
    <CardHeader><CardTitle className="text-lg">Conferência financeira manual — preparação</CardTitle><CardDescription>Homologação Setúbal. Sem gravação real, descontos ou conexão automática.</CardDescription></CardHeader>
    <CardContent className="space-y-4">
      <div className="flex flex-wrap gap-2">{Object.entries(ESTADOS_FINANCEIROS).map(([k, v]) => <Badge key={k} variant="outline">{v}</Badge>)}</div>
      <p className="text-sm">Evidência validada não significa benefício concedido. Regras comerciais pendentes bloqueiam a elegibilidade final.</p>
      {!gerencia ? <p role="status" className="text-sm text-muted-foreground">Recepção: somente situação operacional. Conferência e histórico financeiro detalhado são exclusivos da gerência autorizada.</p> : <>
        <p role="status" className="text-sm text-muted-foreground">Prévia temporária, descartada ao sair ou trocar de unidade. Responsável, data e hora serão registrados pelo servidor quando a persistência for autorizada.</p>
        <div><Label htmlFor="f7-indicacao">Indicação confirmada (código ABC)</Label><select id="f7-indicacao" className="h-10 border w-full bg-background px-2" value={registroId} onChange={e => { setRegistroId(e.target.value); setContrato(''); setReferencia(''); setCompleta(false); setMeses([{ competencia: '', devido: '', pago: '', referencia: '', integral: false }]); limpar(); }}><option value="">Selecione uma indicação confirmada</option>{confirmadas.map(r => <option key={r.id} value={r.id}>{r.indicado_nome} · {r.indicado_abc_id}</option>)}</select></div>
        {!confirmadas.length && <p className="text-sm">Nenhuma indicação confirmada disponível. Não confirme registros reais para testar esta preparação.</p>}
        <fieldset disabled={!selecionada} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2"><div><Label htmlFor="f7-contrato">Código ABC do contrato</Label><Input id="f7-contrato" inputMode="numeric" value={contrato} onChange={e => { setContrato(e.target.value); limpar(); }} /></div><div><Label htmlFor="f7-ref">Referência oficial do contrato</Label><Input id="f7-ref" value={referencia} onChange={e => { setReferencia(e.target.value.toUpperCase()); limpar(); }} /></div></div>
          <label className="flex gap-2 text-sm"><input type="checkbox" checked={completa} onChange={e => { setCompleta(e.target.checked); limpar(); }} />Cobertura oficial completa conferida</label>
          {meses.map((m, i) => <fieldset key={i} className="border p-3 space-y-3"><legend className="text-sm">Mensalidade {i + 1}</legend><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[['competencia', 'Competência', 'month'], ['devido', 'Valor devido em centavos', 'number'], ['pago', 'Valor pago em centavos', 'number'], ['referencia', 'Referência oficial do pagamento', 'text']].map(([k, l, t]) => <div key={k}><Label htmlFor={`f7-${k}-${i}`}>{l}</Label><Input id={`f7-${k}-${i}`} type={t} value={m[k as keyof typeof m] as string} onChange={e => { setMeses(s => s.map((v, n) => n === i ? { ...v, [k]: t === 'text' ? e.target.value.toUpperCase() : e.target.value } : v)); limpar(); }} /></div>)}</div><label className="flex gap-2 text-sm"><input type="checkbox" checked={m.integral} onChange={e => { setMeses(s => s.map((v, n) => n === i ? { ...v, integral: e.target.checked } : v)); limpar(); }} />Fonte oficial comprova mensalidade integral, sem estorno; não é parcela, antecipação ou liquidação</label></fieldset>)}
          <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => { setMeses(s => [...s, { competencia: '', devido: '', pago: '', referencia: '', integral: false }]); limpar(); }}>Adicionar competência</Button><Button onClick={() => {
            const d: ConferenciaManual = { abcId: selecionada!.indicado_abc_id, contratoAbcId: contrato, referenciaContrato: referencia, coberturaCompleta: completa, competencias: meses.map(m => ({ competencia: m.competencia, devidoCentavos: m.devido ? Number(m.devido) : null, pagoCentavos: m.pago ? Number(m.pago) : null, referencia: m.referencia, integralOficial: m.integral })) };
            setResultado(avaliarConferenciaManual(d, selecionada!.indicado_abc_id, true));
          }}>Validar prévia sem gravar</Button></div>
        </fieldset>
        {resultado && <div role="status" className="border p-3 text-sm"><strong>{ESTADOS_FINANCEIROS[resultado.estado]}</strong><p>Mensalidades integrais comprovadas: {resultado.pagas ?? 'inconclusivo'}.</p><ul className="list-disc pl-5">{resultado.motivos.map(m => <li key={m}>{m}</li>)}</ul></div>}
        <Button disabled variant="outline">Registrar revisão — bloqueado</Button>
      </>}
    </CardContent>
  </Card>;
}
