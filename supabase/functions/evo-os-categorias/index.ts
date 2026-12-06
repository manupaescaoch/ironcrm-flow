// EVO OS Financeiro — sincroniza o catálogo oficial de categorias (somente leitura), por unidade autorizada.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { authenticateCronRequest } from '../_shared/cron-auth.ts';
import { consultarCatalogo, podeRevalidarLancamento, statusAposFalha, TIPOS, versaoCatalogo, type Cursor } from './regras.ts';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const Body = z.object({ acao: z.enum(['status', 'sincronizar', 'ativar', 'desativar', 'validar_lancamento']), origem: z.literal('cron').optional() });

const credenciais = () => {
  const base = Deno.env.get('EVO_OS_CATEGORIAS_URL') ?? '';
  const chave = Deno.env.get('EVO_OS_CATEGORIAS_API_KEY') ?? '';
  return { base, chave, configurado: Boolean(base && chave) };
};

function lerCursor(etag: string | null): Cursor {
  try { return etag ? JSON.parse(etag) : {}; } catch { return {}; }
}

async function sincronizarUnidade(cfg: any) {
  const { base, chave, configurado } = credenciais();
  const agora = new Date().toISOString();
  if (!configurado) {
    await admin.from('evo_os_financeiro_config').update({ status: 'nao_configurado', ultimo_erro: 'Credencial não cadastrada', ultima_tentativa: agora, updated_at: agora }).eq('unidade_id', cfg.unidade_id);
    return { unidade: cfg.unidade_codigo, resultado: 'nao_configurado' };
  }
  const cursorAnterior = cfg.status === 'bloqueado' ? {} : lerCursor(cfg.etag);
  const r = await consultarCatalogo({ base, chave, unidade: cfg.unidade_codigo, cursor: cursorAnterior });
  if (r.tipo !== 'ok') {
    const status = statusAposFalha(r, (cfg.total_categorias ?? 0) > 0);
    await admin.from('evo_os_financeiro_config').update({
      status, ultimo_erro: r.motivo, bloqueio_motivo: status === 'bloqueado' ? r.motivo : null,
      ultima_tentativa: agora, updated_at: agora,
    }).eq('unidade_id', cfg.unidade_id);
    return { unidade: cfg.unidade_codigo, resultado: status, motivo: r.motivo };
  }
  if (!r.alterado) {
    await admin.from('evo_os_financeiro_config').update({ status: 'conectado', ultimo_erro: null, bloqueio_motivo: null, ultima_sincronizacao: agora, ultima_tentativa: agora, updated_at: agora }).eq('unidade_id', cfg.unidade_id);
    return { unidade: cfg.unidade_codigo, resultado: 'sem_alteracao', total: cfg.total_categorias };
  }
  // Tipos sem alteração (304) mantêm os itens já guardados.
  const itens: unknown[] = [];
  for (const t of TIPOS) {
    if (r.itens[t]) { itens.push(...r.itens[t]!); continue; }
    const { data, error } = await admin.from('evo_os_categorias_cache').select('*').eq('unidade_id', cfg.unidade_id).eq('tipo', t);
    if (error) throw error;
    itens.push(...(data ?? []).map((c: any) => ({ ...c, id: c.categoria_id })));
  }
  const { data: total, error } = await admin.rpc('evo_os_categorias_substituir', {
    _unidade: cfg.unidade_id, _versao: versaoCatalogo(r.cursor), _etag: JSON.stringify(r.cursor), _itens: itens,
  });
  if (error) {
    await admin.from('evo_os_financeiro_config').update({ status: (cfg.total_categorias ?? 0) > 0 ? 'desatualizado' : 'erro', ultimo_erro: 'Falha ao gravar o catálogo; cache anterior preservado', ultima_tentativa: agora }).eq('unidade_id', cfg.unidade_id);
    return { unidade: cfg.unidade_codigo, resultado: 'erro', motivo: 'falha_gravacao' };
  }
  return { unidade: cfg.unidade_codigo, resultado: 'atualizado', total };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const body = await req.json().catch(() => ({}));

  if (body?.origem === 'cron') {
    const falha = authenticateCronRequest(req);
    if (falha) return falha;
    const { data: cfgs } = await admin.from('evo_os_financeiro_config').select('*').eq('ativo', true);
    const resultados = [];
    for (const c of cfgs ?? []) resultados.push(await sincronizarUnidade(c));
    return json({ ok: true, resultados });
  }

  const token = req.headers.get('Authorization')?.replace('Bearer ', '');
  if (!token) return json({ error: 'Não autorizado' }, 401);
  const { data: u } = await admin.auth.getUser(token);
  if (!u?.user) return json({ error: 'Não autorizado' }, 401);
  const p = Body.safeParse(body);
  if (!p.success) return json({ error: p.error.flatten().fieldErrors }, 400);
  const { data: cfg } = await admin.from('evo_os_financeiro_config').select('*').eq('unidade_codigo', 'setubal').single();
  if (!cfg) return json({ error: 'Unidade não configurada' }, 404);

  if (p.data.acao === 'validar_lancamento') {
    const [{ data: gerencia }, { data: adminRole }, { data: vinculo }] = await Promise.all([
      admin.rpc('can_manage_contas_pagar', { _user_id: u.user.id }),
      admin.rpc('has_role', { _user_id: u.user.id, _role: 'admin' }),
      admin.from('user_unidades').select('unidade_id').eq('user_id', u.user.id).eq('unidade_id', cfg.unidade_id).maybeSingle(),
    ]);
    if (!podeRevalidarLancamento({ gerencia: gerencia === true, admin: adminRole === true, vinculado: Boolean(vinculo), ativo: cfg.ativo })) {
      return json({ error: 'Sem permissão para gerenciar Contas a Pagar nesta unidade' }, 403);
    }
    const r = await sincronizarUnidade(cfg);
    return json({ ok: true, ...r });
  }

  const { data: ok } = await admin.rpc('seguranca_admin_geral', { _uid: u.user.id });
  if (ok !== true) return json({ error: 'Acesso restrito ao administrador geral' }, 403);
  if (p.data.acao === 'ativar' || p.data.acao === 'desativar') {
    await admin.from('evo_os_financeiro_config').update({ ativo: p.data.acao === 'ativar', updated_at: new Date().toISOString() }).eq('unidade_id', cfg.unidade_id);
  }
  if (p.data.acao === 'sincronizar' || p.data.acao === 'ativar') {
    const r = await sincronizarUnidade({ ...cfg, ativo: true });
    return json({ ok: true, credencial: credenciais().configurado, ...r });
  }
  return json({ ok: true, credencial: credenciais().configurado });
});
