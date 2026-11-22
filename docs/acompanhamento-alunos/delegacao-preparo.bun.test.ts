import { expect, test } from 'bun:test';
import { prepararPedidoDelegado, type DependenciasDelegacao } from './delegacao-preparo';

// Synthetic dependency results, never hosted OAuth or legitimate OS permission sessions.
const CRM = '11111111-1111-4111-8111-111111111111';
const OS = '22222222-2222-4222-8222-222222222222';
const concessao = () => ({ usuarioCRM: 'crm-sintetico', usuarioOS: 'os-sintetico', expiraEm: 200,
  revogada: false, usuarioAtivo: true, instinct: false, paginas: ['page:abc-evo'], unidades: [OS] });
const deps = (): DependenciasDelegacao => ({
  verificarSessaoCRM: async () => ({ usuarioId: 'crm-sintetico', ativo: true, acompanhamentoPermitido: true, unidades: [CRM] }),
  verificarConcessaoEDireitosOS: async () => concessao(),
  lerCatalogoAutorizado: async () => [{ crm_unit_id: CRM, os_unit_id: OS }],
});
const pedido = { reader: 'E2', unit_id: OS };
test('sem concessão não reutiliza a sessão CRM', async () => {
  expect(await prepararPedidoDelegado(CRM, pedido, { ...deps(), verificarConcessaoEDireitosOS: async () => null }, 100))
    .toEqual({ estado: 'bloqueado', motivo: 'delegacao_pendente' });
});
test('identidade da sessão vem do verificador, não do corpo', async () => {
  expect((await prepararPedidoDelegado(CRM, { ...pedido, usuarioId: 'admin' }, deps(), 100)).estado).toBe('bloqueado');
  expect((await prepararPedidoDelegado(CRM, pedido, deps(), 100)).estado).toBe('preparado');
});
test('revogação, expiração, usuário inativo, Instinct e concessão de outra pessoa bloqueiam', async () => {
  for (const patch of [{ revogada: true }, { expiraEm: 100 }, { usuarioAtivo: false }, { instinct: true }, { usuarioCRM: 'outro' }]) {
    expect(await prepararPedidoDelegado(CRM, pedido, { ...deps(), verificarConcessaoEDireitosOS: async () => ({ ...concessao(), ...patch }) }, 100))
      .toEqual({ estado: 'bloqueado', motivo: 'autorizacao' });
  }
});
test('direitos CRM e OS precisam permitir a mesma unidade mapeada', async () => {
  expect((await prepararPedidoDelegado(OS, pedido, deps(), 100)).estado).toBe('bloqueado');
  expect((await prepararPedidoDelegado(CRM, pedido, { ...deps(), verificarConcessaoEDireitosOS: async () => ({ ...concessao(), unidades: [] }) }, 100)).estado).toBe('bloqueado');
  expect(await prepararPedidoDelegado(CRM, pedido, { ...deps(), lerCatalogoAutorizado: async () => [] }, 100)).toEqual({ estado: 'bloqueado', motivo: 'sem_cobertura' });
});
test('Comparativo é independente de ABC EVO', async () => {
  const e4 = { reader: 'E4', unit_ids: [OS], periods: [{ start: '2026-11-01', end: '2026-11-22' }] };
  expect((await prepararPedidoDelegado(CRM, e4, deps(), 100)).estado).toBe('bloqueado');
  const comparativo = { ...deps(), verificarConcessaoEDireitosOS: async () => ({ ...concessao(), paginas: ['page:comparativo'] }) };
  expect((await prepararPedidoDelegado(CRM, e4, comparativo, 100)).estado).toBe('preparado');
  expect((await prepararPedidoDelegado(CRM, pedido, comparativo, 100)).estado).toBe('bloqueado');
});
test('E0, confirmação e proxy arbitrário não são pedidos delegáveis', async () => {
  for (const p of [{ reader: 'E0', unit_id: OS }, { ...pedido, rpc: 'student_birthday_confirm' }, { ...pedido, method: 'PATCH' }]) {
    expect((await prepararPedidoDelegado(CRM, p, deps(), 100)).estado).toBe('bloqueado');
  }
});
test('direitos são reconsultados em cada pedido, sem cache de concessão', async () => {
  let vezes = 0;
  const d = { ...deps(), verificarConcessaoEDireitosOS: async () => ({ ...concessao(), revogada: ++vezes > 1 }) };
  expect((await prepararPedidoDelegado(CRM, pedido, d, 100)).estado).toBe('preparado');
  expect((await prepararPedidoDelegado(CRM, pedido, d, 100)).estado).toBe('bloqueado');
  expect(vezes).toBe(2);
});
test('falha não expõe diagnóstico e não usa outra credencial', async () => {
  expect(await prepararPedidoDelegado(CRM, pedido, { ...deps(), verificarConcessaoEDireitosOS: async () => { throw Error('privado'); } }, 100))
    .toEqual({ estado: 'bloqueado', motivo: 'falha_verificacao' });
});