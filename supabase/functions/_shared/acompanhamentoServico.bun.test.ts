import { test, expect } from 'bun:test';
import { criarLeitorServicoOS, CONSULTAS_HOMOLOGACAO_SERVICO, SECRET_SERVICO_OS, type ConsultaServicoOS } from './acompanhamentoServico.ts';
import { UNIDADES_DIRETAS_OS } from './acompanhamentoDireto.ts';
import { LEITOR_OS } from './acompanhamentoOSContrato.ts';

// Public synthetic fixture, never read a real secret in tests.
const fixture = 'public_fixture_'.padEnd(64, 'x');
const q: ConsultaServicoOS = { unidadeCRM: '00000000-0000-0000-0000-000000000000', aba: 'renovacoes', dias: 30 };
const coverage = { renovacoes: 'contratos_ativos_status_1_4_5', frequencia: 'acessos_fisicos_janela_retida', treinos: 'nova_versao_abc', aniversariantes: 'ativos_oficiais_abc' };
function envelope(query: ConsultaServicoOS) {
  const aba = query.aba, unit = UNIDADES_DIRETAS_OS[query.unidadeCRM];
  const list = { status: 'ok', itens: [], total: 0, proximo_cursor: null };
  return { versao: '2.0', aba, unit_id: unit, respondido_em: '2026-11-22T23:32:00Z', atualizado_em: null,
    autenticacao: 'servico', escopo_cobertura: coverage[aba], fonte: { renovacoes: 'E3', frequencia: 'E5', treinos: 'E1', aniversariantes: 'E2' }[aba],
    status: aba === 'treinos' ? 'parcial' : 'ok', dias: query.dias ?? 30,
    ...(aba === 'treinos' ? { vencidos: list, a_vencer: list, validade_ausente: 2 } : list),
    ...(aba === 'frequencia' ? { sem_checkin: list, indicadores: { ativos: 12, ultima_presenca_desconhecida: 2 }, totais: { '7': 1, '14': 2, '21': 3, '30': 4 } } : {}) };
}
const env = (name: string) => name === SECRET_SERVICO_OS ? fixture : undefined;
test('Secret ausente bloqueia antes de qualquer leitura, sem fallback a outra credencial', async () => {
  const names: string[] = []; let calls = 0;
  const ler = criarLeitorServicoOS({ getEnv: name => { names.push(name); return undefined; }, fetcher: async () => { calls++; throw new Error('não deve chamar'); } });
  expect(await ler(q)).toEqual({ estado: 'bloqueado', motivo: 'secret_servico_pendente' });
  expect(names).toEqual(['EVO_OS_SERVICE_API_KEY']); expect(calls).toBe(0);
});
test('só aceita Setúbal, Boa Viagem e Madalena e as quatro leituras de serviço', async () => {
  let calls = 0;
  const ler = criarLeitorServicoOS({ getEnv: env, fetcher: async () => { calls++; throw new Error('não deve chamar'); } });
  expect(CONSULTAS_HOMOLOGACAO_SERVICO.length).toBe(12);
  expect(new Set(CONSULTAS_HOMOLOGACAO_SERVICO.map(c => UNIDADES_DIRETAS_OS[c.unidadeCRM]))).toEqual(new Set([
    'fab23884-583b-483a-a40c-fa5161d6f710', '26a78d7b-74c5-4685-a472-573ff4d1b235', 'c2011c2f-5f1a-4231-b649-02eaa8d55805']));
  for (const bad of [{ ...q, unidadeCRM: 'aflitos' }, { ...q, unidadeCRM: 'santa-cruz' }, { ...q, aba: 'operacao' }]) {
    expect((await ler(bad as ConsultaServicoOS)).estado).toBe('bloqueado');
  }
  expect(calls).toBe(0);
});
test('12 consultas sintéticas usam Bearer e modo service, sem sessão nem identidade de usuário', async () => {
  let calls = 0;
  for (const query of CONSULTAS_HOMOLOGACAO_SERVICO) {
    const ler = criarLeitorServicoOS({ getEnv: env, fetcher: async (url, init) => {
      calls++; expect(url).toBe(LEITOR_OS); expect(init?.redirect).toBe('error');
      const h = new Headers(init?.headers), b = JSON.parse(String(init?.body));
      expect(h.get('authorization') === `Bearer ${fixture}`).toBe(true);
      expect(h.get('x-crm-auth-mode')).toBe('service');
      for (const name of ['x-crm-user-ref', 'x-crm-session-ref', 'x-crm-unit-ids', 'origin', 'sec-fetch-mode']) expect(h.has(name)).toBe(false);
      expect('crm_user_ref' in b).toBe(false); expect(b.unit_id).toBe(UNIDADES_DIRETAS_OS[query.unidadeCRM]);
      return Response.json({ ...envelope(query), key: fixture, debug: fixture });
    } });
    const result = await ler(query); expect(result.estado).toBe('ok');
    expect(JSON.stringify(result).includes(fixture)).toBe(false);
    if ('autenticacao' in result) expect(result.autenticacao).toBe('servico');
    if (query.aba === 'frequencia' && 'acompanhamento' in result) expect(result.acompanhamento?.indicadores.ativos).toBe(12);
  }
  expect(calls).toBe(12);
});
test('cursores de treinos são preservados separadamente; frequência mantém sem check-in sem inventar cobertura', async () => {
  const query: ConsultaServicoOS = { ...q, aba: 'treinos', cursor: '100', limite: 100 };
  const ler = criarLeitorServicoOS({ getEnv: env, fetcher: async (_url, init) => {
    expect(JSON.parse(String(init?.body)).cursor).toBe('100');
    const e = envelope(query); return Response.json({ ...e, vencidos: { status: 'ok', itens: [], total: 300, proximo_cursor: '200' }, a_vencer: { status: 'ok', itens: [], total: 0, proximo_cursor: null } });
  } });
  const r = await ler(query);
  expect(r.estado).toBe('ok');
  if (!('vencidos' in r) || !('a_vencer' in r)) throw new Error('listas ausentes');
  expect(r.vencidos.proximoCursor).toBe('200'); expect(r.a_vencer.proximoCursor).toBeNull(); expect(r.parcial).toBe(true);
});
test('janelas, limite de 200 e cursor máximo de 100000 são validados antes do transporte', async () => {
  let calls = 0;
  const ler = criarLeitorServicoOS({ getEnv: env, fetcher: async () => { calls++; throw new Error('não deve chamar'); } });
  for (const bad of [{ ...q, dias: 14 }, { ...q, limite: 201 }, { ...q, cursor: '100001' }, { ...q, aba: 'treinos', dias: 15 }, { ...q, aba: 'frequencia', dias: 15 }]) {
    expect((await ler(bad as ConsultaServicoOS)).estado).toBe('bloqueado');
  }
  expect(calls).toBe(0);
});
test('429 preserva retry-after e nenhum erro faz retry ou retorna corpo da origem', async () => {
  for (const status of [401, 403, 409, 422, 429, 500]) {
    let calls = 0;
    const ler = criarLeitorServicoOS({ getEnv: env, fetcher: async () => { calls++; return new Response(fixture, { status, headers: { 'retry-after': '120' } }); } });
    const r = await ler(q); expect(calls).toBe(1); expect(JSON.stringify(r).includes(fixture)).toBe(false);
    if (status === 429) expect(r).toEqual({ estado: 'limite', tentarEmSegundos: 120 });
    if (status === 401 || status === 403) expect(r.estado).toBe('sem_acesso');
  }
});
test('resposta pessoal, unidade errada, cobertura inválida, cursor repetido e corpo excessivo falham fechados', async () => {
  for (const patch of [{ autenticacao: 'usuario' }, { unit_id: 'outra-unidade' }, { escopo_cobertura: 'inventada' }, { proximo_cursor: '0' }]) {
    const ler = criarLeitorServicoOS({ getEnv: env, fetcher: async () => Response.json({ ...envelope(q), ...patch }) });
    expect((await ler(q)).estado).toBe('indisponivel');
  }
  const ler = criarLeitorServicoOS({ getEnv: env, fetcher: async () => new Response('x'.repeat(1024 * 1024 + 1)) });
  expect((await ler(q)).estado).toBe('indisponivel');
});
test('credenciais em argumentos e transporte com erro não são aceitos nem refletidos', async () => {
  let calls = 0;
  const ler = criarLeitorServicoOS({ getEnv: env, fetcher: async () => { calls++; throw new Error(fixture); } });
  expect((await ler({ ...q, key: fixture } as ConsultaServicoOS)).estado).toBe('bloqueado'); expect(calls).toBe(0);
  expect(await ler(q)).toEqual({ estado: 'indisponivel', motivo: 'falha_leitura' }); expect(calls).toBe(1);
});
test('cobertura insuficiente continua indisponível mesmo com status HTTP 200', async () => {
  const query: ConsultaServicoOS = { unidadeCRM: q.unidadeCRM, aba: 'aniversariantes' };
  const ler = criarLeitorServicoOS({ getEnv: env, fetcher: async () => Response.json({ ...envelope(query), status: 'indisponivel', motivo: 'cobertura_ativos_insuficiente', coletado_em: '2026-11-22T22:00:00Z' }) });
  const r = await ler(query);
  expect(r.estado).toBe('indisponivel');
  if (!('motivo' in r) || !('coletadoEm' in r)) throw new Error('cobertura ausente');
  expect(r.motivo).toBe('cobertura_ativos_insuficiente'); expect(r.coletadoEm).toBe('2026-11-22T22:00:00Z');
});