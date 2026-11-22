import { z } from 'npm:zod@3';
import { janelaEnvioFu } from './fuJanelaEnvio.ts';
import { resolveGrupoUnidade, sendTelegramMessage } from './telegram.ts';
import { enviarAvisosComerciais, grupoComercialUnico } from './fuComercialIndividual.ts';

export const FU_GRUPOS_CONFIG = 'fu_comercial_grupos_telegram';
export const FU_GRUPOS_UNIDADES = ['f3d048da-31d7-48df-b1f1-7e2a809c9a9a', 'b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6'] as const;
const schema = z.object({
  ativo: z.boolean(), unidades: z.array(z.enum(FU_GRUPOS_UNIDADES)).max(2),
  notificacoes_ativas: z.boolean().optional().default(false),
  notificacoes_unidades: z.array(z.enum(FU_GRUPOS_UNIDADES)).max(2).optional(),
  inicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
}).strict();
export async function lerPoliticaFuGrupo(admin: any) {
  const { data, error } = await admin.from('app_config').select('valor').eq('chave', FU_GRUPOS_CONFIG).maybeSingle();
  if (error) throw new Error('configuracao_fu_indisponivel');
  if (!data) return null;
  let value: unknown;
  try { value = typeof data.valor === 'string' ? JSON.parse(data.valor) : data.valor; }
  catch { throw new Error('configuracao_fu_invalida'); }
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new Error('configuracao_fu_invalida');
  return parsed.data;
}
export async function lerUnidadesFuGrupo(admin: any): Promise<Set<string>> {
  const politica = await lerPoliticaFuGrupo(admin);
  return new Set(politica?.ativo ? politica.unidades : []);
}
/** Routing protection is independent of notification readiness; missing approval never sends. */
export function notificacaoFuGrupoLiberada(politica: Awaited<ReturnType<typeof lerPoliticaFuGrupo>>, dia: string, unidade?: string) {
  return politica?.ativo === true && politica.notificacoes_ativas === true &&
    (!unidade || !politica.notificacoes_unidades || politica.notificacoes_unidades.includes(unidade as typeof FU_GRUPOS_UNIDADES[number])) &&
    typeof politica.inicio === 'string' && dia >= politica.inicio;
}
export function fuComercialNoGrupo(units: Set<string>, unit: string, tipo: string) {
  return units.has(unit) && ['D+1', 'D+7', 'D+15', 'D+30'].includes(tipo);
}
type Dependencies = { resolve?: typeof resolveGrupoUnidade; send?: typeof sendTelegramMessage };
export async function avisarFuComercialGrupo(admin: any, units: Set<string>, allowed: string[] | null,
  dryRun: boolean, now?: Date, deps: Dependencies = {}) {
  if (units.size === 0) return [];
  const window = janelaEnvioFu(now ?? new Date());
  if (!window.permitido) return [{ status: 'aguardando_janela' }];
  const politica = await lerPoliticaFuGrupo(admin);
  if (!notificacaoFuGrupoLiberada(politica, window.dia)) return [{ status: 'notificacao_bloqueada_homologacao' }];
  const results: { unidade_id?: string; status: string; pendentes?: number }[] = [];
  for (const unit of units) {
    if (!FU_GRUPOS_UNIDADES.includes(unit as typeof FU_GRUPOS_UNIDADES[number]) || (allowed && !allowed.includes(unit))) continue;
    if (!notificacaoFuGrupoLiberada(politica, window.dia, unit)) { results.push({ unidade_id: unit, status: 'notificacao_bloqueada_homologacao' }); continue; }
    const rows: any[] = [];
    for (let from = 0; ; from += 200) {
      const { data, error } = await admin.from('follow_ups')
        .select('id,tipo,data_prevista,unidade_id,leads(id,nome,telefone,unidade_id,ativo,is_matriculado,status_funil,pausado_fu,cadastrado_por)')
        .eq('unidade_id', unit).eq('status', 'pendente').in('tipo', ['D+1', 'D+7', 'D+15'])
        .gte('data_prevista', `${politica?.inicio}T00:00:00-03:00`)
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
    const group = deps.resolve ? await deps.resolve(admin, unit, ['comercial']) : await grupoComercialUnico(admin, unit);
    if (!group) { results.push({ unidade_id: unit, status: 'sem_grupo', pendentes: eligible.length }); continue; }
    if (dryRun) { results.push({ unidade_id: unit, status: 'dry_run', pendentes: eligible.length }); continue; }
    const currentWindow = janelaEnvioFu(now ?? new Date());
    if (!currentWindow.permitido) { results.push({ unidade_id: unit, status: 'aguardando_janela' }); continue; }
    const individual = await enviarAvisosComerciais(admin, unit, eligible, group, now, deps.send ?? sendTelegramMessage);
    results.push(...individual.map(r => ({ ...r, unidade_id: unit, pendentes: eligible.length })));
  }
  return results;
}