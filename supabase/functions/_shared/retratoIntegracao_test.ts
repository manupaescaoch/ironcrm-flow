import { comPrazo, falhaDeComunicacao, precisaVerificar, VALIDADE_RETRATO_MS, INTERVALO_MINIMO_FORCADO_MS } from './retratoIntegracao.ts';

const eq = (a: unknown, b: unknown, m = '') => { if (a !== b) throw new Error(`${m}: esperado ${b}, obtido ${a}`); };
const agora = Date.parse('2026-11-20T10:00:00Z');
const ha = (ms: number) => new Date(agora - ms).toISOString();

Deno.test('retrato: sem retrato sempre consulta o serviço externo', () => {
  eq(precisaVerificar(null, agora, false), true);
});

Deno.test('retrato: conectado e com menos de 5 min serve sem consulta externa', () => {
  eq(precisaVerificar({ status: 'conectado', updated_at: ha(VALIDADE_RETRATO_MS - 1000) }, agora, false), false);
  eq(precisaVerificar({ status: 'conectado', updated_at: ha(VALIDADE_RETRATO_MS) }, agora, false), true, '5 min exatos');
});

Deno.test('retrato: estado de problema é reconsultado a cada abertura', () => {
  eq(precisaVerificar({ status: 'desconectado', updated_at: ha(1000) }, agora, false), true);
  eq(precisaVerificar({ status: 'erro', updated_at: ha(1000) }, agora, false), true);
});

Deno.test('retrato: "verificar agora" respeita intervalo mínimo de 30 s', () => {
  eq(precisaVerificar({ status: 'conectado', updated_at: ha(INTERVALO_MINIMO_FORCADO_MS - 1000) }, agora, true), false);
  eq(precisaVerificar({ status: 'conectado', updated_at: ha(INTERVALO_MINIMO_FORCADO_MS) }, agora, true), true);
});

Deno.test('retrato: data inválida ou no futuro força consulta', () => {
  eq(precisaVerificar({ status: 'conectado', updated_at: 'x' }, agora, false), true);
  eq(precisaVerificar({ status: 'conectado', updated_at: new Date(agora + 60_000).toISOString() }, agora, false), true);
});

Deno.test('falha de comunicação: só quando a resposta é apenas { error }', () => {
  eq(falhaDeComunicacao({ error: 'TypeError: error sending request' }), true);
  eq(falhaDeComunicacao({ connected: false, error: 'You are not connected.', smartphoneConnected: false }), false, 'desconectado de verdade');
  eq(falhaDeComunicacao({ connected: true, smartphoneConnected: true, session: true }), false);
  eq(falhaDeComunicacao(null), false);
});

Deno.test('prazo: consulta que não responde vira o valor de falha', async () => {
  const r = await comPrazo(new Promise<string>(() => {}), 20, 'falhou');
  eq(r, 'falhou');
  eq(await comPrazo(Promise.resolve('ok'), 1000, 'falhou'), 'ok');
});
