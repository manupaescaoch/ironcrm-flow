import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { emitirToken, validarToken, dataPermitida, TOKEN_TTL_MS, RespostaSchema } from './core.ts';

const S = 'segredo-teste';

Deno.test('token válido é aceito', async () => {
  assertEquals(await validarToken(S, await emitirToken(S)), 'ok');
});
Deno.test('token expirado é recusado', async () => {
  const t = await emitirToken(S, Date.now() - TOKEN_TTL_MS - 1000);
  assertEquals(await validarToken(S, t), 'expirado');
});
Deno.test('token forjado ou de outro segredo é recusado', async () => {
  const t = await emitirToken('outro');
  assertEquals(await validarToken(S, t), 'invalido');
  assertEquals(await validarToken(S, 'encerramento_tecnico.9999999999999.x.abc'), 'invalido');
  assertEquals(await validarToken(S, undefined), 'invalido');
});
Deno.test('data: só hoje até 3 dias atrás', () => {
  const now = new Date('2026-11-10T15:00:00Z');
  assertEquals(dataPermitida('2026-11-10', now), true);
  assertEquals(dataPermitida('2026-11-07', now), true);
  assertEquals(dataPermitida('2026-11-06', now), false);
  assertEquals(dataPermitida('2026-11-11', now), false);
});
Deno.test('unidade fora da lista é recusada', () => {
  assertEquals(RespostaSchema.safeParse({ unidade: 'AFLITOS' }).success, false);
});
