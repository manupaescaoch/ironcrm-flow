import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { comNovasTentativas, falhaDefinitiva } from '@/lib/formularioEnvioRetry';

export type TipoFormulario =
  | 'estagiario_lider'
  | 'coordenador_unidade'
  | 'coordenador_horario'
  | 'relatorio_comercial'
  | 'coordenador_tecnico';

/**
 * Fluxo PÚBLICO — usado pelas páginas /encerramento-* e /relatorio-diario-comercial,
 * que rodam sem usuário autenticado.
 *
 * A página primeiro insere a resposta na tabela canônica (`encerramento_*_respostas`
 * ou `relatorio_diario_comercial_respostas`) via RLS pública e depois passa apenas
 * o `resposta_id` para o servidor. O servidor carrega a fonte canônica do banco,
 * monta a mensagem por template e envia ao grupo configurado. O frontend não
 * controla título, corpo, destino ou template.
 */
export async function submitFormularioPublico(args: {
  tipo_formulario: TipoFormulario;
  unidade: string;
  resposta_id: string;
  unidade_id?: string;
}): Promise<boolean> {
  // A resposta já está salva; o servidor a registra como pendente e envia uma única vez.
  const entregue = await comNovasTentativas(async () => {
    const { error } = await supabase.functions.invoke('submit-formulario-publico', {
      body: {
        tipo_formulario: args.tipo_formulario,
        unidade: args.unidade,
        resposta_id: args.resposta_id,
        unidade_id: args.unidade_id,
      },
    });
    if (!error) return { ok: true };
    const status = (error as { context?: { status?: number } }).context?.status;
    return { ok: false, definitivo: falhaDefinitiva(status) };
  });
  if (!entregue) {
    console.warn('[submitFormularioPublico] aviso ao grupo ficou pendente');
    toast({
      title: 'Formulário salvo',
      description: 'O aviso ao grupo ficou pendente e será conferido pela gestão. Não precisa preencher de novo.',
    });
  }
  return entregue;
}

/**
 * Fluxo CRM AUTENTICADO — usado pelo botão "Testar" em /admin/grupos-whatsapp.
 * Envia uma mensagem de TESTE fixa montada pelo servidor. O caller não consegue
 * injetar conteúdo no corpo da mensagem.
 */
export async function notifyFormularioGrupoAuth(args: {
  tipo_formulario: TipoFormulario;
  unidade: string;
  unidade_id?: string | null;
}) {
  return supabase.functions.invoke('notify-formulario-encerramento', {
    body: {
      tipo_formulario: args.tipo_formulario,
      unidade: args.unidade,
      unidade_id: args.unidade_id ?? null,
      mode: 'test',
    },
  });
}

