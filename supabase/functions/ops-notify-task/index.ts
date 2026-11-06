import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { authorizeCronOrJwt } from '../_shared/cronAuth.ts';
import { callerAllowed, resolveRecipient, UUID_RE } from '../_shared/taskRecipientAuth.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const auth = await authorizeCronOrJwt(req);
  if (!auth.ok) {
    return new Response(JSON.stringify({ error: auth.error || 'Unauthorized' }), {
      status: auth.status || 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const body = await req.json().catch(() => null);
    const { task_id, responsavel_name, responsavel, tipo, creator_name } = body ?? {};
    const targetName: string | undefined = responsavel_name || responsavel;
    const notificationType: string = tipo || 'nova_tarefa';
    const json = (b: unknown, status = 200) =>
      new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

    if (!task_id || !UUID_RE.test(String(task_id)) || !targetName) {
      return json({ error: 'task_id e responsavel são obrigatórios' }, 400);
    }
    if (!['nova_tarefa', 'tarefa_atualizada'].includes(notificationType)) {
      return json({ error: 'tipo inválido' }, 400);
    }

    const { data: task, error: taskErr } = await supabase
      .from('tasks')
      .select('id, titulo, descricao, responsavel, unidade_id, prazo, hora_prazo')
      .eq('id', task_id)
      .maybeSingle();
    if (taskErr) return json({ error: 'Erro interno' }, 500);
    if (!task) return json({ error: 'Tarefa não encontrada' }, 404);

    if (auth.method === 'jwt') {
      const [{ data: roles }, { data: unis }] = await Promise.all([
        supabase.from('user_roles').select('role').eq('user_id', auth.userId!),
        supabase.from('user_unidades').select('unidade_id').eq('user_id', auth.userId!),
      ]);
      const allowed = callerAllowed({
        roles: (roles ?? []).map((r: { role: string }) => r.role),
        callerUnidades: (unis ?? []).map((u: { unidade_id: string }) => u.unidade_id),
        unidadeId: task.unidade_id,
      });
      if (!allowed) return json({ error: 'Forbidden' }, 403);
    }

    const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers({ perPage: 1000 });
    if (authError) {
      console.error('Erro ao listar usuários:', authError);
      return json({ error: 'Erro interno' }, 500);
    }
    const { data: linked } = await supabase.from('user_unidades').select('user_id').eq('unidade_id', task.unidade_id);
    const resolved = resolveRecipient({
      requestedName: targetName,
      persistedNames: [task.responsavel],
      users: authUsers.users.map((u) => ({ id: u.id, name: String(u.user_metadata?.full_name || u.user_metadata?.name || '') })),
      unitLinkedUserIds: (linked ?? []).map((l: { user_id: string }) => l.user_id),
    });
    if (!resolved.ok) {
      console.log(`ops-notify-task bloqueado (${resolved.reason}) task ${task.id}`);
      return json({ success: false, reason: resolved.reason });
    }
    const target = { id: resolved.userId };
    const { data: uni } = await supabase.from('unidades').select('nome').eq('id', task.unidade_id).maybeSingle();
    const title = task.titulo;
    const task_description = task.descricao;
    const unidade_nome = uni?.nome;
    const prazo = task.prazo;
    const hora_prazo = task.hora_prazo;

    let prazoStr = '';
    if (prazo) {
      const [y, m, d] = String(prazo).slice(0, 10).split('-');
      prazoStr = `${d}/${m}/${y}`;
      if (hora_prazo) prazoStr += ` às ${String(hora_prazo).slice(0, 5)}`;
    }

    const titulos: Record<string, string> = {
      nova_tarefa: 'Nova tarefa atribuída',
      tarefa_atualizada: 'Tarefa transferida para você',
      prazo_24h: 'Tarefa vence amanhã',
      prazo_final: 'Prazo final da tarefa',
    };

    const linhas: string[] = [`Tarefa: ${title}`];
    if (unidade_nome) linhas.push(`Unidade: ${unidade_nome}`);
    if (prazoStr) linhas.push(`Prazo: ${prazoStr}`);
    if (creator_name) linhas.push(`Atribuída por: ${creator_name}`);
    if (task_description) linhas.push(`Descrição: ${task_description}`);

    const { error: insertError } = await supabase.from('ops_notificacoes').insert({
      usuario_id: target.id,
      tipo: notificationType,
      titulo: titulos[notificationType] || 'Atualização de tarefa',
      mensagem: linhas.join('\n'),
    });

    if (insertError) {
      console.error('Erro ao criar notificação OPS:', insertError);
      return new Response(JSON.stringify({ error: 'Erro ao criar notificação' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log(`Notificação OPS criada (task ${task.id})`);

    return new Response(JSON.stringify({ success: true, usuario_id: target.id }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Internal server error';
    console.error('Erro em ops-notify-task:', msg);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
