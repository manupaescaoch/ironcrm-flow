import { test, expect } from 'bun:test';
import { comNovasTentativas, falhaDefinitiva } from './formularioEnvioRetry';

const semEspera = async () => {};

test('falha de rede é repetida até o servidor confirmar', async () => {
  let chamadas = 0;
  const ok = await comNovasTentativas(async () => {
    chamadas++;
    if (chamadas < 3) throw new Error('rede');
    return { ok: true };
  }, 3, 0, semEspera);
  expect(ok).toBe(true);
  expect(chamadas).toBe(3);
});

test('recusa definitiva não é repetida', async () => {
  let chamadas = 0;
  const ok = await comNovasTentativas(async () => { chamadas++; return { ok: false, definitivo: true }; }, 3, 0, semEspera);
  expect(ok).toBe(false);
  expect(chamadas).toBe(1);
});

test('desiste depois de 3 tentativas e informa pendência', async () => {
  let chamadas = 0;
  const ok = await comNovasTentativas(async () => { chamadas++; return { ok: false }; }, 3, 0, semEspera);
  expect(ok).toBe(false);
  expect(chamadas).toBe(3);
});

test('só erros 4xx são definitivos', () => {
  expect(falhaDefinitiva(403)).toBe(true);
  expect(falhaDefinitiva(429)).toBe(true);
  expect(falhaDefinitiva(502)).toBe(false);
  expect(falhaDefinitiva(undefined)).toBe(false);
});
