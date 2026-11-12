import { assert, assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { CHAVE_PAUSA_GRUPO, grupoUnidadePausado, rotuloUnidade, unidadesPausadasLista } from './pausaGrupoUnidade.ts';
import { CHAVE_PAUSA_GRUPO as CHAVE_CORE } from './notifyFormularioCore.ts';

function fakeSupabase(valor: string | null, erro = false) {
  return {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => (erro ? { data: null, error: { message: 'x' } } : { data: valor === null ? null : { valor }, error: null }),
        }),
      }),
    }),
  } as any;
}

Deno.test('mesma chave dos encerramentos', () => {
  assertEquals(CHAVE_PAUSA_GRUPO, CHAVE_CORE);
});

Deno.test('reconhece nomes cadastrados e do NPS', () => {
  assertEquals(rotuloUnidade('EVO MADALENA'), 'MADALENA');
  assertEquals(rotuloUnidade('Madalena'), 'MADALENA');
  assertEquals(rotuloUnidade('EVO SETÚBAL'), 'SETUBAL');
  assertEquals(rotuloUnidade('BOA VIAGEM'), 'BOA VIAGEM');
  assertEquals(rotuloUnidade('EVO AFLITOS'), null);
});

Deno.test('Madalena pausada não afeta Boa Viagem e Setúbal', async () => {
  const sb = fakeSupabase('MADALENA');
  assert(await grupoUnidadePausado(sb, 'EVO MADALENA'));
  assert(await grupoUnidadePausado(sb, 'MADALENA'));
  assert(!(await grupoUnidadePausado(sb, 'EVO BOA VIAGEM')));
  assert(!(await grupoUnidadePausado(sb, 'SETÚBAL')));
});

Deno.test('sem configuração ou erro de leitura = envia normalmente', async () => {
  assert(!(await grupoUnidadePausado(fakeSupabase(null), 'MADALENA')));
  assert(!(await grupoUnidadePausado(fakeSupabase('MADALENA', true), 'MADALENA')));
  assertEquals([...unidadesPausadasLista('madalena, xpto ,Setúbal')].sort(), ['MADALENA', 'SETUBAL']);
});
