export type VisualCRM = 'original' | 'crm2';
export const VISUAL_SESSION_KEY = 'evo-crm-visual-teste';

/** Presentation only: this value must never be read by access or data rules. */
export function resolverVisual(search: string, salvo: string | null): VisualCRM {
  const solicitado = new URLSearchParams(search).get('visual');
  if (solicitado === 'original') return 'original';
  if (solicitado === 'crm2') return 'crm2';
  return salvo === 'crm2' ? 'crm2' : 'original';
}

export function enderecoVisual(pathname: string, search: string, hash: string, visual: VisualCRM): string {
  const params = new URLSearchParams(search);
  if (visual === 'crm2') params.set('visual', 'crm2');
  else params.delete('visual');
  const query = params.toString();
  return `${pathname}${query ? `?${query}` : ''}${hash}`;
}