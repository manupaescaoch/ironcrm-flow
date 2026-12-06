import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { unidadeOperacional } from './unidadeOperacional.ts';

function fake(result: { data?: unknown; error?: unknown }) {
  const calls: string[] = [];
  const admin = {
    from(table: string) {
      calls.push(table);
      const q: any = {
        select: () => q,
        eq: () => q,
        maybeSingle: async () => ({ data: result.data ?? null, error: result.error ?? null }),
      };
      return q;
    },
  };
  return { admin, calls };
}

Deno.test('unidade ativa permite operação', async () => {
  const f = fake({ data: { ativo: true } });
  assertEquals(await unidadeOperacional(f.admin, 'unit'), true);
  assertEquals(f.calls, ['unidades']);
});

Deno.test('unidade inativa bloqueia operação', async () => {
  assertEquals(await unidadeOperacional(fake({ data: { ativo: false } }).admin, 'unit'), false);
});

Deno.test('unidade ausente, vazia ou com erro bloqueia sem exceção', async () => {
  assertEquals(await unidadeOperacional(fake({}).admin, 'unit'), false);
  assertEquals(await unidadeOperacional(fake({ error: { message: 'falha' } }).admin, 'unit'), false);
  assertEquals(await unidadeOperacional(fake({}).admin, null), false);
});
