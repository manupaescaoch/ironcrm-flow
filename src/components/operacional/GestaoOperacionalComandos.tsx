import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import GestaoTarefas from '@/pages/GestaoTarefas';
import Operacional from '@/pages/Operacional';
import { BLOQUEIO_OPERACIONAL } from '@/lib/operacionalClienteConsulta';

export function GestaoOperacionalComandos({ tarefas, operacional }: { tarefas: boolean; operacional: boolean }) {
  return <section className="min-w-0 space-y-4">
    <p role="status" className="border-l-2 border-warning bg-muted px-3 py-2 text-sm">{BLOQUEIO_OPERACIONAL}</p>
    <Tabs defaultValue={tarefas ? 'tarefas' : 'operacional'} className="min-w-0 space-y-4">
      <TabsList className="flex h-auto flex-wrap justify-start">
        {tarefas && <TabsTrigger value="tarefas">Tarefas</TabsTrigger>}
        {operacional && <TabsTrigger value="operacional">Cronograma e rotinas</TabsTrigger>}
      </TabsList>
      {tarefas && <TabsContent value="tarefas"><GestaoTarefas embedded /></TabsContent>}
      {operacional && <TabsContent value="operacional"><Operacional embedded /></TabsContent>}
    </Tabs>
  </section>;
}