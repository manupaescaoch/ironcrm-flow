import { createClient } from 'npm:@supabase/supabase-js@2.119.2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2.119.2/cors';
import { respostaDiretaV2, erroDireto } from '../_shared/acompanhamentoDireto.ts';
import { LEITOR_OS, httpOS } from '../_shared/acompanhamentoOSContrato.ts';
import { apiKeyHabilitada, pedidoApiKey, usuarioAtivoCRM } from '../_shared/acompanhamentoApiKey.ts';
import { criarLeitorServicoOS } from '../_shared/acompanhamentoServico.ts';
import { UNIDADES_RETENCAO } from '../_shared/retencaoRotinas.ts';
import { CONSULTAS_CONFERENCIA, compararConsulta, lerTodasPaginas, preservarMetadadosAusentes, type ConsultaConferencia } from '../_shared/retencaoConferencia.ts';

/** Admin-only, read-only: compares tab reads (admin's live session) with service reads. No writes, sends or schedules. */
const env = (n: string) => Deno.env.get(n) ?? '';
Deno.serve(async req => {
  const headers = { ...corsHeaders, 'Cache-Control': 'no-store', 'Content-Type': 'application/json' };
  const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ erro: 'metodo' }, 405);
  try {
    const auth = req.headers.get('Authorization') ?? '';
    if (!auth.startsWith('Bearer ')) return json({ erro: 'sem_sessao' }, 401);
    const db = createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
    const admin = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
    const { data: u, error: ue } = await db.auth.getUser();
    const { data: c } = await db.auth.getClaims(auth.slice(7));
    const sessao = c?.claims?.session_id;
    if (ue || !u.user || typeof sessao !== 'string') return json({ erro: 'sessao_invalida' }, 401);
    const id = u.user.id;
    const [s, papel, conta, bloq] = await Promise.all([
      admin.rpc('acompanhamento_oauth_sessao', { p_usuario: id, p_sessao: sessao }),
      admin.from('user_roles').select('role').eq('user_id', id).eq('role', 'admin').maybeSingle(),
      admin.auth.admin.getUserById(id),
      db.rpc('termo_unidades_bloqueadas'),
    ]);
    if (s.error || !s.data || conta.error || !usuarioAtivoCRM(conta.data.user as any, id)) return json({ erro: 'sessao_invalida' }, 401);
    if (papel.error || !papel.data) return json({ erro: 'somente_admin' }, 403);
    const bloqueadas: string[] = bloq.data ?? [];
    const unidades = Object.keys(UNIDADES_RETENCAO).filter(x => !bloqueadas.includes(x));

    const chave = env('EVO_OS_API_KEY');
    const abasLigadas = apiKeyHabilitada(env('EVO_OS_DIRETO_HABILITADO'), env('EVO_OS_API_KEY_HABILITADO'), chave);
    const servico = criarLeitorServicoOS();
    const lerAbas = (unidade: string) => async (q: { aba: ConsultaConferencia; cursor?: string | null }) => {
      if (!abasLigadas) return { estado: 'indisponivel', motivo: 'leitura_das_abas_desligada' };
      try {
        const p = await pedidoApiKey(chave, id, sessao, unidades, unidade, q.aba, q.cursor ?? null, 200);
        const r = await httpOS(LEITOR_OS, p.init);
        if (r.status !== 200) return erroDireto(r.status, null).corpo;
        const normal = respostaDiretaV2(r.body, q.aba, p.escopo.unidadeOS, q.cursor ?? null);
        return q.aba === 'frequencia' ? preservarMetadadosAusentes(normal, r.body) : normal;
      } catch { return { estado: 'indisponivel', motivo: 'falha_leitura' }; }
    };
    const lerServico = (unidade: string) => (q: { aba: ConsultaConferencia; cursor?: string | null }) =>
      servico({ unidadeCRM: unidade, aba: q.aba, limite: 200, ...(q.cursor ? { cursor: q.cursor } : {}) });

    const resultados = await Promise.all(unidades.map(async unidade => {
      const out = [];
      for (const aba of CONSULTAS_CONFERENCIA) {
        const [a, r] = await Promise.all([lerTodasPaginas(lerAbas(unidade), aba), lerTodasPaginas(lerServico(unidade), aba)]);
        out.push({ unidade: UNIDADES_RETENCAO[unidade], ...compararConsulta(aba, a, r),
          coberturaRotinas: r?.escopoCobertura ?? null, atualizadoAbas: a?.atualizado_em ?? null, atualizadoRotinas: r?.atualizado_em ?? null });
      }
      return out;
    }));
    console.log('[retencao-conferencia] concluida', { casos: resultados.flat().length });
    return json({ executadoEm: new Date().toISOString(), filtros: 'padrão das rotinas (janela de 30 dias; aniversariantes sem intervalo)', resultados: resultados.flat() });
  } catch (e) {
    console.error('[retencao-conferencia] falha', { tipo: e instanceof Error ? e.name : 'outro' });
    return json({ erro: 'falha' }, 500);
  }
});
