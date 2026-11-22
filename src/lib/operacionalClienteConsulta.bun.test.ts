import { describe, expect, test } from 'bun:test';
import { BLOQUEIO_OPERACIONAL, clienteOperacionalConsulta } from './operacionalClienteConsulta';

function fixture() {
  let escritas = 0;
  let leituras = 0;
  const builder = {
    select() { leituras++; return this; },
    eq() { return this; },
    insert() { escritas++; return this; },
    update() { escritas++; return this; },
    upsert() { escritas++; return this; },
    delete() { escritas++; return this; },
    then(resolve: (result: { data: unknown[]; error: null }) => unknown) { return Promise.resolve({ data: [], error: null }).then(resolve); },
  };
  const service = { invoke: async () => { escritas++; return { data: [], error: null }; } };
  const storage = { from: () => ({ upload: async () => { escritas++; }, remove: async () => { escritas++; } }) };
  const real = { from: () => builder, functions: service, storage, rpc: () => { escritas++; return builder; } };
  return { real, client: clienteOperacionalConsulta(real), counters: () => ({ escritas, leituras }) };
}

describe('Comandos originais sem escrita hospedada no teste', () => {
  test('criar tarefa não chama insert real', async () => {
    const f = fixture(); const r = await f.client.from().insert();
    expect(r.error?.message).toBe(BLOQUEIO_OPERACIONAL); expect(f.counters().escritas).toBe(0);
  });
  test('editar e atribuir não chamam update real', async () => {
    const f = fixture(); const r = await f.client.from().update().eq().select();
    expect(r.error?.message).toBe(BLOQUEIO_OPERACIONAL); expect(f.counters().escritas).toBe(0);
  });
  test('concluir execução não chama upsert real', async () => {
    const f = fixture(); const r = await f.client.from().upsert();
    expect(r.error?.message).toBe(BLOQUEIO_OPERACIONAL); expect(f.counters().escritas).toBe(0);
  });
  test('excluir checklist não chama delete real mesmo depois de filtros', async () => {
    const f = fixture(); const r = await f.client.from().select().eq().delete();
    expect(r.error?.message).toBe(BLOQUEIO_OPERACIONAL); expect(f.counters().escritas).toBe(0);
  });
  test('arquivos não fazem upload nem exclusão real', async () => {
    const f = fixture(); await f.client.storage.from().upload(); await f.client.storage.from().remove();
    expect(f.counters().escritas).toBe(0);
  });
  test('funções e RPC não disparam integrações ou comandos reais', async () => {
    const f = fixture(); const r = await f.client.functions.invoke(); await f.client.rpc();
    expect(r.error?.message).toBe(BLOQUEIO_OPERACIONAL); expect(f.counters().escritas).toBe(0);
  });
  test('leituras continuam usando a fonte existente', async () => {
    const f = fixture(); const r = await f.client.from().select().eq();
    expect(r.data).toEqual([]); expect(f.counters()).toEqual({ escritas: 0, leituras: 1 });
  });
  test('cliente original não é modificado pela proteção de teste', async () => {
    const f = fixture(); await f.real.from().insert();
    expect(f.counters().escritas).toBe(1);
  });
});