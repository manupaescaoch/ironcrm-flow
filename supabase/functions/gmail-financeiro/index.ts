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
import { janelaAssistida, lerGmailSeguro, previaDocumento, validarControles } from '../_shared/gmailFinanceiroHomologacao.ts';
import { extracaoValidada, previaPar, sugerirClassificacao } from '../_shared/gmailFinanceiroV4.ts';

const GW = 'https://connector-gateway.lovable.dev/google_mail/gmail/v1/users/me';
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

type Conta = { chave: string; secret: string; prefixo: string; emailEsperado?: string; marcador?: string };
const CONTA_FIN: Conta = { chave: 'financeiro', secret: 'GOOGLE_MAIL_API_KEY', prefixo: '' };
let contaAtual: Conta = CONTA_FIN;
async function carregarConta(chave: string): Promise<Conta> {
  if (chave === 'financeiro') return CONTA_FIN;
  const { data } = await admin.from('gmail_financeiro_contas').select('chave,secret_nome,email_esperado,marcador_obrigatorio').eq('chave', chave).maybeSingle();
  if (!data) throw new Error('Conta Gmail não cadastrada');
  return { chave: data.chave, secret: data.secret_nome, prefixo: `${data.chave}:`, emailEsperado: data.email_esperado, marcador: data.marcador_obrigatorio };
}
const idGmail = (dbId: string) => dbId.includes(':') ? dbId.slice(dbId.indexOf(':') + 1) : dbId;
const contaDoId = (dbId: string) => dbId.includes(':') ? dbId.slice(0, dbId.indexOf(':')) : 'financeiro';

async function gmail(path: string, params: Record<string, string | number> = {}) {
  const query = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  const key = Deno.env.get(contaAtual.secret);
  const lovable = Deno.env.get('LOVABLE_API_KEY');
  if (!key || !lovable) throw new Error('Conexão Gmail indisponível no servidor');
  return lerGmailSeguro(`${GW}${path}${query.size ? `?${query}` : ''}`, { Authorization: `Bearer ${lovable}`, 'X-Connection-Api-Key': key });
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
  acao: z.enum(['status', 'testar', 'testar_duplicidade', 'sincronizar', 'salvar', 'detalhar', 'original', 'reprocessar', 'contas']),
  documento_id: z.string().uuid().optional(),
  conta: z.enum(['financeiro', 'pessoal']).optional(),
  criar_contas: z.boolean().optional(),
  notificar_telegram: z.boolean().optional(),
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
  if (contaAtual.chave !== 'financeiro') {
    const confere = String(prof.emailAddress).toLowerCase() === String(contaAtual.emailEsperado).toLowerCase();
    await admin.from('gmail_financeiro_contas').update({ email_conta: prof.emailAddress, autenticacao_status: confere ? 'conectada' : 'conta_divergente', autenticacao_verificada_em: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('chave', contaAtual.chave);
    if (!confere) throw new Error('Gmail conectado não corresponde à conta autorizada');
    return prof;
  }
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
      const { data: cache } = await admin.from('gmail_financeiro_documentos').select('dados,metodo_extracao,status').eq('message_id', String(meta.message_id)).eq('anexo_id', anexoId.slice(0, 200)).eq('sha256', hash).maybeSingle();
      let dados: any = cache?.status !== 'erro' ? cache?.dados : null;
      const b64 = base64(bytes);
      if (dados) {
        row.metodo_extracao = cache?.metodo_extracao;
      } else if (mime.includes('xml')) {
        const txt = new TextDecoder().decode(bytes);
        dados = lerXmlNfe(txt);
        row.metodo_extracao = dados ? 'xml' : 'ia';
        if (!dados) {
          stats.ia++;
          dados = await extracaoValidada(() => extrairDocumentoConta({ xmlText: txt, mimeType: mime }));
        }
      } else {
        stats.ia++;
        row.metodo_extracao = 'ia';
        dados = await extracaoValidada(() => extrairDocumentoConta({ base64: b64, mimeType: mime, fileName: nome }));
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
      if (c.status === 'simulado' && c.unidade_id === cfg.unidade_id) {
        const { data: tg, error: erroTg } = await admin.rpc('gmail_financeiro_correspondencia_telegram', {
          _unidade_id: cfg.unidade_id, _linha: dados?.linha_digitavel ?? null, _barras: dados?.codigo_barras ?? null, _chave: dados?.chave_nfe ?? null,
        });
        if (erroTg) throw new Error(`Falha na conferência com o Telegram: ${erroTg.message}`);
        if (tg?.[0]) {
          Object.assign(row, { status: 'duplicado', motivo: 'Mesmo documento já recebido pelo Telegram de Contas a Pagar', telegram_doc_correspondente: tg[0].telegram_doc_id, conta_correspondente: tg[0].conta_id ?? null });
          stats.duplicidades++;
        }
      }
      if (row.status === 'simulado' && c.unidade_id === cfg.unidade_id) {
        const { data: aud, error: erroAud } = await admin.rpc('gmail_financeiro_correspondencia_auditoria', {
          _unidade_id: cfg.unidade_id, _message_id: String(meta.message_id), _anexo_id: anexoId.slice(0, 200),
          _fornecedor: dados?.cpf_cnpj ?? null, _valor: typeof dados?.valor === 'number' ? dados.valor : null,
          _vencimento: dataValida(dados?.data_vencimento), _numero: dados?.numero_documento ?? null,
          _linha: dados?.linha_digitavel ?? null, _chave: dados?.chave_nfe ?? null,
        });
        if (erroAud) throw new Error(`Falha na correspondência entre documentos: ${erroAud.message}`);
        const a = aud?.[0];
        if (a) {
          Object.assign(row, { status: a.tipo === 'duplicado' ? 'duplicado' : 'possivel_vinculo', documento_correspondente: a.documento_id,
            motivo: a.tipo === 'duplicado' ? 'Mesma cobrança já registrada na auditoria Gmail' : a.divergente ? 'Possível mesma obrigação na auditoria com valor divergente' : 'Possível nota/boleto da mesma obrigação na auditoria Gmail' });
          if (a.tipo === 'duplicado') stats.duplicidades++; else stats.pendencias++;
        }
      }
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
  const gid = idGmail(id);
  const { data: anterior } = await admin.from('gmail_financeiro_mensagens').select('tentativas').eq('message_id', id).maybeSingle();
  await admin.from('gmail_financeiro_mensagens').upsert({
    message_id: id, status: 'aguardando', tentativas: (anterior?.tentativas ?? 0) + 1,
    execucao_id: execucaoId, atualizado_em: new Date().toISOString(), erro: null, conta_origem: contaAtual.chave,
  });
  try {
    const m = await gmail(`/messages/${gid}`, { format: 'full' });
    const meta = {
      message_id: id, remetente: header(m, 'from'), assunto: header(m, 'subject'),
      recebido_em: new Date(Number(m.internalDate)).toISOString(), conta_origem: contaAtual.chave,
      link_email: contaAtual.chave === 'financeiro' ? `https://mail.google.com/mail/u/0/#all/${gid}` : `https://mail.google.com/mail/?authuser=${encodeURIComponent(contaAtual.emailEsperado ?? '')}#all/${gid}`,
    };
    const anexos = listarAnexos(m.payload);
    const links = extrairLinks(m.payload).filter((url) => {
      const autorizado = validarUrlDocumento(url, cfg.dominios_links ?? []).ok;
      return autorizado || /boleto|fatura|invoice|cobran|document|segunda|vencimento|(?:^|[\/_?&=-])nf-?e(?:[\/_?&=-]|$)|\/pdf(?:[?#]|$)|\.pdf(?:[?#]|$)/i.test(url);
    });
    stats.docs += anexos.length;
    stats.links += links.length;

    for (const a of anexos) {
      if (a.size > TAMANHO_MAX) {
        await admin.from('gmail_financeiro_documentos').upsert({ ...meta, anexo_id: a.attachmentId.slice(0, 200), nome_arquivo: a.filename, mime: a.mimeType, status: 'conferencia_manual', motivo: 'Anexo maior que 10 MB', origem: 'anexo', execucao_id: execucaoId }, { onConflict: 'message_id,anexo_id' });
        stats.pendencias++;
        continue;
      }
      const att = await gmail(`/messages/${gid}/attachments/${a.attachmentId}`);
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

async function sincronizar(origem: string, dias: number, chaveConta = 'financeiro') {
  const { data: cfgBase, error: cfgErro } = await admin.from('gmail_financeiro_config').select('*').eq('id', 1).single();
  if (cfgErro || !cfgBase) return { erro: 'Configuração de homologação não encontrada.' };
  let cfg: any = cfgBase;
  try { contaAtual = await carregarConta(chaveConta); } catch (e) { return { erro: (e as Error).message }; }
  const extra = contaAtual.chave !== 'financeiro';
  // Conta extra: estado próprio de checkpoint; marcador obrigatório substitui o marcador da conta financeiro.
  if (extra) {
    const { data: est } = await admin.from('gmail_financeiro_contas').select('*').eq('chave', contaAtual.chave).single();
    cfg = { ...cfgBase, marcador: contaAtual.marcador, checkpoint_ativa: est.checkpoint_ativa, checkpoint_token: est.checkpoint_token, checkpoint_consulta: est.checkpoint_consulta, ultima_sync_em: est.ultima_sync_em, checkpoint_iniciada_em: null };
  }
  const salvarEstado = (patch: Record<string, unknown>) => extra
    ? admin.from('gmail_financeiro_contas').update({ ...Object.fromEntries(Object.entries(patch).filter(([k]) => k !== 'checkpoint_iniciada_em')), updated_at: new Date().toISOString() }).eq('chave', contaAtual.chave)
    : admin.from('gmail_financeiro_config').update(patch).eq('id', 1);
  const { data: exec, error: lockErr } = await admin.from('gmail_financeiro_execucoes').insert({ origem, limite_emails: cfg.limite_emails, conta_origem: contaAtual.chave }).select('id').single();
  if (lockErr || !exec) return { erro: 'Já existe uma sincronização em andamento.' };
  const inicio = Date.now();
  const stats: Stats = { emails: 0, encontrados: 0, docs: 0, links: 0, ia: 0, duplicidades: 0, pendencias: 0, paginas: 0, falhas: 0 };
  let status = 'ok';
  let erroGeral: string | null = null;
  let concluida = false;
  try {
    await registrarAutenticacao();
    if (extra) {
      const labels = await gmail('/labels');
      if (!(labels.labels ?? []).some((l: any) => l.name === contaAtual.marcador)) throw new Error(`Marcador ${contaAtual.marcador} não encontrado na conta; nada foi lido`);
    }
    const { data: unidades } = await admin.from('unidades').select('id, nome, cnpj');
    const { data: retentativas } = await admin.from('gmail_financeiro_mensagens').select('message_id').eq('status', 'erro').eq('conta_origem', contaAtual.chave).lte('proxima_tentativa_em', new Date().toISOString()).order('atualizado_em').limit(cfg.limite_emails);
    const filaRetentativas = (retentativas ?? []).map((m) => m.message_id);
    const processadosNestaExecucao = new Set<string>();
    const incremental = cfg.ultima_sync_em ? `after:${Math.floor((new Date(cfg.ultima_sync_em).getTime() - 86400000) / 1000)}` : `newer_than:${dias}d`;
    const consulta = cfg.checkpoint_ativa ? cfg.checkpoint_consulta : `${cfg.marcador ? `label:"${String(cfg.marcador).replace(/"/g, '')}" ` : ''}${cfg.consulta} ${origem === 'cron' ? incremental : `newer_than:${dias}d`}`;
    let token: string | null = cfg.checkpoint_ativa ? cfg.checkpoint_token : null;
    await salvarEstado({ checkpoint_ativa: true, checkpoint_token: token, checkpoint_consulta: consulta, checkpoint_iniciada_em: cfg.checkpoint_iniciada_em ?? new Date().toISOString() });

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
      const ids: string[] = (lista.messages ?? []).map((m: any) => contaAtual.prefixo + m.id);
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
      await salvarEstado({ checkpoint_token: token });
      if (!token) { concluida = true; break; }
    }
    if (!concluida && deveConcluirSincronizacao(token, stats.paginas)) concluida = true;
    if (concluida) {
      await salvarEstado({ checkpoint_ativa: false, checkpoint_token: null, checkpoint_consulta: null, checkpoint_iniciada_em: null, ultima_sync_em: new Date().toISOString() });
    } else status = 'parcial';
    if (stats.falhas) status = concluida ? 'ok_com_erros' : 'parcial_com_erros';
  } catch (e) {
    status = 'erro';
    erroGeral = String((e as Error).message).slice(0, 500);
    if (!extra) await admin.from('gmail_financeiro_config').update({ autenticacao_status: erroGeral.startsWith('Gmail') ? 'falha' : cfg.autenticacao_status }).eq('id', 1);
  }
  await admin.from('gmail_financeiro_execucoes').update({
    status, finalizado_em: new Date().toISOString(), emails: stats.emails, emails_encontrados: stats.encontrados,
    documentos: stats.docs + stats.links, documentos_link: stats.links, chamadas_ia: stats.ia, paginas: stats.paginas,
    duplicidades: stats.duplicidades, pendencias: stats.pendencias, duracao_ms: Date.now() - inicio,
    erro: erroGeral ?? (stats.falhas ? `${stats.falhas} falha(s) registrada(s) para retentativa` : null), cursor_token: null,
  }).eq('id', exec.id);
  return { ok: status !== 'erro', conta: contaAtual.chave, status, emails: stats.emails, emails_encontrados: stats.encontrados, documentos: stats.docs + stats.links, documentos_link: stats.links, chamadas_ia: stats.ia, paginas: stats.paginas, duplicidades: stats.duplicidades, pendencias: stats.pendencias, falhas: stats.falhas, retomada_pendente: !concluida && status !== 'erro', duracao_ms: Date.now() - inicio, erro: erroGeral };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  let body: unknown = {};
  try { body = await req.json(); } catch { /* vazio */ }
  if ((body as any)?.origem === 'cron') {
    const f = authenticateCronRequest(req); if (f) return f;
    await admin.from('gmail_financeiro_execucoes').update({ status: 'interrompida', finalizado_em: new Date().toISOString(), erro: 'Execução interrompida; checkpoint preservado para retomada' }).eq('status', 'executando').lt('iniciado_em', new Date(Date.now() - 15 * 60000).toISOString());
    const { data: cfg } = await admin.from('gmail_financeiro_config').select('ativo,operacao_assistida_ate').eq('id', 1).single();
    if (!cfg?.ativo) return json({ ok: true, ignorado: 'monitoramento em homologação desligado' });
    if (cfg.operacao_assistida_ate && janelaAssistida(null, cfg.operacao_assistida_ate).encerrada) {
      await admin.from('gmail_financeiro_config').update({ ativo: false, updated_at: new Date().toISOString() }).eq('id', 1);
      return json({ ok: true, ignorado: 'período de 72 horas encerrado; nova autorização necessária' });
    }
    const principal = await sincronizar('cron', 7);
    const { data: extras } = await admin.from('gmail_financeiro_contas').select('chave').eq('ativo_rotina', true);
    const adicionais = [];
    for (const e of extras ?? []) adicionais.push(await sincronizar('cron', 7, e.chave));
    contaAtual = CONTA_FIN;
    return json({ ...principal, contas_adicionais: adicionais });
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
  // Nenhuma manutenção/auditoria antes da autenticação.
  await admin.from('gmail_financeiro_execucoes').update({ status: 'interrompida', finalizado_em: new Date().toISOString(), erro: 'Execução interrompida; checkpoint preservado para retomada' }).eq('status', 'executando').lt('iniciado_em', new Date(Date.now() - 15 * 60000).toISOString());
  contaAtual = CONTA_FIN;
  if (b.acao === 'contas') {
    const { data } = await admin.from('gmail_financeiro_contas').select('chave,email_esperado,email_conta,marcador_obrigatorio,ativo_rotina,autenticacao_status,autenticacao_verificada_em,ultima_sync_em,homologada_em');
    return json({ ok: true, contas: data ?? [] });
  }
  if (['detalhar', 'original', 'reprocessar'].includes(b.acao)) {
    if (!b.documento_id) return json({ erro: 'Selecione um documento' }, 400);
    const { data: doc, error: docErro } = await admin.from('gmail_financeiro_documentos').select('*').eq('id', b.documento_id).single();
    const { data: cfg } = await admin.from('gmail_financeiro_config').select('*,unidades(nome)').eq('id', 1).single();
    if (docErro || !doc || !cfg || (doc.unidade_id && doc.unidade_id !== cfg.unidade_id)) return json({ erro: 'Documento não encontrado na unidade de homologação' }, 404);
    try { contaAtual = await carregarConta(contaDoId(doc.message_id)); } catch (e) { return json({ erro: (e as Error).message }, 404); }
    if (b.acao === 'detalhar') {
      const cnpj = String(doc.dados?.cpf_cnpj ?? '').replace(/\D/g, '');
      const [historico, fornecedores, relacionado] = await Promise.all([
        admin.from('contas_pagar').select('fornecedor_documento,categoria,centro_custo,conferencia_status').eq('unidade_id', cfg.unidade_id).eq('conferencia_status', 'aprovada').in('fornecedor_documento', [cnpj, String(doc.dados?.cpf_cnpj ?? '')]),
        admin.from('fornecedores').select('nome,cnpj,ativo').eq('ativo', true).or(`unidade_id.is.null,unidade_id.eq.${cfg.unidade_id}`),
        doc.documento_correspondente ? admin.from('gmail_financeiro_documentos').select('*').eq('id', doc.documento_correspondente).eq('unidade_id', cfg.unidade_id).maybeSingle() : Promise.resolve({ data: null, error: null }),
      ]);
      if (historico.error || fornecedores.error || relacionado.error) return json({ erro: 'Não foi possível consultar classificação e vínculo' }, 502);
      const outro = relacionado.data;
      const par = outro ? (doc.dados?.tipo_documento === 'boleto' ? previaPar(doc, outro) : previaPar(outro, doc)) : null;
      const sugestao = sugerirClassificacao(par ?? doc.dados ?? {}, historico.data ?? [], fornecedores.data ?? [], cfg.centros_custo ?? {});
      return json({ ok: true, documento: doc, previa: previaDocumento(doc, cfg.unidades?.nome ?? 'Setúbal', sugestao, par) });
    }
    if (b.acao === 'reprocessar') {
      const { data: exec, error: lock } = await admin.from('gmail_financeiro_execucoes').insert({ origem: 'reprocessamento_manual', conta_origem: contaAtual.chave }).select('id').single();
      if (lock || !exec) return json({ erro: 'Já existe uma sincronização em andamento' }, 409);
      const stats: Stats = { emails: 0, encontrados: 1, docs: 0, links: 0, ia: 0, duplicidades: 0, pendencias: 0, paginas: 0, falhas: 0 };
      const { data: unidades } = await admin.from('unidades').select('id,nome,cnpj');
      await processarMensagem(doc.message_id, cfg, unidades ?? [], exec.id, stats);
      await admin.from('gmail_financeiro_execucoes').update({ status: stats.falhas ? 'ok_com_erros' : 'ok', finalizado_em: new Date().toISOString(), emails: stats.emails, emails_encontrados: 1, documentos: stats.docs + stats.links, chamadas_ia: stats.ia, duplicidades: stats.duplicidades, pendencias: stats.pendencias }).eq('id', exec.id);
      return json({ ok: stats.falhas === 0, ...stats, erro: stats.falhas ? 'Documento requer nova conferência; consulte o histórico' : null });
    }
    try {
      let bytes: Uint8Array; let mime: string;
      if (doc.origem === 'link' && doc.url_origem) {
        const r = await baixarDocumentoPorLink(doc.url_origem, cfg.dominios_links ?? []);
        if (!r.ok) return json({ erro: r.motivo }, 422);
        bytes = r.bytes; mime = r.mime;
      } else {
        if (!doc.anexo_id || !doc.mime) return json({ erro: 'Documento sem anexo original' }, 422);
        const r = await gmail(`/messages/${idGmail(doc.message_id)}/attachments/${doc.anexo_id}`);
        bytes = bytesDeBase64Url(r.data); mime = doc.mime;
      }
      if (bytes.length > TAMANHO_MAX) return json({ erro: 'Arquivo maior que 10 MB' }, 422);
      return json({ ok: true, base64: base64(bytes), mime, nome: doc.nome_arquivo });
    } catch (e) { return json({ erro: String((e as Error).message) }, 502); }
  }
  if (b.acao === 'testar_duplicidade') {
    const unidade = '00000000-0000-0000-0000-000000000000';
    const [linha, barras, numero, outra] = await Promise.all([
      admin.from('contas_pagar').select('id,unidade_id,linha_digitavel').eq('unidade_id', unidade).not('linha_digitavel', 'is', null).order('created_at', { ascending: false }).limit(1).maybeSingle(),
      admin.from('contas_pagar').select('id,unidade_id,codigo_barras').eq('unidade_id', unidade).not('codigo_barras', 'is', null).order('created_at', { ascending: false }).limit(1).maybeSingle(),
      admin.from('contas_pagar').select('id,unidade_id,fornecedor_documento,numero_fatura').eq('unidade_id', unidade).not('fornecedor_documento', 'is', null).not('numero_fatura', 'is', null).order('created_at', { ascending: false }).limit(1).maybeSingle(),
      admin.from('unidades').select('id').neq('id', unidade).limit(1).maybeSingle(),
    ]);
    const verificacoes: { tipo: string; detectada: boolean; bloqueada: boolean }[] = [];
    const checar = async (tipo: string, conta: any, params: Record<string, unknown>, esperado: 'duplicado' | 'vinculo') => {
      if (!conta) { verificacoes.push({ tipo, detectada: false, bloqueada: false }); return; }
      const { data, error } = await admin.rpc('gmail_financeiro_correspondencia', { _unidade_id: conta.unidade_id, ...params });
      const achou = !error && data?.[0]?.tipo === esperado && data?.[0]?.conta_id === conta.id;
      verificacoes.push({ tipo, detectada: achou, bloqueada: achou && esperado === 'duplicado' });
    };
    await checar('linha_digitavel', linha.data, { _linha: linha.data?.linha_digitavel }, 'duplicado');
    await checar('codigo_barras', barras.data, { _barras: barras.data?.codigo_barras }, 'duplicado');
    await checar('fornecedor_numero', numero.data, { _fornecedor: numero.data?.fornecedor_documento, _numero: numero.data?.numero_fatura }, 'vinculo');
    let isolamento = false;
    if (linha.data?.linha_digitavel && outra.data?.id) {
      const { data, error } = await admin.rpc('gmail_financeiro_correspondencia', { _unidade_id: outra.data.id, _linha: linha.data.linha_digitavel });
      isolamento = !error && !(data?.length);
    }
    const ok = verificacoes.every((v) => v.detectada) && isolamento;
    return json({ ok, bloqueada: verificacoes.filter((v) => v.tipo !== 'fornecedor_numero').every((v) => v.bloqueada), historico_consultado: true, isolamento_unidade: isolamento, verificacoes });
  }
  if (b.acao === 'testar' || b.acao === 'status') {
    try { contaAtual = await carregarConta(b.conta ?? 'financeiro'); } catch (e) { return json({ ok: false, erro: (e as Error).message }); }
    if (contaAtual.chave !== 'financeiro') {
      try {
        const prof = await registrarAutenticacao();
        const labels = await gmail('/labels');
        const marcador = (labels.labels ?? []).some((l: any) => l.name === contaAtual.marcador);
        return json({ ok: marcador, email: prof.emailAddress, autenticacao: 'conectada', marcador_encontrado: marcador, erro: marcador ? null : `Crie o marcador ${contaAtual.marcador} na conta para liberar a leitura` });
      } catch (e) { return json({ ok: false, erro: (e as Error).message }); }
    }
    try { const prof = await registrarAutenticacao(); return json({ ok: true, email: prof.emailAddress, autenticacao: 'conectada' }); }
    catch (e) {
      await admin.from('gmail_financeiro_config').update({ autenticacao_status: 'falha', autenticacao_verificada_em: new Date().toISOString() }).eq('id', 1);
      return json({ ok: false, erro: (e as Error).message });
    }
  }
  if (b.acao === 'salvar') {
    const bloqueio = validarControles({ ativo: b.ativo, criar_contas: b.criar_contas, notificar_telegram: b.notificar_telegram });
    if (bloqueio) return json({ erro: bloqueio }, 409);
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString(), updated_by: u.user.id };
    if (b.ativo === true) {
      const { data: atual, error: atualErro } = await admin.from('gmail_financeiro_config').select('ativo,operacao_assistida_iniciada_em,operacao_assistida_ate').eq('id', 1).single();
      if (atualErro || !atual) return json({ erro: 'Configuração de Setúbal não encontrada' }, 500);
      const janela = janelaAssistida(atual.operacao_assistida_iniciada_em, atual.operacao_assistida_ate);
      if (janela.encerrada) return json({ erro: 'O período assistido de 72 horas terminou. É necessária nova autorização.' }, 409);
      if (!atual.ativo) Object.assign(patch, { operacao_assistida_iniciada_em: janela.iniciada_em, operacao_assistida_ate: janela.ate });
    }
    if (b.marcador !== undefined) patch.marcador = b.marcador?.trim() || null;
    if (b.consulta) patch.consulta = b.consulta;
    if (b.ativo !== undefined) patch.ativo = b.ativo;
    if (b.criar_contas !== undefined) patch.criar_contas = b.criar_contas;
    if (b.notificar_telegram !== undefined) patch.notificar_telegram = b.notificar_telegram;
    if (b.horarios) patch.horarios = b.horarios;
    if (b.limite_emails) patch.limite_emails = b.limite_emails;
    if (b.limite_paginas) patch.limite_paginas = b.limite_paginas;
    if (b.consulta || b.marcador !== undefined) Object.assign(patch, { checkpoint_ativa: false, checkpoint_token: null, checkpoint_consulta: null, checkpoint_iniciada_em: null });
    const { error } = await admin.from('gmail_financeiro_config').update(patch).eq('id', 1);
    return error ? json({ error: error.message }, 500) : json({ ok: true });
  }
  if (b.acao === 'sincronizar') return json(await sincronizar('manual', b.dias ?? 7, b.conta ?? 'financeiro'));
  return json({ ok: true });
});
