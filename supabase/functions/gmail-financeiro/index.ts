// Gmail Financeiro — HOMOLOGAÇÃO (dry-run). Lê e-mails e grava somente auditoria própria.
// Nunca cria contas, nunca envia Telegram, nunca altera e-mails. Conteúdo recebido é não confiável.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { authenticateCronRequest } from '../_shared/cron-auth.ts';
import { extrairDocumentoConta } from '../_shared/extrairDocumentoConta.ts';
import { classificarComCorrespondencia, lerXmlNfe, listarAnexos, TAMANHO_MAX } from '../_shared/gmailFinanceiroRegras.ts';
import { baixarDocumentoPorLink, extrairLinks, validarUrlDocumento } from '../_shared/gmailFinanceiroLinks.ts';
import { deveConcluirSincronizacao, selecionarMensagensPagina } from '../_shared/gmailFinanceiroPaginacao.ts';

const GW = 'https://connector-gateway.lovable.dev/google_mail/gmail/v1/users/me';
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

async function gmail(path: string, params: Record<string, string | number> = {}) {
  const query = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  const r = await fetch(`${GW}${path}${query.size ? `?${query}` : ''}`, {
    headers: { Authorization: `Bearer ${Deno.env.get('LOVABLE_API_KEY')}`, 'X-Connection-Api-Key': Deno.env.get('GOOGLE_MAIL_API_KEY') ?? '' },
    signal: AbortSignal.timeout(35000),
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`Gmail [${r.status}]: ${t.slice(0, 300)}`);
  return JSON.parse(t);
}

const bytesDeBase64Url = (data: string) => Uint8Array.from(atob(data.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
function base64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 8192) out += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(out);
}
async function sha256(bytes: Uint8Array | string): Promise<string> {
  const data = typeof bytes === 'string' ? new TextEncoder().encode(bytes) : bytes;
  const hash = await crypto.subtle.digest('SHA-256', data as BufferSource);
  return Array.from(new Uint8Array(hash), (x) => x.toString(16).padStart(2, '0')).join('');
}
const header = (m: any, n: string) => m.payload?.headers?.find((h: any) => h.name.toLowerCase() === n)?.value ?? null;
const dataValida = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;

const Body = z.object({
  acao: z.enum(['status', 'testar', 'testar_duplicidade', 'sincronizar', 'salvar']),
  marcador: z.string().max(100).nullable().optional(),
  consulta: z.string().min(3).max(500).optional(),
  ativo: z.boolean().optional(),
  horarios: z.array(z.string().regex(/^\d{2}:\d{2}$/)).max(6).optional(),
  dias: z.number().int().min(1).max(30).optional(),
  limite_emails: z.number().int().min(1).max(2000).optional(),
  limite_paginas: z.number().int().min(1).max(100).optional(),
});

async function registrarAutenticacao() {
  const prof = await gmail('/profile');
  await admin.from('gmail_financeiro_config').update({
    email_conta: prof.emailAddress, autenticacao_status: 'conectada', autenticacao_verificada_em: new Date().toISOString(),
    ultima_history_id: prof.historyId ?? null, updated_at: new Date().toISOString(),
  }).eq('id', 1);
  return prof;
}

type Stats = { emails: number; encontrados: number; docs: number; links: number; ia: number; duplicidades: number; pendencias: number; paginas: number; falhas: number };

async function processarDocumento(opts: {
  bytes: Uint8Array; mime: string; nome: string; meta: Record<string, unknown>; anexoId: string;
  origem: 'anexo' | 'link'; urlOrigem?: string; cfg: any; unidades: any[]; execucaoId: string; stats: Stats;
}) {
  const { bytes, mime, nome, meta, anexoId, origem, urlOrigem, cfg, unidades, execucaoId, stats } = opts;
  const row: Record<string, unknown> = {
    ...meta, anexo_id: anexoId.slice(0, 200), nome_arquivo: nome, mime, origem, url_origem: urlOrigem ?? null, execucao_id: execucaoId,
  };
  try {
    if (bytes.length > TAMANHO_MAX) throw new Error('Arquivo maior que 10 MB');
    const hash = await sha256(bytes);
    row.sha256 = hash;
    const { data: igual } = await admin.from('gmail_financeiro_documentos').select('id').eq('sha256', hash).neq('message_id', String(meta.message_id)).limit(1);
    if (igual?.length) {
      Object.assign(row, { status: 'duplicado', motivo: 'Mesmo arquivo já recebido anteriormente' });
      stats.duplicidades++;
    } else {
      let dados: any = null;
      const b64 = base64(bytes);
      if (mime.includes('xml')) {
        const txt = new TextDecoder().decode(bytes);
        dados = lerXmlNfe(txt);
        row.metodo_extracao = dados ? 'xml' : 'ia';
        if (!dados) {
          stats.ia++;
          const r = await extrairDocumentoConta({ xmlText: txt, mimeType: mime });
          if (!r.ok) throw new Error(r.error);
          dados = r.dados;
        }
      } else {
        stats.ia++;
        row.metodo_extracao = 'ia';
        const r = await extrairDocumentoConta({ base64: b64, mimeType: mime, fileName: nome });
        if (!r.ok) throw new Error(r.error);
        dados = r.dados;
      }
      const { data: correspondencias, error: erroCorrespondencia } = await admin.rpc('gmail_financeiro_correspondencia', {
        _unidade_id: cfg.unidade_id,
        _linha: dados?.linha_digitavel ?? null,
        _barras: dados?.codigo_barras ?? null,
        _chave: dados?.chave_nfe ?? null,
        _fornecedor: dados?.cpf_cnpj ?? null,
        _numero: dados?.numero_documento ?? null,
        _valor: typeof dados?.valor === 'number' ? dados.valor : null,
        _vencimento: dataValida(dados?.data_vencimento),
      });
      if (erroCorrespondencia) throw new Error(`Falha na conferência de duplicidade: ${erroCorrespondencia.message}`);
      const corr = correspondencias?.[0] ?? null;
      const c = classificarComCorrespondencia(dados, unidades ?? [], cfg.unidade_id, corr);
      Object.assign(row, { dados, status: c.status, motivo: c.motivo, unidade_id: c.unidade_id, conta_correspondente: c.conta_id });
      if (c.status === 'duplicado') stats.duplicidades++;
      if (['sem_unidade', 'possivel_vinculo', 'ilegivel'].includes(c.status)) stats.pendencias++;
    }
  } catch (e) {
    Object.assign(row, { status: 'erro', motivo: String((e as Error).message).slice(0, 300) });
    stats.falhas++;
  }
  const { error } = await admin.from('gmail_financeiro_documentos').upsert(row, { onConflict: 'message_id,anexo_id' });
  if (error) throw new Error(`Falha ao salvar auditoria: ${error.message}`);
}

async function processarMensagem(id: string, cfg: any, unidades: any[], execucaoId: string, stats: Stats) {
  const { data: anterior } = await admin.from('gmail_financeiro_mensagens').select('tentativas').eq('message_id', id).maybeSingle();
  await admin.from('gmail_financeiro_mensagens').upsert({
    message_id: id, status: 'aguardando', tentativas: (anterior?.tentativas ?? 0) + 1,
    execucao_id: execucaoId, atualizado_em: new Date().toISOString(), erro: null,
  });
  try {
    const m = await gmail(`/messages/${id}`, { format: 'full' });
    const meta = {
      message_id: id, remetente: header(m, 'from'), assunto: header(m, 'subject'),
      recebido_em: new Date(Number(m.internalDate)).toISOString(), link_email: `https://mail.google.com/mail/u/0/#all/${id}`,
    };
    const anexos = listarAnexos(m.payload);
    const links = extrairLinks(m.payload).filter((url) => {
      const autorizado = validarUrlDocumento(url, cfg.dominios_links ?? []).ok;
      return autorizado || /boleto|fatura|invoice|cobran|document|segunda|vencimento|(?:^|[\/_?&=-])nf-?e(?:[\/_?&=-]|$)/i.test(url);
    });
    stats.docs += anexos.length;
    stats.links += links.length;

    for (const a of anexos) {
      if (a.size > TAMANHO_MAX) {
        await admin.from('gmail_financeiro_documentos').upsert({ ...meta, anexo_id: a.attachmentId.slice(0, 200), nome_arquivo: a.filename, mime: a.mimeType, status: 'conferencia_manual', motivo: 'Anexo maior que 10 MB', origem: 'anexo', execucao_id: execucaoId }, { onConflict: 'message_id,anexo_id' });
        stats.pendencias++;
        continue;
      }
      const att = await gmail(`/messages/${id}/attachments/${a.attachmentId}`);
      await processarDocumento({ bytes: bytesDeBase64Url(att.data), mime: a.mimeType, nome: a.filename, meta, anexoId: a.attachmentId, origem: 'anexo', cfg, unidades, execucaoId, stats });
    }

    for (const url of links) {
      const anexoId = `link:${(await sha256(url)).slice(0, 48)}`;
      const validacao = validarUrlDocumento(url, cfg.dominios_links ?? []);
      if (!validacao.ok) {
        await admin.from('gmail_financeiro_documentos').upsert({ ...meta, anexo_id: anexoId, nome_arquivo: 'Documento disponibilizado por link', status: 'conferencia_manual', motivo: validacao.motivo, origem: 'link', url_origem: url.slice(0, 2048), execucao_id: execucaoId }, { onConflict: 'message_id,anexo_id' });
        stats.pendencias++;
        continue;
      }
      const nome = decodeURIComponent(new URL(url).pathname.split('/').pop() || 'documento-por-link.pdf').slice(0, 240);
      const r = await baixarDocumentoPorLink(url, cfg.dominios_links ?? []);
      if (!r.ok) {
        await admin.from('gmail_financeiro_documentos').upsert({ ...meta, anexo_id: anexoId, nome_arquivo: nome, status: 'conferencia_manual', motivo: r.motivo, origem: 'link', url_origem: url.slice(0, 2048), execucao_id: execucaoId }, { onConflict: 'message_id,anexo_id' });
        stats.pendencias++;
        continue;
      }
      await processarDocumento({ bytes: r.bytes, mime: r.mime, nome, meta, anexoId, origem: 'link', urlOrigem: r.urlFinal.slice(0, 2048), cfg, unidades, execucaoId, stats });
    }

    if (!anexos.length && !links.length) {
      await admin.from('gmail_financeiro_documentos').upsert({ ...meta, anexo_id: '', status: 'sem_anexo', motivo: 'Nenhum anexo ou link financeiro localizado', origem: 'anexo', execucao_id: execucaoId }, { onConflict: 'message_id,anexo_id' });
    }
    const { count: falhas } = await admin.from('gmail_financeiro_documentos').select('id', { count: 'exact', head: true }).eq('message_id', id).eq('status', 'erro');
    if (falhas) throw new Error(`${falhas} documento(s) desta mensagem precisam de nova tentativa`);
    await admin.from('gmail_financeiro_mensagens').update({ status: 'processada', processado_em: new Date().toISOString(), history_id: m.historyId ?? null, proxima_tentativa_em: null, erro: null, atualizado_em: new Date().toISOString() }).eq('message_id', id);
    stats.emails++;
  } catch (e) {
    const msg = String((e as Error).message).slice(0, 400);
    const tentativas = (anterior?.tentativas ?? 0) + 1;
    const esperaMin = Math.min(360, 15 * tentativas);
    await admin.from('gmail_financeiro_mensagens').update({ status: 'erro', erro: msg, proxima_tentativa_em: new Date(Date.now() + esperaMin * 60000).toISOString(), atualizado_em: new Date().toISOString() }).eq('message_id', id);
    stats.falhas++;
  }
}

async function sincronizar(origem: string, dias: number) {
  const { data: cfg, error: cfgErro } = await admin.from('gmail_financeiro_config').select('*').eq('id', 1).single();
  if (cfgErro || !cfg) return { erro: 'Configuração de homologação não encontrada.' };
  const { data: exec, error: lockErr } = await admin.from('gmail_financeiro_execucoes').insert({ origem, limite_emails: cfg.limite_emails }).select('id').single();
  if (lockErr || !exec) return { erro: 'Já existe uma sincronização em andamento.' };
  const inicio = Date.now();
  const stats: Stats = { emails: 0, encontrados: 0, docs: 0, links: 0, ia: 0, duplicidades: 0, pendencias: 0, paginas: 0, falhas: 0 };
  let status = 'ok';
  let erroGeral: string | null = null;
  let concluida = false;
  try {
    await registrarAutenticacao();
    const { data: unidades } = await admin.from('unidades').select('id, nome, cnpj');
    const { data: retentativas } = await admin.from('gmail_financeiro_mensagens').select('message_id').eq('status', 'erro').lte('proxima_tentativa_em', new Date().toISOString()).order('atualizado_em').limit(cfg.limite_emails);
    const filaRetentativas = (retentativas ?? []).map((m) => m.message_id);
    const processadosNestaExecucao = new Set<string>();
    const incremental = cfg.ultima_sync_em ? `after:${Math.floor((new Date(cfg.ultima_sync_em).getTime() - 86400000) / 1000)}` : `newer_than:${dias}d`;
    const consulta = cfg.checkpoint_ativa ? cfg.checkpoint_consulta : `${cfg.marcador ? `label:"${String(cfg.marcador).replace(/"/g, '')}" ` : ''}${cfg.consulta} ${origem === 'cron' ? incremental : `newer_than:${dias}d`}`;
    let token: string | null = cfg.checkpoint_ativa ? cfg.checkpoint_token : null;
    await admin.from('gmail_financeiro_config').update({ checkpoint_ativa: true, checkpoint_token: token, checkpoint_consulta: consulta, checkpoint_iniciada_em: cfg.checkpoint_iniciada_em ?? new Date().toISOString() }).eq('id', 1);

    for (const id of filaRetentativas) {
      if (stats.encontrados >= cfg.limite_emails) break;
      stats.encontrados++;
      processadosNestaExecucao.add(id);
      await processarMensagem(id, cfg, unidades ?? [], exec.id, stats);
    }

    while (stats.paginas < cfg.limite_paginas && stats.encontrados < cfg.limite_emails) {
      const restante = cfg.limite_emails - stats.encontrados;
      const tamanho = Math.min(cfg.tamanho_pagina, restante);
      const params: Record<string, string | number> = { maxResults: tamanho, q: consulta };
      if (token) params.pageToken = token;
      const lista = await gmail('/messages', params);
      const ids: string[] = (lista.messages ?? []).map((m: any) => m.id);
      const unicos = selecionarMensagensPagina(ids, processadosNestaExecucao, cfg.limite_emails - stats.encontrados);
      stats.encontrados += unicos.length;
      stats.paginas++;
      await admin.from('gmail_financeiro_execucoes').update({ paginas: stats.paginas, emails_encontrados: stats.encontrados, total_estimado: lista.resultSizeEstimate ?? null, cursor_token: token }).eq('id', exec.id);
      for (const id of unicos) {
        processadosNestaExecucao.add(id);
        const { data: pronta } = await admin.from('gmail_financeiro_mensagens').select('status').eq('message_id', id).maybeSingle();
        if (pronta?.status === 'processada') continue;
        await processarMensagem(id, cfg, unidades ?? [], exec.id, stats);
      }
      token = lista.nextPageToken ?? null;
      await admin.from('gmail_financeiro_config').update({ checkpoint_token: token }).eq('id', 1);
      if (!token) { concluida = true; break; }
    }
    if (!concluida && deveConcluirSincronizacao(token, stats.paginas)) concluida = true;
    if (concluida) {
      await admin.from('gmail_financeiro_config').update({ checkpoint_ativa: false, checkpoint_token: null, checkpoint_consulta: null, checkpoint_iniciada_em: null, ultima_sync_em: new Date().toISOString() }).eq('id', 1);
    } else status = 'parcial';
    if (stats.falhas) status = concluida ? 'ok_com_erros' : 'parcial_com_erros';
  } catch (e) {
    status = 'erro';
    erroGeral = String((e as Error).message).slice(0, 500);
    await admin.from('gmail_financeiro_config').update({ autenticacao_status: erroGeral.startsWith('Gmail') ? 'falha' : cfg.autenticacao_status }).eq('id', 1);
  }
  await admin.from('gmail_financeiro_execucoes').update({
    status, finalizado_em: new Date().toISOString(), emails: stats.emails, emails_encontrados: stats.encontrados,
    documentos: stats.docs + stats.links, documentos_link: stats.links, chamadas_ia: stats.ia, paginas: stats.paginas,
    duplicidades: stats.duplicidades, pendencias: stats.pendencias, duracao_ms: Date.now() - inicio,
    erro: erroGeral ?? (stats.falhas ? `${stats.falhas} falha(s) registrada(s) para retentativa` : null), cursor_token: null,
  }).eq('id', exec.id);
  return { ok: status !== 'erro', status, emails: stats.emails, emails_encontrados: stats.encontrados, documentos: stats.docs + stats.links, documentos_link: stats.links, chamadas_ia: stats.ia, paginas: stats.paginas, duplicidades: stats.duplicidades, pendencias: stats.pendencias, falhas: stats.falhas, retomada_pendente: !concluida && status !== 'erro', duracao_ms: Date.now() - inicio, erro: erroGeral };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  await admin.from('gmail_financeiro_execucoes').update({ status: 'interrompida', finalizado_em: new Date().toISOString(), erro: 'Execução interrompida; checkpoint preservado para retomada' }).eq('status', 'executando').lt('iniciado_em', new Date(Date.now() - 15 * 60000).toISOString());

  let body: unknown = {};
  try { body = await req.json(); } catch { /* vazio */ }
  if ((body as any)?.origem === 'cron') {
    const f = authenticateCronRequest(req); if (f) return f;
    const { data: cfg } = await admin.from('gmail_financeiro_config').select('ativo').eq('id', 1).single();
    if (!cfg?.ativo) return json({ ok: true, ignorado: 'monitoramento em homologação desligado' });
    return json(await sincronizar('cron', 7));
  }

  const token = req.headers.get('Authorization')?.replace('Bearer ', '');
  if (!token) return json({ error: 'Não autorizado' }, 401);
  const { data: u } = await admin.auth.getUser(token);
  if (!u?.user) return json({ error: 'Não autorizado' }, 401);
  const { data: ok } = await admin.rpc('seguranca_admin_geral', { _uid: u.user.id });
  if (ok !== true) return json({ error: 'Acesso restrito ao administrador geral' },        403);

  const p = Body.safeParse(body);
  if (!p.success) return json({ error: p.error.flatten().fieldErrors }, 400);
  const b = p.data;
  if (b.acao === 'testar_duplicidade') {
    const { data: conta } = await admin.from('contas_pagar').select('id,unidade_id,linha_digitavel').eq('unidade_id', '00000000-0000-0000-0000-000000000000').not('linha_digitavel', 'is', null).order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (!conta?.linha_digitavel) return json({ ok: false, erro: 'Nenhuma cobrança histórica com linha digitável para o teste.' });
    const { data, error } = await admin.rpc('gmail_financeiro_correspondencia', { _unidade_id: conta.unidade_id, _linha: conta.linha_digitavel });
    if (error) return json({ ok: false, erro: error.message });
    return json({ ok: data?.[0]?.tipo === 'duplicado' && data?.[0]?.conta_id === conta.id, bloqueada: data?.[0]?.tipo === 'duplicado', historico_consultado: true });
  }
  if (b.acao === 'testar' || b.acao === 'status') {
    try { const prof = await registrarAutenticacao(); return json({ ok: true, email: prof.emailAddress, autenticacao: 'conectada' }); }
    catch (e) {
      await admin.from('gmail_financeiro_config').update({ autenticacao_status: 'falha', autenticacao_verificada_em: new Date().toISOString() }).eq('id', 1);
      return json({ ok: false, erro: (e as Error).message });
    }
  }
  if (b.acao === 'salvar') {
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString(), updated_by: u.user.id };
    if (b.marcador !== undefined) patch.marcador = b.marcador?.trim() || null;
    if (b.consulta) patch.consulta = b.consulta;
    if (b.ativo !== undefined) patch.ativo = b.ativo;
    if (b.horarios) patch.horarios = b.horarios;
    if (b.limite_emails) patch.limite_emails = b.limite_emails;
    if (b.limite_paginas) patch.limite_paginas = b.limite_paginas;
    if (b.consulta || b.marcador !== undefined) Object.assign(patch, { checkpoint_ativa: false, checkpoint_token: null, checkpoint_consulta: null, checkpoint_iniciada_em: null });
    const { error } = await admin.from('gmail_financeiro_config').update(patch).eq('id', 1);
    return error ? json({ error: error.message }, 500) : json({ ok: true });
  }
  if (b.acao === 'sincronizar') return json(await sincronizar('manual', b.dias ?? 7));
  return json({ ok: true });
});
