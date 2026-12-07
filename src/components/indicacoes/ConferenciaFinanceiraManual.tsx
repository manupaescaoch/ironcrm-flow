import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { podeConferirFinanceiro } from '@/lib/clubeIndicacoesFinanceiroManual';
import type { RegistroCentral } from '@/lib/clubeIndicacoesCentral';

// Mantém o ponto de montagem existente; a preparação manual foi substituída por resumo.
export function ConferenciaFinanceiraManual({ unidadeId, registros }: { unidadeId: string; registros: RegistroCentral[] }) {
  const { userRole, papelStatus } = useAuth();
  const gerencia = podeConferirFinanceiro(unidadeId, userRole, papelStatus === 'ok');
  const confirmadas = registros.filter(r => r.status === 'confirmada').length;
  return <Card data-testid="conferencia-financeira-manual">
    <CardHeader><CardTitle className="text-lg">Auditoria de indicações — preparação</CardTitle><CardDescription>Somente Setúbal. Cadastro da recepção por código ABC preservado.</CardDescription></CardHeader>
    <CardContent className="space-y-3 text-sm">
      <div className="flex flex-wrap gap-2"><Badge variant="outline">Integração desativada</Badge><Badge variant="outline">Auditoria diária desativada</Badge><Badge variant="outline">Somente simulação</Badge></div>
      {gerencia ? <>
        <p><strong>Resumo:</strong> {confirmadas} indicações confirmadas no cadastro. Vencimentos em três dias e segundo pagamento integral: não disponíveis sem evidência financeira oficial.</p>
        <p role="status"><strong>Exceções:</strong> cobertura financeira ausente e regras comerciais pendentes. Resultado inconclusivo; nenhum desconto será concedido ou removido.</p>
        <p className="text-muted-foreground">Preparação: selecionar indicadores que vencem em três dias, revalidar cada indicado por duas competências distintas integralmente pagas e simular os 5% cumulativos com o motor existente. Aguarda homologação oficial e autorização separada.</p>
      </> : <p role="status" className="text-muted-foreground">Recepção: registre pelo código ABC no cadastro existente. A validação financeira permanece pendente; resumo e exceções são exclusivos da gerência autorizada.</p>}
    </CardContent>
  </Card>;
}
