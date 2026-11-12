// Pausa administrativa de envio de respostas aos grupos do Telegram, por unidade.
// Mesma chave de app_config usada pelos formulários de encerramento (notifyFormularioCore),
// para que uma única lista controle encerramentos, NPS e anamnese.
import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';

export const CHAVE_PAUSA_GRUPO = 'formularios_grupo_pausado_unidades';
export const MOTIVO_PAUSA_GRUPO = 'envio ao grupo pausado para a unidade';

const ROTULOS = ['MADALENA', 'BOA VIAGEM', 'SETUBAL'] as const;
const APELIDOS: Record<string, string> = { 'ZONA NORTE': 'MADALENA', 'ZONA SUL': 'BOA VIAGEM' };

/** Converte "EVO SETÚBAL", "Iron Madalena", "boa viagem" etc. no rótulo canônico, ou null. */
export function rotuloUnidade(nome: unknown): string | null {
  if (typeof nome !== 'string') return null;
  const n = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
  if (!n) return null;
  if (APELIDOS[n]) return APELIDOS[n];
  const sem = n.replace(/^(EVO|IRON)\s+/, '');
  if (APELIDOS[sem]) return APELIDOS[sem];
  return (ROTULOS as readonly string[]).includes(sem) ? sem : null;
}

export function unidadesPausadasLista(valor: string | null | undefined): Set<string> {
  return new Set(
    String(valor ?? '')
      .split(',')
      .map(rotuloUnidade)
      .filter((u): u is string => !!u),
  );
}

/** true = não postar no grupo desta unidade. Falha de leitura = não pausado (fail-open). */
export async function grupoUnidadePausado(supabase: SupabaseClient, nomeUnidade: unknown): Promise<boolean> {
  const rotulo = rotuloUnidade(nomeUnidade);
  if (!rotulo) return false;
  const { data, error } = await supabase.from('app_config').select('valor').eq('chave', CHAVE_PAUSA_GRUPO).maybeSingle();
  if (error) {
    console.error('[pausaGrupoUnidade] falha ao ler pausa', error.message);
    return false;
  }
  return unidadesPausadasLista(data?.valor as string | null).has(rotulo);
}
