// encerramento-tecnico-publico
// Único caminho de gravação do Encerramento Técnico público (sem login).
// acao=token     -> emite token assinado (escopo técnico, validade 2h)
// acao=existente -> informa se já há envio do mesmo coordenador/unidade/data
// acao=enviar    -> valida tudo no servidor, grava e dispara o aviso único
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  emitirToken, validarToken, dataPermitida, RespostaSchema, UNIDADE_IDS,
  MAX_ENVIOS_DIA_COORDENADOR, MAX_ENVIOS_HORA_UNIDADE,
} from './core.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const TABELA = 'encerramento_tecnico_respostas';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return json(405, { error: 'Método não permitido.' });

  const secret = Deno.env.get('INTERNAL_NOTIFY_SECRET');
  if (!secret) return json(500, { error: 'Erro interno.' });

  try {
    const body = await req.json().catch(() => null) as Record<string, unknown> | null;
    if (!body || typeof body !== 'object') return json(400, { error: 'Dados inválidos.' });
    const acao = body.acao;

    if (acao === 'token') return json(200, { token: await emitirToken(secret) });

    const tk = await validarToken(secret, body.token);
    if (tk === 'expirado') return json(401, { error: 'Link expirado. Recarregue a página.', codigo: 'token_expirado' });
    if (tk !== 'ok') return json(401, { error: 'Acesso não autorizado.', codigo: 'token_invalido' });

    const svc = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

    if (acao === 'existente') {
      const unidadeId = UNIDADE_IDS[String(body.unidade ?? '')];
      const coord = typeof body.coordenador === 'string' ? body.coordenador.trim().slice(0, 200) : '';
      const data = typeof body.data === 'string' ? body.data : '';
      if (!unidadeId || !coord || !dataPermitida(data)) return json(400, { error: 'Dados inválidos.' });
      const { data: id } = await svc.rpc('encerramento_tecnico_existente', { p_unidade_id: unidadeId, p_coordenador: coord, p_data: data });
      return json(200, { existe: !!id });
    }

    if (acao !== 'enviar') return json(400, { error: 'Ação inválida.' });

    const parsed = RespostaSchema.safeParse(body.resposta);
    if (!parsed.success) return json(400, { error: 'Dados inválidos.', campos: Object.keys(parsed.error.flatten().fieldErrors) });
    const r = parsed.data;
    if (!dataPermitida(r.data)) return json(400, { error: 'Data inválida.' });
    const unidadeId = UNIDADE_IDS[r.unidade];

    // Limites de envio
    const desde1h = new Date(Date.now() - 3600_000).toISOString();
    const { count: hora } = await svc.from(TABELA).select('id', { count: 'exact', head: true })
      .eq('unidade_id', unidadeId).gte('created_at', desde1h);
    if ((hora ?? 0) >= MAX_ENVIOS_HORA_UNIDADE) return json(429, { error: 'Muitos envios. Tente mais tarde.' });
    const { count: dia } = await svc.from(TABELA).select('id', { count: 'exact', head: true })
      .eq('unidade_id', unidadeId).eq('data', r.data).ilike('coordenador_nome', r.coordenador_nome);
    if ((dia ?? 0) >= MAX_ENVIOS_DIA_COORDENADOR) return json(429, { error: 'Limite de envios para este dia atingido.' });

    // Substituição: o servidor decide qual envio é substituído (mesma unidade/coordenador/data).
    const { data: anteriorId } = await svc.rpc('encerramento_tecnico_existente', {
      p_unidade_id: unidadeId, p_coordenador: r.coordenador_nome, p_data: r.data,
    });
    if (anteriorId && body.confirmar_substituicao !== true) return json(409, { error: 'Já existe envio.', codigo: 'existente' });

    const id = crypto.randomUUID();
    const { error } = await svc.from(TABELA).insert({
      ...r, id, unidade_id: unidadeId, substitui_resposta_id: (anteriorId as string | null) ?? null,
    });
    if (error) {
      console.error('[encerramento-tecnico-publico] insert', error.message);
      return json(500, { error: 'Não foi possível salvar.' });
    }

    // Aviso único ao grupo pelo caminho existente (idempotente por resposta).
    let avisado = false;
    try {
      const resp = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/submit-formulario-publico`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${Deno.env.get('SUPABASE_ANON_KEY')}` },
        body: JSON.stringify({ tipo_formulario: 'coordenador_tecnico', unidade: r.unidade, unidade_id: unidadeId, resposta_id: id }),
      });
      await resp.text();
      avisado = resp.ok;
    } catch (e) {
      console.error('[encerramento-tecnico-publico] aviso', e instanceof Error ? e.message : e);
    }
    return json(200, { ok: true, resposta_id: id, avisado });
  } catch (e) {
    console.error('[encerramento-tecnico-publico] erro', e instanceof Error ? e.message : e);
    return json(500, { error: 'Erro interno.' });
  }
});
