// Gmail Financeiro — HOMOLOGAÇÃO (dry-run). Só lê e-mails; nunca cria contas, nunca envia Telegram,
// nunca altera e-mails. Conteúdo de e-mail/anexo é dado não confiável.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { authenticateCronRequest } from '../_shared/cron-auth.ts';
import { extrairDocumentoConta } from '../_shared/extrairDocumentoConta.ts';
import { classificar, lerXmlNfe, listarAnexos, TAMANHO_MAX } from '../_shared/gmailFinanceiroRegras.ts';

const GW = 'https://connector-gateway.lovable.dev/google_mail/gmail/v1/users/me';
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

async function gmail(path: string) {
  const r = await fetch(`${GW}${path}`, { headers: { Authorization: `Bearer ${Deno.env.get('LOVABLE_API_KEY')}`, 'X-Connection-Api-Key': Deno.env.get('GOOGLE_MAIL_API_KEY') ?? '' } });
  const t = await r.text();
  if (!r.ok) throw new Error(`Gmail [${r.status}]: ${t.slice(0, 300)}`);
  return JSON.parse(t);
}
const b64url = (s: string) => s.replace(/-/g, '+').replace(/_/g, '/');
async function sha256(b64: string) {
  const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bin)), (x) => x.toString(16).padStart(2, '0')).join('');
}
const header = (m: any, n: string) => m.payload?.headers?.find((h: any) => h.name.toLowerCase() === n)?.value ?? null;

const Body = z.object({
  acao: z.enum(['status', 'testar', 'sincronizar', 'salvar']),
  marcador: z.string().max(100).nullable().optional(),
  consulta: z.string().min(3).max(500).optional(),
  ativo: z.boolean().optional(),
  horarios: z.array(z.string().regex(/^\d{2}:\d{2}$/)).max(6).optional(),
  dias: z.number().int().min(1).max(30).optional(),
});

async function sincronizar(origem: string, dias: number) {
  const { data: cfg } = await admin.from('gmail_financeiro_config').select('*').eq('id', 1).single();
  const { data: exec, error: lockErr } = await admin.from('gmail_financeiro_execucoes').insert({ origem }).select('id').single();
  if (lockErr) return { erro: 'Já existe uma sincronização em andamento.' };
  // libera trava esquecida (>15 min)
  let emails = 0, docs = 0, ia = 0;
  try {
    const { data: unidades } = await admin.from('unidades').select('id, nome, cnpj');
    const q = `${cfg.marcador ? `label:"${cfg.marcador.replace(/"/g, '')}" ` : ''}${cfg.consulta} newer_than:${dias}d`;
    const lista = await gmail(`/messages?maxResults=25&q=${encodeURIComponent(q)}`);
    for (const { id } of lista.messages ?? []) {
      const { count } = await admin.from('gmail_financeiro_documentos').select('id', { count: 'exact', head: true }).eq('message_id', id);
      if (count) continue; // já processado
      emails++;
      const m = await gmail(`/messages/${id}?format=full`);
      const meta = { message_id: id, remetente: header(m, 'from'), assunto: header(m, 'subject'), recebido_em: new Date(Number(m.internalDate)).toISOString(), link_email: `https://mail.google.com/mail/u/0/#all/${id}` };
      const anexos = listarAnexos(m.payload);
      if (!anexos.length) {
        await admin.from('gmail_financeiro_documentos').upsert({ ...meta, status: 'sem_anexo', motivo: 'Sem anexo financeiro (possível link): conferência manual, link não acessado' }, { onConflict: 'message_id,anexo_id', ignoreDuplicates: true });
        continue;
      }
      for (const a of anexos) {
        docs++;
        const row: Record<string, unknown> = { ...meta, anexo_id: a.attachmentId.slice(0, 200), nome_arquivo: a.filename, mime: a.mimeType };
        try {
          if (a.size > TAMANHO_MAX) throw new Error('Arquivo maior que 10 MB');
          const att = await gmail(`/messages/${id}/attachments/${a.attachmentId}`);
          const b64 = b64url(att.data);
          const hash = await sha256(b64);
          row.sha256 = hash;
          const { data: igual } = await admin.from('gmail_financeiro_documentos').select('id').eq('sha256', hash).limit(1);
          if (igual?.length) { Object.assign(row, { status: 'duplicado', motivo: 'Mesmo arquivo já recebido' }); }
          else {
            let dados: any = null;
            if (a.mimeType.includes('xml')) {
              const txt = new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
              dados = lerXmlNfe(txt); row.metodo_extracao = dados ? 'xml' : 'ia';
              if (!dados) { ia++; const r = await extrairDocumentoConta({ xmlText: txt, mimeType: a.mimeType }); dados = r.ok ? r.dados : null; }
            } else { ia++; row.metodo_extracao = 'ia'; const r = await extrairDocumentoConta({ base64: b64, mimeType: a.mimeType, fileName: a.filename }); if (!r.ok) throw new Error(r.error); dados = r.dados; }
            const { data: contas } = await admin.from('contas_pagar').select('id, valor, data_vencimento, linha_digitavel, codigo_barras, chave_nfe, numero_fatura, fornecedor_documento, status').eq('unidade_id', cfg.unidade_id).is('deleted_at', null).limit(3000);
            const c = classificar(dados, unidades ?? [], cfg.unidade_id, contas ?? []);
            Object.assign(row, { dados, status: c.status, motivo: c.motivo, unidade_id: c.unidade_id, conta_correspondente: c.conta_id });
          }
        } catch (e) { Object.assign(row, { status: 'erro', motivo: String((e as Error).message).slice(0, 300) }); }
        await admin.from('gmail_financeiro_documentos').upsert(row, { onConflict: 'message_id,anexo_id', ignoreDuplicates: true });
      }
    }
    await admin.from('gmail_financeiro_execucoes').update({ status: 'ok', finalizado_em: new Date().toISOString(), emails, documentos: docs, chamadas_ia: ia }).eq('id', exec.id);
    await admin.from('gmail_financeiro_config').update({ ultima_sync_em: new Date().toISOString() }).eq('id', 1);
    return { ok: true, emails, documentos: docs, chamadas_ia: ia };
  } catch (e) {
    const msg = String((e as Error).message).slice(0, 500);
    await admin.from('gmail_financeiro_execucoes').update({ status: 'erro', finalizado_em: new Date().toISOString(), emails, documentos: docs, chamadas_ia: ia, erro: msg }).eq('id', exec.id);
    return { erro: msg };
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  // libera travas antigas
  await admin.from('gmail_financeiro_execucoes').update({ status: 'interrompida', finalizado_em: new Date().toISOString() }).eq('status', 'executando').lt('iniciado_em', new Date(Date.now() - 15 * 60000).toISOString());

  let body: unknown = {};
  try { body = await req.json(); } catch { /* vazio */ }
  if ((body as any)?.origem === 'cron') {
    const f = authenticateCronRequest(req); if (f) return f;
    const { data: cfg } = await admin.from('gmail_financeiro_config').select('ativo').eq('id', 1).single();
    if (!cfg?.ativo) return json({ ok: true, ignorado: 'monitoramento desligado' });
    return json(await sincronizar('cron', 2));
  }

  const token = req.headers.get('Authorization')?.replace('Bearer ', '');
  if (!token) return json({ error: 'Não autorizado' }, 401);
  const { data: u } = await admin.auth.getUser(token);
  if (!u?.user) return json({ error: 'Não autorizado' }, 401);
  const { data: ok } = await admin.rpc('seguranca_admin_geral', { _uid: u.user.id });
  if (ok !== true) return json({ error: 'Acesso restrito ao administrador geral' }, 403);

  const p = Body.safeParse(body);
  if (!p.success) return json({ error: p.error.flatten().fieldErrors }, 400);
  const b = p.data;
  if (b.acao === 'testar') {
    try { const prof = await gmail('/profile'); return json({ ok: true, email: prof.emailAddress }); }
    catch (e) { return json({ ok: false, erro: (e as Error).message }); }
  }
  if (b.acao === 'salvar') {
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString(), updated_by: u.user.id };
    if (b.marcador !== undefined) patch.marcador = b.marcador?.trim() || null;
    if (b.consulta) patch.consulta = b.consulta;
    if (b.ativo !== undefined) patch.ativo = b.ativo;
    if (b.horarios) patch.horarios = b.horarios;
    const { error } = await admin.from('gmail_financeiro_config').update(patch).eq('id', 1);
    return error ? json({ error: error.message }, 500) : json({ ok: true });
  }
  if (b.acao === 'sincronizar') return json(await sincronizar('manual', b.dias ?? 7));
  return json({ ok: true });
});
