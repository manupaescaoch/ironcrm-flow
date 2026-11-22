import { Fragment, useEffect, useState } from 'react';
import { Loader2, ClipboardList, CalendarDays, LayoutDashboard, FileText, ListChecks } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useUnidade } from '@/contexts/UnidadeContext';
import { useAuth } from '@/contexts/AuthContext';
import { CronogramaDashboard } from '@/components/cronograma/CronogramaDashboard';
import { OperacionalDashboard } from '@/components/operacional/OperacionalDashboard';
import { GestaoDiaTab } from '@/components/operacional/GestaoDiaTab';
import { CronogramaTab } from '@/components/cronograma/CronogramaTab';
import { FormulariosList } from '@/components/cronograma/FormulariosList';
import { FormularioBuilder } from '@/components/cronograma/FormularioBuilder';
import { FormularioRespostasList } from '@/components/cronograma/FormularioRespostasList';

type FormView = 'list' | 'builder' | 'respostas';

export default function Operacional({ embedded = false }: { embedded?: boolean } = {}) {
  const Shell = embedded ? Fragment : Layout;
  const { unidadeAtual, loading: unidadeLoading } = useUnidade();
  const { isAdmin, user } = useAuth();

  // Formulários state
  const [formView, setFormView] = useState<FormView>('list');
  const [editingFormId, setEditingFormId] = useState<string | null>(null);
  useEffect(() => { setFormView('list'); setEditingFormId(null); }, [unidadeAtual?.id, user?.id]);

  if (unidadeLoading || !unidadeAtual) {
    return (
      <Shell>
        <div className="flex items-center justify-center h-96">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className={embedded ? 'min-w-0 space-y-6' : 'p-4 md:p-6 space-y-6'}>
        {/* Header */}
        {!embedded && <div className="flex items-center gap-3">
          <ClipboardList className="w-6 h-6 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">Operacional</h1>
            <p className="text-sm text-muted-foreground">Cronograma, rotinas, equipe e formulários</p>
          </div>
        </div>}

        <Tabs defaultValue="cronograma">
          <TabsList className="flex-wrap">
            <TabsTrigger value="cronograma" className="gap-1.5">
              <CalendarDays className="w-4 h-4" />
              Cronograma
            </TabsTrigger>
            <TabsTrigger value="gestao-dia" className="gap-1.5">
              <ListChecks className="w-4 h-4" />
              Gestão do dia
            </TabsTrigger>
            {isAdmin && (
              <>
                <TabsTrigger value="dashboard" className="gap-1.5">
                  <LayoutDashboard className="w-4 h-4" />
                  Dashboard
                </TabsTrigger>
                <TabsTrigger value="formularios" className="gap-1.5">
                  <FileText className="w-4 h-4" />
                  Formulários
                </TabsTrigger>
              </>
            )}
          </TabsList>

          {/* Cronograma Tab (includes rotinas) */}
          <TabsContent value="cronograma" className="mt-4">
            <CronogramaTab />
          </TabsContent>

          {/* Gestão do dia — status, responsável, prioridade, atraso e conclusão */}
          <TabsContent value="gestao-dia" className="mt-4">
            <GestaoDiaTab unidadeFixa={embedded} />
          </TabsContent>


          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="mt-4">
            <OperacionalDashboard />
          </TabsContent>



          {/* Formulários Tab - admin only */}
          {isAdmin && (
            <TabsContent value="formularios" className="mt-4">
              {formView === 'list' ? (
                <FormulariosList
                  onCreateNew={() => { setEditingFormId(null); setFormView('builder'); }}
                  onEdit={(id) => { setEditingFormId(id); setFormView('builder'); }}
                  onViewRespostas={(id) => { setEditingFormId(id); setFormView('respostas'); }}
                />
              ) : formView === 'respostas' && editingFormId ? (
                <FormularioRespostasList key={`${user?.id}:${unidadeAtual.id}:${editingFormId}`} formularioId={editingFormId} onBack={() => { setFormView('list'); setEditingFormId(null); }} />
              ) : (
                <FormularioBuilder formularioId={editingFormId} onBack={() => { setFormView('list'); setEditingFormId(null); }} />
              )}
            </TabsContent>
          )}
        </Tabs>
      </div>
    </Shell>
  );
}
