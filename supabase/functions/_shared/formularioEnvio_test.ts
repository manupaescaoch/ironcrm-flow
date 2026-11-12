// Envio único dos formulários de encerramento ao Telegram.
// Banco e Telegram fictícios em memória: nenhuma mensagem real, nenhum dado de produção.
import { assert, assertEquals } from 'jsr:@std/assert@1';
import { executeNotification, chaveIdempotencia, unidadesPausadas, type NotifyDeps } from './notifyFormularioCore.ts';
import { registrarPendente, type EnvioStore } from './formularioEnvioClaim.ts';

function memStore() {
  const rows = new Map<string, Record<string, unknown>>();
  const store: EnvioStore = {
    async insertIfAbsent(key, row) {
      if (rows.has(key)) return false;
      rows.set(key, { ...row, idempotency_key: key });
      return true;
    },
    async updateIfStatus(key, from, patch) {
      const r = rows.get(key);
      if (!r || !from.includes(String(r.status))) return false;
      rows.set(key, { ...r, ...patch });
      return true;
    },
    async getStatus(key) { return (rows.get(key)?.status as string) ?? null; },
    async update(key, patch) { const r = rows.get(key); if (r) rows.set(key, { ...r, ...patch }); },
  };
  return { rows, store };
}

const GRUPOS: Record<string, { id: string; group_type: 'encerramentos'; telegram_chat_id: number; telegram_title: string }> = {
  'BOA VIAGEM': { id: 'g-bv', group_type: 'encerramentos', telegram_chat_id: -1001, telegram_title: 'BV' },
  MADALENA: { id: 'g-mad', group_type: 'encerramentos', telegram_chat_id: -1002, telegram_title: 'MAD' },
  SETUBAL: { id: 'g-set', group_type: 'encerramentos', telegram_chat_id: -1003, telegram_title: 'SET' },
};

type Resp = { ok: boolean; error?: string; message_id?: number };
function deps(store: EnvioStore, respostas: Resp[] = [], semGrupo = false) {
  const enviados: { chat: number; text: string }[] = [];
  let n = 0;
  const d: NotifyDeps = {
    supabase: null,
    store,
    rateLimit: async () => ({ ok: true }),
    resolveGrupo: async (_t, unidade) => (semGrupo ? null : GRUPOS[unidade] ?? null),
    send: async (grupo, text) => {
      enviados.push({ chat: grupo.telegram_chat_id, text });
      await new Promise((r) => setTimeout(r, 5));
      return respostas[n++] ?? { ok: true, message_id: 9000 + n };
    },
  };
  return { d, enviados };
}

const ROW = { nome: 'TESTE FICTICIO', unidade: 'MADALENA', turno: 'NOITE', experimentais_realizadas: 3, observacao_gestao: 'OBS FICTICIA' };
const ctx = (unidade: string, resposta_id: string) => ({
  tipo_formulario: 'estagiario_lider' as const, unidade, unidade_id: null, resposta_id, origem: 'public_form' as const,
});
const ID = '00000000-0000-4000-8000-000000000001';

Deno.test('envio confirmado grava status, horário e ID da mensagem do Telegram', async () => {
  const { rows, store } = memStore();
  const { d, enviados } = deps(store);
  const r = await executeNotification(ctx('MADALENA', ID), { ...ROW }, d);
  assertEquals(r.status, 200);
  assertEquals(enviados.length, 1);
  assert(enviados[0].text.includes('TESTE FICTICIO') && enviados[0].text.includes('OBS FICTICIA'));
  const row = rows.get(await chaveIdempotencia('estagiario_lider', 'MADALENA', ID))!;
  assertEquals(row.status, 'enviado');
  assertEquals(row.telegram_message_id, 9001);
  assert(typeof row.sent_at === 'string');
  assertEquals(row.error_message, null);
});

Deno.test('cada unidade vai ao seu próprio grupo', async () => {
  const { store } = memStore();
  const { d, enviados } = deps(store);
  await executeNotification(ctx('BOA VIAGEM', '00000000-0000-4000-8000-0000000000b1'), { ...ROW, unidade: 'BOA VIAGEM' }, d);
  await executeNotification(ctx('MADALENA', '00000000-0000-4000-8000-0000000000b2'), { ...ROW }, d);
  await executeNotification(ctx('SETUBAL', '00000000-0000-4000-8000-0000000000b3'), { ...ROW, unidade: 'SETUBAL' }, d);
  assertEquals(enviados.map((e) => e.chat), [-1001, -1002, -1003]);
});

Deno.test('duas chamadas simultâneas da mesma resposta geram uma única mensagem', async () => {
  const { store } = memStore();
  const { d, enviados } = deps(store);
  const [a, b] = await Promise.all([
    executeNotification(ctx('SETUBAL', ID), { ...ROW }, d),
    executeNotification(ctx('SETUBAL', ID), { ...ROW }, d),
  ]);
  assertEquals(enviados.length, 1);
  assertEquals([a.body.sent, b.body.sent].filter(Boolean).length, 1);
  const again = await executeNotification(ctx('SETUBAL', ID), { ...ROW }, d);
  assertEquals(again.body.reason, 'duplicate');
  assertEquals(enviados.length, 1);
});

Deno.test('Telegram recusou: fica pendente com erro e a nova tentativa envia uma vez', async () => {
  const { rows, store } = memStore();
  const recusa = { ok: false, error: 'Não foi possível concluir a solicitação ao Telegram' };
  const { d, enviados } = deps(store, [recusa, recusa, { ok: true, message_id: 77 }]);
  const r1 = await executeNotification(ctx('BOA VIAGEM', ID), { ...ROW }, d);
  assertEquals(r1.status, 502);
  const key = await chaveIdempotencia('estagiario_lider', 'BOA VIAGEM', ID);
  assertEquals(rows.get(key)!.status, 'pendente');
  assert(String(rows.get(key)!.error_message).includes('Não foi possível'));
  const r2 = await executeNotification(ctx('BOA VIAGEM', ID), { ...ROW }, d);
  assertEquals(r2.body.sent, true);
  assertEquals(rows.get(key)!.status, 'enviado');
  assertEquals(rows.get(key)!.telegram_message_id, 77);
  assertEquals(enviados.length, 3); // 2 recusadas + 1 entregue
});

Deno.test('timeout: sem segunda tentativa e bloqueado contra reenvio automático', async () => {
  const { rows, store } = memStore();
  const { d, enviados } = deps(store, [{ ok: false, error: 'Telegram indisponível temporariamente' }]);
  const r1 = await executeNotification(ctx('MADALENA', ID), { ...ROW }, d);
  assertEquals(r1.status, 502);
  assertEquals(enviados.length, 1);
  const key = await chaveIdempotencia('estagiario_lider', 'MADALENA', ID);
  assertEquals(rows.get(key)!.status, 'enviando');
  assert(String(rows.get(key)!.error_message).startsWith('entrega incerta'));
  const r2 = await executeNotification(ctx('MADALENA', ID), { ...ROW }, d);
  assertEquals(r2.body.reason, 'in_progress');
  assertEquals(enviados.length, 1);
});

Deno.test('resposta registrada como pendente antes do envio é enviada uma vez', async () => {
  const { rows, store } = memStore();
  const key = await chaveIdempotencia('estagiario_lider', 'SETUBAL', ID);
  await registrarPendente(store, key, { tipo_formulario: 'estagiario_lider', unidade: 'SETUBAL', resposta_id: ID, origem: 'public_form' });
  await registrarPendente(store, key, { status: 'ignorado' });
  assertEquals(rows.get(key)!.status, 'pendente');
  const { d, enviados } = deps(store);
  await executeNotification(ctx('SETUBAL', ID), { ...ROW }, d);
  assertEquals(rows.get(key)!.status, 'enviado');
  assertEquals(enviados.length, 1);
  await registrarPendente(store, key, { tipo_formulario: 'estagiario_lider' });
  assertEquals(rows.get(key)!.status, 'enviado');
});

Deno.test('sem grupo conectado: nada enviado e nova tentativa permitida', async () => {
  const { rows, store } = memStore();
  const sem = deps(store, [], true);
  await executeNotification(ctx('MADALENA', ID), { ...ROW }, sem.d);
  const key = await chaveIdempotencia('estagiario_lider', 'MADALENA', ID);
  assertEquals(rows.get(key)!.status, 'sem_grupo');
  assertEquals(sem.enviados.length, 0);
  const com = deps(store);
  await executeNotification(ctx('MADALENA', ID), { ...ROW }, com.d);
  assertEquals(rows.get(key)!.status, 'enviado');
  assertEquals(com.enviados.length, 1);
});

Deno.test('os cinco tipos de formulário levam nome, unidade e conteúdo ao grupo, uma vez cada', async () => {
  const { rows, store } = memStore();
  const { d, enviados } = deps(store);
  const casos: Array<[string, Record<string, unknown>]> = [
    ['estagiario_lider', { nome: 'ESTAGIARIO FICTICIO', turno: 'NOITE', observacao_gestao: 'CONTEUDO TURNO' }],
    ['coordenador_unidade', { nome: 'GERENTE FICTICIO', turno: 'NOITE', observacoes: 'CONTEUDO GERENTE' }],
    ['coordenador_horario', { nome: 'COORDENADOR FICTICIO', turno: 'NOITE', data: '2026-11-09' }],
    ['relatorio_comercial', { nome: 'COMERCIAL FICTICIO', data: '2026-11-09' }],
    ['coordenador_tecnico', { coordenador_nome: 'TECNICO FICTICIO', data: '2026-11-09', unidade: 'MADALENA' }],
  ];
  let i = 0;
  for (const [tipo, row] of casos) {
    const id = `00000000-0000-4000-8000-00000000010${i++}`;
    const c = { ...ctx('MADALENA', id), tipo_formulario: tipo as 'estagiario_lider' };
    await executeNotification(c, { ...row }, d);
    await executeNotification(c, { ...row }, d); // repetição não duplica
    const reg = rows.get(await chaveIdempotencia(tipo as 'estagiario_lider', 'MADALENA', id))!;
    assertEquals(reg.status, 'enviado');
    assertEquals(reg.resposta_id, id);
  }
  assertEquals(enviados.length, 5);
  const nomes = ['ESTAGIARIO FICTICIO', 'GERENTE FICTICIO', 'COORDENADOR FICTICIO', 'COMERCIAL FICTICIO', 'TECNICO FICTICIO'];
  nomes.forEach((n, k) => assert(enviados[k].text.includes(n), `nome ausente: ${n}`));
  enviados.forEach((e) => assert(/Madalena|MADALENA/.test(e.text), 'unidade ausente'));
});

Deno.test('unidade com envio pausado não manda resposta ao grupo e registra o motivo', async () => {
  const { rows, store } = memStore();
  const { d, enviados } = deps(store);
  d.envioPausado = async (u) => unidadesPausadas('MADALENA').has(u);
  const r = await executeNotification(ctx('MADALENA', '00000000-0000-4000-8000-0000000000c1'), { ...ROW }, d);
  assertEquals(r.body.reason, 'paused');
  assertEquals(enviados.length, 0);
  const row = rows.get(await chaveIdempotencia('estagiario_lider', 'MADALENA', '00000000-0000-4000-8000-0000000000c1'))!;
  assertEquals(row.status, 'sem_grupo');
  assertEquals(row.error_message, 'envio ao grupo pausado para a unidade');
});

Deno.test('pausa da Madalena não afeta Boa Viagem e Setúbal', async () => {
  const { store } = memStore();
  const { d, enviados } = deps(store);
  d.envioPausado = async (u) => unidadesPausadas('MADALENA').has(u);
  await executeNotification(ctx('BOA VIAGEM', '00000000-0000-4000-8000-0000000000c2'), { ...ROW, unidade: 'BOA VIAGEM' }, d);
  await executeNotification(ctx('SETUBAL', '00000000-0000-4000-8000-0000000000c3'), { ...ROW, unidade: 'SETUBAL' }, d);
  assertEquals(enviados.map((e) => e.chat), [-1001, -1003]);
});

Deno.test('lista de pausa aceita acentos e ignora valores inválidos', () => {
  assertEquals([...unidadesPausadas(' madalena , SETÚBAL, XYZ')].sort(), ['MADALENA', 'SETUBAL']);
  assertEquals(unidadesPausadas(null).size, 0);
});
