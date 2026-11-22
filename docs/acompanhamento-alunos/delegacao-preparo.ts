import { prepararPedidoOS, unidadeOSDoCatalogo, type VinculoUnidadeOS } from '../../src/lib/acompanhamentoAlunosContrato';

/** Server-side candidate only: no endpoint, OAuth provider, token store or remote call.
 * Implementations must read current persisted permissions; fixtures are NOT authorization proof.
 * Provider discovery, client registration and encrypted grants remain activation prerequisites.
 */
export type DependenciasDelegacao = {
  verificarSessaoCRM: () => Promise<{ usuarioId: string; ativo: boolean; acompanhamentoPermitido: boolean; unidades: string[] } | null>;
  verificarConcessaoEDireitosOS: (usuarioCRM: string) => Promise<{
    usuarioCRM: string; usuarioOS: string; expiraEm: number; revogada: boolean;
    usuarioAtivo: boolean; instinct: boolean; paginas: string[]; unidades: string[];
  } | null>;
  lerCatalogoAutorizado: (usuarioCRM: string, usuarioOS: string) => Promise<readonly VinculoUnidadeOS[]>;
};
type Resultado =
  | { estado: 'preparado'; pedido: NonNullable<ReturnType<typeof prepararPedidoOS>> }
  | { estado: 'bloqueado'; motivo: 'autorizacao' | 'delegacao_pendente' | 'sem_cobertura' | 'pedido_invalido' | 'falha_verificacao' };

/** Request contains no identity/token. One current verification per request; no fallback/cache. */
export async function prepararPedidoDelegado(unidadeCRM: string, pedido: unknown, deps: DependenciasDelegacao, agora: number): Promise<Resultado> {
  const negar = (motivo: Extract<Resultado, { estado: 'bloqueado' }>['motivo']): Resultado => ({ estado: 'bloqueado', motivo });
  if (typeof window !== 'undefined' || !Number.isFinite(agora)) return negar('autorizacao');
  try {
    const crm = await deps.verificarSessaoCRM();
    if (!crm?.usuarioId || !crm.ativo || !crm.acompanhamentoPermitido || !crm.unidades.includes(unidadeCRM)) return negar('autorizacao');
    const os = await deps.verificarConcessaoEDireitosOS(crm.usuarioId);
    if (!os) return negar('delegacao_pendente');
    if (os.usuarioCRM !== crm.usuarioId || !os.usuarioOS || os.revogada || !Number.isFinite(os.expiraEm) || os.expiraEm <= agora ||
      !os.usuarioAtivo || os.instinct) return negar('autorizacao');
    const unidadeOS = unidadeOSDoCatalogo(unidadeCRM, await deps.lerCatalogoAutorizado(crm.usuarioId, os.usuarioOS));
    if (!unidadeOS) return negar('sem_cobertura');
    if (!os.unidades.includes(unidadeOS)) return negar('autorizacao');
    // The existing descriptor parser rejects browser identities, arbitrary fields/actions and E0.
    const descritor = prepararPedidoOS(pedido, [unidadeOS]);
    if (!descritor) return negar('pedido_invalido');
    if (!os.paginas.includes(descritor.reader === 'E4' ? 'page:comparativo' : 'page:abc-evo')) return negar('autorizacao');
    return { estado: 'preparado', pedido: descritor };
  } catch { return negar('falha_verificacao'); }
}