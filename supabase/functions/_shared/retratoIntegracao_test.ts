import { comPrazo, decidirVerificacao, esperaPorFalhas, falhaDeComunicacao, precisaVerificar, VALIDADE_RETRATO_MS, INTERVALO_MINIMO_FORCADO_MS } from './retratoIntegracao.ts';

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

Deno.test('retrato: provedor fora do ar espera 30 s, 1, 2, 4, 8 e no máximo 10 min entre tentativas', () => {
  eq(esperaPorFalhas(0), 0);
  eq(esperaPorFalhas(1), 30_000);
  eq(esperaPorFalhas(2), 60_000);
  eq(esperaPorFalhas(3), 120_000);
  eq(esperaPorFalhas(5), 480_000);
  eq(esperaPorFalhas(6), 600_000, 'teto');
  eq(esperaPorFalhas(50), 600_000, 'teto com muitas falhas');
  const base = { status: 'conectado', updated_at: ha(3_600_000), falhas_seguidas: 3 };
  eq(precisaVerificar({ ...base, tentativa_em: ha(119_000) }, agora, false), false, '3 falhas, 119 s');
  eq(precisaVerificar({ ...base, tentativa_em: ha(120_000) }, agora, false), true, '3 falhas, 120 s');
});

Deno.test('retrato: chip desconectado não é reconsultado a cada abertura', () => {
  eq(precisaVerificar({ status: 'desconectado', updated_at: ha(1000), tentativa_em: ha(1000), falhas_seguidas: 1 }, agora, false), false);
  eq(precisaVerificar({ status: 'desconectado', updated_at: ha(31_000), tentativa_em: ha(31_000), falhas_seguidas: 1 }, agora, false), true);
});

Deno.test('retrato: com uma verificação em andamento, ninguém mais consulta, nem forçando', () => {
  const r = { status: 'conectado', updated_at: ha(3_600_000), reservada_ate: new Date(agora + 5000).toISOString() };
  eq(decidirVerificacao(r, agora, false).consultar, false);
  eq(decidirVerificacao(r, agora, true).consultar, false);
  eq((decidirVerificacao(r, agora, true) as any).motivo, 'em_andamento');
  eq(precisaVerificar({ ...r, reservada_ate: ha(1) }, agora, false), true, 'reserva vencida');
});

Deno.test('retrato: intervalo mínimo do "verificar agora" conta a partir da última tentativa, mesmo com falha', () => {
  const r = { status: 'conectado', updated_at: ha(3_600_000), verificado_em: ha(3_600_000), tentativa_em: ha(10_000), falhas_seguidas: 4 };
  eq(precisaVerificar(r, agora, true), false);
  eq(precisaVerificar({ ...r, tentativa_em: ha(INTERVALO_MINIMO_FORCADO_MS) }, agora, true), true);
});

Deno.test('retrato: validade usa a última confirmação, não a última gravação', () => {
  const r = { status: 'conectado', updated_at: ha(1000), verificado_em: ha(VALIDADE_RETRATO_MS + 1), tentativa_em: ha(VALIDADE_RETRATO_MS + 1), falhas_seguidas: 0 };
  eq(precisaVerificar(r, agora, false), true);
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
