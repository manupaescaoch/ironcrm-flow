import { GraduationCap } from 'lucide-react';
import { KPICard } from '@/components/ui/kpi-card';

export function FollowUpCoordenadorKPI({ pendingCount, loading, error, onClick, isActive }: {
  pendingCount: number; loading: boolean; error: boolean; onClick: () => void; isActive: boolean;
}) {
  return <KPICard variant="dashboard" title="FU Coordenador"
    value={loading || error ? '—' : pendingCount} icon={GraduationCap}
    iconColor="text-primary" valueColor="text-foreground"
    subtitle={error ? 'Leitura indisponível' : loading ? 'Carregando…' : 'aguardando contato'}
    onClick={onClick} isActive={isActive} />;
}