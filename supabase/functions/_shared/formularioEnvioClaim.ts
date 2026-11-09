// Controle de envio único dos formulários ao Telegram (formulario_envios_log).
//
// Estados por idempotency_key (um por resposta):
//   pendente  → resposta finalizada, aviso ainda não enviado (pode tentar de novo)
//   enviando  → tentativa em curso OU entrega incerta (timeout): nunca reenviar sozinho
//   enviado   → Telegram confirmou; guarda sent_at e telegram_message_id
//   sem_grupo → unidade sem grupo conectado (pode tentar de novo)
//   erro      → legado: falha confirmada (pode tentar de novo)
import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';

export const STATUS_REPETIVEIS = ['pendente', 'erro', 'sem_grupo'] as const;

export interface EnvioStore {
  /** Insere a linha se a chave ainda não existe. true = inseriu. */
  insertIfAbsent(key: string, row: Record<string, unknown>): Promise<boolean>;
  /** Atualiza só se o status atual estiver em `from`. true = atualizou (claim ganho). */
  updateIfStatus(key: string, from: readonly string[], patch: Record<string, unknown>): Promise<boolean>;
  getStatus(key: string): Promise<string | null>;
  update(key: string, patch: Record<string, unknown>): Promise<void>;
}

export type ClaimResultado = 'claimed' | 'duplicate' | 'in_progress';

/** Reserva atômica: só uma chamada por resposta segue para o Telegram. */
export async function claimEnvio(
  store: EnvioStore,
  key: string,
  base: Record<string, unknown>,
): Promise<ClaimResultado> {
  const patch = { ...base, status: 'enviando', error_message: null };
  if (await store.insertIfAbsent(key, patch)) return 'claimed';
  if (await store.updateIfStatus(key, STATUS_REPETIVEIS, patch)) return 'claimed';
  const atual = await store.getStatus(key);
  return atual === 'enviado' ? 'duplicate' : 'in_progress';
}

/** Marca a resposta como pendente sem sobrescrever estado existente. */
export async function registrarPendente(
  store: EnvioStore,
  key: string,
  base: Record<string, unknown>,
): Promise<void> {
  await store.insertIfAbsent(key, { ...base, status: 'pendente' });
}

/**
 * Timeout/rede: o Telegram pode ter entregue → incerta (não reenviar).
 * Resposta de erro do Telegram: não entregou → rejeitada (pode tentar de novo).
 */
export function classificarFalha(error: string | undefined): 'incerta' | 'rejeitada' {
  return /indispon[ií]vel temporariamente|falha de rede/i.test(error ?? '') ? 'incerta' : 'rejeitada';
}

export function supabaseEnvioStore(supabase: SupabaseClient): EnvioStore {
  const t = () => supabase.from('formulario_envios_log');
  return {
    async insertIfAbsent(key, row) {
      const { data, error } = await t()
        .upsert({ ...row, idempotency_key: key }, { onConflict: 'idempotency_key', ignoreDuplicates: true })
        .select('id');
      if (error) throw new Error(`envio_log insert: ${error.message}`);
      return (data ?? []).length > 0;
    },
    async updateIfStatus(key, from, patch) {
      const { data, error } = await t()
        .update(patch)
        .eq('idempotency_key', key)
        .in('status', from as string[])
        .select('id');
      if (error) throw new Error(`envio_log claim: ${error.message}`);
      return (data ?? []).length > 0;
    },
    async getStatus(key) {
      const { data } = await t().select('status').eq('idempotency_key', key).maybeSingle();
      return (data?.status as string | undefined) ?? null;
    },
    async update(key, patch) {
      const { error } = await t().update(patch).eq('idempotency_key', key);
      if (error) console.error('[formularioEnvio] falha ao gravar status', error.message);
    },
  };
}
