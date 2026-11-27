export const CHAVE_PAUSA_FU = 'fu_envios_pausados_unidades';
export const UNIDADES_PAUSA_FU = ['f3d048da-31d7-48df-b1f1-7e2a809c9a9a', 'b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6'] as const;
export type FamiliaPausa = 'fu' | 'experimental';

// Setúbal and other units never inherit this temporary two-unit pause.
export async function envioUnidadePausado(admin: any, unidade: string, familia: FamiliaPausa): Promise<boolean> {
  if (!(UNIDADES_PAUSA_FU as readonly string[]).includes(unidade)) return false;
  const { data, error } = await admin.from('app_config').select('valor').eq('chave', CHAVE_PAUSA_FU).maybeSingle();
  if (error) throw new Error('Não foi possível verificar a pausa de envios');
  if (!data) return false;
  let config: unknown;
  try { config = typeof data.valor === 'string' ? JSON.parse(data.valor) : data.valor; }
  catch { throw new Error('Configuração de pausa inválida'); }
  if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error('Configuração de pausa inválida');
  const units = (config as Record<string, unknown>)[familia];
  if (!Array.isArray(units) || units.some(u => typeof u !== 'string' || !(UNIDADES_PAUSA_FU as readonly string[]).includes(u))) throw new Error('Configuração de pausa inválida');
  return units.includes(unidade);
}