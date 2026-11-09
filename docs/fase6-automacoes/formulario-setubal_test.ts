// Reprodução isolada: formulário público de SETÚBAL pela ponte interna.
// Banco e Telegram são fictícios (host fixture.invalid); nenhum transporte real.
import { assert, assertEquals } from 'jsr:@std/assert@1';

const SET = '00000000-0000-0000-0000-000000000000';
const secret = 'fixture-internal-cron-00000000', internal = 'fixture-internal-notify-000000';
const UNIDADES = [
  { id: 'f3d048da-31d7-48df-b1f1-7e2a809c9a9a', nome: 'EVO BOA VIAGEM' },
  { id: 'b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6', nome: 'EVO MADALENA' },
  { id: SET, nome: 'EVO SETÚBAL' },
];
const alvo = Deno.env.get('FORM_INDEX') ?? '../../supabase/functions/notify-formulario-encerramento/index.ts';

Deno.test('SETUBAL pela ponte pública chega ao envio do grupo da unidade', async () => {
  const oldFetch = globalThis.fetch, oldServe = Deno.serve;
  const keys = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_ANON_KEY', 'CRON_JOB_SECRET', 'BACKUP_CRON_SECRET', 'INTERNAL_NOTIFY_SECRET', 'TELEGRAM_API_KEY', 'LOVABLE_API_KEY'];
  const previous = keys.map((k) => Deno.env.get(k));
  ['http://fixture.invalid', 'fixture-service', 'fixture-anon', secret, secret, internal, 'fixture-tg', 'fixture-lov'].forEach((v, i) => Deno.env.set(keys[i], v));
  let telegramSends = 0;
  let unidadeGrupo: string | null = null;
  let handler: ((req: Request) => Promise<Response>) | undefined;
  globalThis.fetch = async (input, init) => {
    const u = new URL(input instanceof Request ? input.url : String(input));
    if (u.hostname === 'connector-gateway.lovable.dev' || u.hostname === 'api.telegram.org') {
      telegramSends++;
      return Response.json({ ok: true, result: { message_id: 1 } });
    }
    assertEquals(u.hostname, 'fixture.invalid', 'Real transport is forbidden');
    if (u.pathname.endsWith('/unidades')) {
      // Simula o banco: ilike ignora maiúsculas, mas NÃO ignora acentos.
      const f = u.searchParams.get('nome');
      const termo = f?.startsWith('ilike.') ? f.slice(6).replaceAll('*', '').toUpperCase() : null;
      return Response.json(termo ? UNIDADES.filter((x) => x.nome.toUpperCase().includes(termo)) : UNIDADES);
    }
    if (u.pathname.endsWith('/encerramento_horario_respostas')) {
      return Response.json({ id: SET, unidade: 'SETUBAL', nome: 'FICTICIO', created_at: new Date().toISOString() });
    }
    if (u.pathname.endsWith('/telegram_groups')) {
      unidadeGrupo = u.searchParams.get('unidade_id')?.replace('eq.', '') ?? null;
      return Response.json([{ id: 'g1', unidade_id: SET, group_type: 'encerramentos', status: 'conectado', telegram_chat_id: -100, name: 'Encerramentos' }]);
    }
    if (u.pathname.endsWith('/formulario_envios_log') && (init?.method ?? 'GET') === 'GET') {
      return u.searchParams.get('select')?.includes('status') && !u.searchParams.has('created_at') ? Response.json(null) : new Response(null, { status: 200, headers: { 'content-range': '0-0/0' } });
    }
    return Response.json([]);
  };
  (Deno as any).serve = (fn: any) => { handler = fn; };
  try {
    await import(alvo);
    assert(handler);
    const res = await handler(new Request('http://fixture.invalid/x', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-internal-call': internal, 'x-cron-secret': secret, Authorization: 'Bearer fixture-anon' },
      body: JSON.stringify({ tipo_formulario: 'coordenador_horario', unidade: 'SETUBAL', resposta_id: SET, row: {} }),
    }));
    const body = await res.text();
    assert(res.status !== 403, `Setúbal recusado: ${res.status} ${body}`);
    assertEquals(unidadeGrupo, SET, 'grupo deve ser buscado na unidade Setúbal persistida');
    assert(telegramSends <= 1);
  } finally {
    globalThis.fetch = oldFetch; (Deno as any).serve = oldServe;
    keys.forEach((k, i) => { const v = previous[i]; if (v === undefined) Deno.env.delete(k); else Deno.env.set(k, v); });
  }
});
