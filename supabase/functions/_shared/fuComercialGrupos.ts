import { z } from 'npm:zod@3';
import { janelaEnvioFu } from './fuJanelaEnvio.ts';
import { resolveGrupoUnidade, sendTelegramMessage } from './telegram.ts';

export const FU_GRUPOS_CONFIG = 'fu_comercial_grupos_telegram';
export const FU_GRUPOS_UNIDADES = ['f3d048da-31d7-48df-b1f1-7e2a809c9a9a', 'b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6'] as const;
const schema = z.object({ ativo: z.boolean(), unidades: z.array(z.enum(FU_GRUPOS_UNIDADES)).max(2) }).strict();
export async function lerUnidadesFuGrupo(admin: any): Promise<Set<string>> {
  const { data, error } = await admin.from('app_config').select('valor').eq('chave', FU_GRUPOS_CONFIG).maybeSingle();
  if (error) throw new Error('configuracao_fu_indisponivel');
  if (!data) return new Set();
  let value: unknown;
  try { value = typeof data.valor === 'string' ? JSON.parse(data.valor) : data.valor; }
  catch { throw new Error('configuracao_fu_invalida'); }
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new Error('configuracao_fu_invalida');
  return new Set(parsed.data.ativo ? parsed.data.unidades : []);
}
export function fuComercialNoGrupo(units: Set<string>, unit: string, tipo: string) {
  return units.has(unit) && ['D+1', 'D+7', 'D+15', 'D+30'].includes(tipo);
}
const html = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
type Dependencies = { resolve?: typeof resolveGrupoUnidade; send?: typeof sendTelegramMessage };
export async function avisarFuComercialGrupo(admin: any, units: Set<string>, allowed: string[] | null,
  dryRun: boolean, now?: Date, deps: Dependencies = {}) {
  const window = janelaEnvioFu(now ?? new Date());
  if (!window.permitido) return [{ status: 'aguardando_janela' }];
  const results: { unidade_id?: string; status: string; pendentes?: number }[] = [];
  for (const unit of units) {
    if (!FU_GRUPOS_UNIDADES.includes(unit as typeof FU_GRUPOS_UNIDADES[number]) || (allowed && !allowed.includes(unit))) continue;
    const rows: any[] = [];
    for (let from = 0; ; from += 200) {
      const { data, error } = await admin.from('follow_ups')
        .select('id,tipo,data_prevista,unidade_id,leads(id,nome,unidade_id,ativo,is_matriculado,status_funil,pausado_fu,cadastrado_por)')
        .eq('unidade_id', unit).eq('status', 'pendente').in('tipo', ['D+1', 'D+7', 'D+15'])
        .lte('data_prevista', `${window.dia}T23:59:59-03:00`).order('data_prevista').order('id').range(from, from + 199);
      if (error) throw new Error('leitura_fu_indisponivel');
      if (!Array.isArray(data)) throw new Error('leitura_fu_indisponivel');
      rows.push(...data);
      if (data.length < 200) break;
    }
    const ids = new Set<string>();
    const eligible = rows.filter(row => {
      const lead = row.leads;
      if (row.unidade_id !== unit || !lead || lead.unidade_id !== unit || !lead.ativo || lead.is_matriculado || lead.pausado_fu
        || ['convertido', 'perdido'].includes(lead.status_funil) || ids.has(row.id)) return false;
      ids.add(row.id); return true;
    });
    if (!eligible.length) { results.push({ unidade_id: unit, status: 'sem_pendencias', pendentes: 0 }); continue; }
    const group = await (deps.resolve ?? resolveGrupoUnidade)(admin, unit, ['comercial']);
    if (!group) { results.push({ unidade_id: unit, status: 'sem_grupo', pendentes: eligible.length }); continue; }
    if (dryRun) { results.push({ unidade_id: unit, status: 'dry_run', pendentes: eligible.length }); continue; }
    const currentWindow = janelaEnvioFu(now ?? new Date());
    if (!currentWindow.permitido) { results.push({ unidade_id: unit, status: 'aguardando_janela' }); continue; }
    // One atomic reservation per unit/day, shared by cron/retry/digest entrypoints.
    // Uncertain transport attempts stay reserved; never automatically resend.
    const key = `fu-comercial-telegram|${unit}|${window.dia}`;
    const { error: claimError } = await admin.from('formulario_envios_log').insert({
      idempotency_key: key, tipo_formulario: 'fu_comercial_telegram', unidade_id: unit,
      unidade: unit === FU_GRUPOS_UNIDADES[0] ? 'EVO BOA VIAGEM' : 'EVO MADALENA',
      origem: 'crm_auth', status: 'enviando',
    });
    if (claimError?.code === '23505') { results.push({ unidade_id: unit, status: 'duplicado' }); continue; }
    if (claimError) throw new Error('reserva_fu_indisponivel');
    const counts = ['D+1', 'D+7', 'D+15'].map(tipo => `${tipo}: ${eligible.filter(r => r.tipo === tipo).length}`).join(' · ');
    // Summary cannot truncate students: the complete unit-filtered list remains in CRM.
    const text = `<b>FU Comercial</b>\n${html(group.telegram_title ?? 'COMERCIAL')}\n\n<b>${eligible.length} aguardando contato</b>\n${counts}\n\nContato manual pela equipe comercial. Responsáveis e prazos estão na Operação Comercial da unidade. O aviso não confirma envio nem conclui follow-ups.`;
    let ok = false;
    try { ok = (await (deps.send ?? sendTelegramMessage)({ chat_id: group.telegram_chat_id, text,
      recipient_type: 'grupo', recipient_id: group.id, message_type: 'fu_comercial_telegram' }, admin)).ok; }
    catch { /* Keep the reservation: unknown delivery must not be resent. */ }
    await admin.from('formulario_envios_log').update({ status: ok ? 'enviado' : 'erro',
      sent_at: ok ? (now ?? new Date()).toISOString() : null, error_message: ok ? null : 'entrega_nao_confirmada_sem_reenvio' }).eq('idempotency_key', key);
    results.push({ unidade_id: unit, status: ok ? 'enviado' : 'entrega_nao_confirmada', pendentes: eligible.length });
  }
  return results;
}