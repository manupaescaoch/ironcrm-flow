import { authorizeCronOnly, CRON_CORS_HEADERS } from '../_shared/cronAuth.ts';
import { authenticateCronRequest } from '../_shared/cron-auth.ts';
import { adminClient } from '../_shared/telegram.ts';

/** Read-only daily mirror of active EVO (W12) members per unit. Never writes CRM records or sends messages. */
const GATEWAY = 'https://connector-gateway.lovable.dev';
const UNIDADES: { unidadeId: string; connector: string; secret: string }[] = [
  { unidadeId: '00000000-0000-0000-0000-000000000000', connector: 'udc_evo_w12_set_bal', secret: 'UDC_EVO_W12_SET_BAL_API_KEY' },
];
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CRON_CORS_HEADERS, 'Content-Type': 'application/json' } });
const chave = (p: string) => {
  let d = String(p ?? '').replace(/\D/g, '');
  if (d.length >= 12 && d.startsWith('55')) d = d.slice(2);
  return d.length >= 10 ? d.slice(0, 2) + d.slice(-8) : null;
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CRON_CORS_HEADERS });
  // Managed daily schedule, or the project's existing automation secret for manual runs.
  if (authenticateCronRequest(req)) {
    const auth = await authorizeCronOnly(req);
    if (!auth.ok) return json({ ok: false, error: auth.error }, auth.status ?? 401);
  }
  const lovKey = Deno.env.get('LOVABLE_API_KEY');
  if (!lovKey) return json({ ok: false, error: 'LOVABLE_API_KEY ausente' }, 500);
  const admin = adminClient();
  const resultado: Record<string, unknown> = {};

  for (const u of UNIDADES) {
    const connKey = Deno.env.get(u.secret);
    if (!connKey) { resultado[u.unidadeId] = { erro: 'conexao_ausente' }; continue; }
    const inicio = new Date().toISOString();
    let skip = 0, total = 0, erro: string | null = null;
    while (skip < 20000) {
      const r = await fetch(`${GATEWAY}/${u.connector}/api/v2/members?status=1&take=50&skip=${skip}`, {
        headers: { Authorization: `Bearer ${lovKey}`, 'X-Connection-Api-Key': connKey },
        signal: AbortSignal.timeout(30000),
      }).catch((e) => ({ ok: false, status: 0, text: async () => String(e) }) as any);
      if (!r.ok) { erro = `[${r.status}] ${(await r.text()).slice(0, 300)}`; break; }
      const lista = await r.json();
      if (!Array.isArray(lista) || lista.length === 0) break;
      const rows = lista.map((m: any) => {
        const tels = (m.contacts ?? []).filter((c: any) => c.idContactType === 1 || c.idContactType === 2).map((c: any) => String(c.description ?? '').trim()).filter(Boolean);
        return {
          unidade_id: u.unidadeId, evo_id: m.idMember,
          nome: `${m.firstName ?? ''} ${m.lastName ?? ''}`.trim().toUpperCase(),
          telefones: tels, chaves_telefone: [...new Set(tels.map(chave).filter(Boolean))],
          status: m.status ?? null, ultimo_acesso: m.lastAccessDate ? `${m.lastAccessDate}-03:00` : null,
          sincronizado_em: new Date().toISOString(),
        };
      });
      const { error } = await admin.from('evo_alunos_espelho').upsert(rows, { onConflict: 'unidade_id,evo_id' });
      if (error) { erro = error.message; break; }
      total += rows.length; skip += 50;
      await new Promise((r) => setTimeout(r, 400)); // EVO allows 5 calls/second
      if (lista.length < 50) break;
    }
    // Members not returned as active in a complete run are marked inactive (never deleted).
    if (!erro) await admin.from('evo_alunos_espelho').update({ status: 'NaoAtivo' }).eq('unidade_id', u.unidadeId).lt('sincronizado_em', inicio);
    resultado[u.unidadeId] = { ativos: total, erro };
  }
  return json({ ok: true, resultado });
});
