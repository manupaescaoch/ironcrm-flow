// Janela de envio dos avisos de FU: regras puras + simulação dos três responsáveis.
// Banco e Telegram fictícios (mock.local / api.telegram.org interceptados); nenhum envio real.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { janelaEnvioFu, isDiaUtilFu } from './fuJanelaEnvio.ts';
import { sendEnrollmentWelcomeFu } from './fuMatriculadosDigest.ts';
import { sendManagerExperienceFu } from './fuGerencialDigest.ts';
import { sendTechnicalFu } from './fuTecnicoDigest.ts';

const eq = (a: unknown, b: unknown, m = '') => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m} esperado ${JSON.stringify(b)}, veio ${JSON.stringify(a)}`); };
// Horários em Recife (UTC-3) convertidos para UTC.
const R = (local: string) => new Date(`${local}:00-03:00`);

Deno.test('janela: segunda a sexta 08:00–17:59 em Recife', () => {
  eq(janelaEnvioFu(R('2026-11-09T08:00')).permitido, true, 'seg 08:00');
  eq(janelaEnvioFu(R('2026-11-09T17:59')).permitido, true, 'seg 17:59');
  eq(janelaEnvioFu(R('2026-11-09T07:59')).motivo, 'fora_do_horario', 'seg 07:59');
  eq(janelaEnvioFu(R('2026-11-09T18:00')).motivo, 'fora_do_horario', 'seg 18:00');
  eq(janelaEnvioFu(R('2026-11-09T00:00')).motivo, 'fora_do_horario', 'meia-noite de segunda');
  eq(janelaEnvioFu(R('2026-11-10T03:30')).motivo, 'fora_do_horario', 'madrugada');
  eq(janelaEnvioFu(R('2026-11-07T10:00')).motivo, 'fim_de_semana', 'sábado');
  eq(janelaEnvioFu(R('2026-11-08T10:00')).motivo, 'fim_de_semana', 'domingo');
  // 22:00 de segunda em Recife já é terça em UTC: o dia é o de Recife.
  eq(janelaEnvioFu(new Date('2026-11-10T01:00:00Z')), { permitido: false, dia: '2026-11-09', motivo: 'fora_do_horario' });
});

Deno.test('janela: feriados nacionais, de Pernambuco e do Recife bloqueiam o dia inteiro', () => {
  for (const d of ['2026-11-20', '2026-12-08', '2026-12-25', '2026-04-03', '2026-06-04', '2026-06-24', '2026-07-16', '2027-02-08', '2027-02-09', '2026-03-06']) {
    eq(janelaEnvioFu(R(`${d}T10:00`)).motivo, 'feriado', d);
    eq(isDiaUtilFu(d), false, d);
  }
  eq(isDiaUtilFu('2026-11-23'), true, 'segunda comum');
});

// ---------- Simulação dos responsáveis ----------
type Sim = { sends: any[]; claims: string[]; taskUnitFilter?: string | null };
function mockFetch(sim: Sim, perfil: 'gerente' | 'coordenador') {
  const claimed = new Set<string>();
  return async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    const method = init?.method ?? 'GET';
    const body = init?.body ? JSON.parse(String(init.body)) : null;
    const last = url.pathname.split('/').pop();
    if (url.hostname === 'api.telegram.org' || url.hostname === 'connector-gateway.lovable.dev') {
      if (!url.pathname.endsWith('sendMessage')) throw new Error('Operação Telegram inesperada');
      sim.sends.push(body); return Response.json({ ok: true, result: { message_id: sim.sends.length } });
    }
    if (url.hostname !== 'mock.local') throw new Error('Transporte real proibido');
    let data: any = [];
    if (last === 'tasks' && method === 'GET') {
      sim.taskUnitFilter = url.searchParams.get('unidade_id');
      data = perfil === 'gerente'
        ? [{ id: 'g1', unidade_id: 'U', prazo: '2026-11-06', responsavel: '[GERENTE]', fu_gerencial_etapa: 'M+15' }]
        : [{ id: 'c1', unidade_id: 'U', prazo: '2026-11-06', responsavel: '[COORDENADOR]', fu_tecnico_etapa: 'M+7', fu_tecnico_lead_id: 'L', fu_tecnico_matricula_id: 'I' }];
    }
    if (last === 'leads') data = { nome: 'ALUNO FICTICIO', telefone: '81999990000', unidade_id: 'U', ativo: true, is_matriculado: true, status_funil: 'matriculado' };
    if (last === 'interacoes') data = { fechou_matricula: true, cancelado: false, treinador_responsavel: 'TREINADOR' };
    if (last === 'unidades') data = { nome: 'EVO TESTE' };
    if (last === 'fu_gerencial_contexto') data = { elegivel: true, aluno: 'ALUNO FICTICIO', unidade: 'EVO TESTE', telefone: '81999990000', avisos: [] };
    if (last === 'fu_gerencial_claim' || last === 'fu_tecnico_claim') { sim.claims.push(`${body.p_task}@${body.p_dia}`); data = !claimed.has(`${body.p_task}@${body.p_dia}`); claimed.add(`${body.p_task}@${body.p_dia}`); }
    if (last === 'telegram_groups') data = [{ id: 'grp', group_type: perfil === 'gerente' ? 'gerencia' : 'coordenadores', telegram_chat_id: -99, telegram_title: perfil === 'gerente' ? 'GERENTE | TESTE' : 'COORDENADOR | TESTE', status: 'conectado' }];
    if (last === 'cronograma_funcionarios') data = [{ nome: 'COLABORADOR FICTICIO', user_id: 'fictional-user' }];
    if (last === 'user_roles') data = [{ user_id: 'fictional-user' }];
    if (last === 'contato_observar') data = { modo: 'observacao', permitido: true };
    return Response.json(data);
  };
}

function recepcao(sim: Sim) {
  const claimed = new Set<string>();
  const chain = (value: any) => { const q: any = { then: (f: any) => Promise.resolve(value).then(f) }; for (const n of ['select', 'not', 'is', 'neq', 'lte', 'order', 'range', 'eq', 'update']) q[n] = () => q; q.maybeSingle = () => Promise.resolve(value); q.single = () => Promise.resolve(value); return q; };
  const admin = {
    from: (t: string) => chain({ data: t === 'tasks' ? [{ id: 'r1', unidade_id: 'U', fu_matriculados_lead_id: 'L', fu_matriculados_etapa: 'M+3', prazo: '2026-11-09' }] : t === 'leads' ? { nome: 'ALUNO FICTICIO', telefone: '81999990000', ativo: true, is_matriculado: true } : { nome: 'EVO TESTE' }, error: null }),
    rpc: (name: string, args: any) => { if (name === 'contato_observar') return { data: { modo: 'observacao', permitido: true }, error: null }; sim.claims.push(`${args.p_task}@${args.p_dia}`); const k = `${args.p_task}@${args.p_dia}`; const v = !claimed.has(k); claimed.add(k); return { data: v, error: null }; },
  };
  const deps = { resolve: async () => ({ id: 'grp', group_type: 'comercial' as const, telegram_chat_id: -99, telegram_title: 'COMERCIAL' }), send: async (p: any) => { sim.sends.push(p); return { ok: true, message_id: sim.sends.length }; } };
  return (now: Date, taskId?: string) => sendEnrollmentWelcomeFu(admin, false, taskId, now, deps);
}

// Fora da janela: sábado, domingo, feriado, meia-noite, madrugada, antes das 08h e depois das 18h.
const BLOQUEADOS = ['2026-11-07T10:00', '2026-11-08T10:00', '2026-11-20T10:00', '2026-11-09T00:00', '2026-11-09T03:00', '2026-11-09T07:59', '2026-11-09T18:00', '2026-11-09T21:30'];

for (const perfil of ['recepcao', 'gerente', 'coordenador'] as const) {
  Deno.test(`${perfil}: nada sai fora da janela; sai uma única vez às 08h do dia útil seguinte`, async () => {
    const sim: Sim = { sends: [], claims: [] };
    const original = globalThis.fetch, token = Deno.env.get('TELEGRAM_BOT_TOKEN');
    Deno.env.set('TELEGRAM_BOT_TOKEN', 'test-only');
    let run: (now: Date) => Promise<any>;
    if (perfil === 'recepcao') run = recepcao(sim);
    else {
      globalThis.fetch = mockFetch(sim, perfil) as typeof fetch;
      const admin = createClient('http://mock.local', 'test', { auth: { persistSession: false } });
      run = (now) => perfil === 'gerente' ? sendManagerExperienceFu(admin, false, now) : sendTechnicalFu(admin, false, now);
    }
    try {
      for (const h of BLOQUEADOS) {
        const r = await run(R(h));
        eq(r.skipped !== undefined, true, `${perfil} ${h} deveria aguardar`);
      }
      eq(sim.sends.length, 0, `${perfil}: envio fora da janela`);
      eq(sim.claims.length, 0, `${perfil}: reserva fora da janela consumiria o aviso`);
      await run(R('2026-11-09T08:00'));
      eq(sim.sends.length, 1, `${perfil}: aviso pendente perdido às 08h`);
      eq(sim.sends[0].chat_id, -99, `${perfil}: grupo da unidade`);
      await run(R('2026-11-09T08:30'));
      await run(R('2026-11-09T14:00'));
      eq(sim.sends.length, 1, `${perfil}: duplicidade no mesmo dia`);
    } finally {
      globalThis.fetch = original;
      if (token) Deno.env.set('TELEGRAM_BOT_TOKEN', token); else Deno.env.delete('TELEGRAM_BOT_TOKEN');
    }
  });
}

Deno.test('coordenador: aviso do grupo não depende de vínculo individual e pode ser limitado a Setúbal', async () => {
  const sim: Sim = { sends: [], claims: [] };
  const original = globalThis.fetch, token = Deno.env.get('TELEGRAM_BOT_TOKEN');
  const base = mockFetch(sim, 'coordenador');
  Deno.env.set('TELEGRAM_BOT_TOKEN', 'test-only');
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    if (url.pathname.endsWith('/cronograma_funcionarios') || url.pathname.endsWith('/user_roles')) return Response.json([]);
    return base(input, init);
  }) as typeof fetch;
  try {
    const admin = createClient('http://mock.local', 'test', { auth: { persistSession: false } });
    const result = await sendTechnicalFu(admin, false, R('2026-11-27T11:50'), 'SETUBAL');
    eq(sim.taskUnitFilter, 'eq.SETUBAL', 'escopo da execução manual');
    eq(sim.sends.length, 1, 'grupo recebe sem coordenador vinculado');
    eq(sim.sends[0].text.includes('[COORDENADOR]'), true, 'responsável fica para o coordenador preencher');
    eq(result.results[0].status, 'enviado');
  } finally {
    globalThis.fetch = original;
    if (token) Deno.env.set('TELEGRAM_BOT_TOKEN', token); else Deno.env.delete('TELEGRAM_BOT_TOKEN');
  }
});

Deno.test('recepcao: disparo imediato de nova matrícula (task_id) também respeita a janela', async () => {
  const sim: Sim = { sends: [], claims: [] };
  const run = recepcao(sim);
  const fora = await run(R('2026-11-07T23:10'), 'r1');
  eq(fora.skipped, 'fim_de_semana');
  eq(sim.sends.length, 0);
  await run(R('2026-11-10T09:15'), 'r1');
  eq(sim.sends.length, 1, 'dentro da janela o disparo imediato continua funcionando');
});
