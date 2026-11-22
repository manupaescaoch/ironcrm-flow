import { describe, expect, test } from 'bun:test';
import { criarLeituraAcompanhamento as criar, normalizarPagina as normalizar, type CoberturaLeitura, type TransporteLeitura, type LeitorOS, type PedidoLeitura } from './acompanhamentoAlunosLeitura';
import { abasAcompanhamento } from './acompanhamentoAlunosTeste';

// Synthetic normalized envelopes, NOT captured OS responses or proof of real authorization.
const pedido: PedidoLeitura = { usuarioId: 'teste-usuario', unidadeId: '11111111-1111-4111-8111-111111111111', aba: 'renovacoes', cursor: null };
const catalogo = [{ crm_unit_id: pedido.unidadeId, os_unit_id: pedido.unidadeId }];
const normalizarPagina = (valor: unknown, p: PedidoLeitura, leitor: LeitorOS) => normalizar(valor, p, leitor, catalogo);
const criarLeituraAcompanhamento = (c: CoberturaLeitura, t?: TransporteLeitura) => criar(c, t, catalogo);
const pagina = () => ({ unidadeId: pedido.unidadeId, aba: pedido.aba, leitor: 'E3', atualizadoEm: '2026-11-21T02:00:00-03:00', parcial: false,
  fonte: { contract_version: '2.0', resource: 'renovacoes', status: 'available', reference_date: '2026-11-21', period: null,
    updated_at: '2026-11-21T02:00:00-03:00', last_attempt_at: null, stale: false, reason_code: null,
    coverage: { authorized_unit_ids: [pedido.unidadeId], covered_unit_ids: [pedido.unidadeId], missing_unit_ids: [], complete: true },
    pagination: { limit: 50, next_cursor: 'pagina-2', total: 1 } },
  indicadores: { 'Renovações urgentes': 0 }, registros: [{ id: 'sintetico', celulas: ['ALUNO TESTE', null, null, 'PENDENTE'] }], proximoCursor: 'pagina-2' });
const signal = () => new AbortController().signal;
describe('limite interno de leitura de acompanhamento', () => {
  test('sem delegação configurada não realiza transporte', async () => {
    expect(await criarLeituraAcompanhamento({})(pedido, signal())).toEqual({ estado: 'indisponivel', motivo: 'delegacao_pendente' });
  });
  test('aba sem cobertura não consulta fonte', async () => {
    let chamadas = 0;
    const ler = criarLeituraAcompanhamento({}, async () => { chamadas++; return pagina(); });
    expect((await ler(pedido, signal())).estado).toBe('indisponivel');
    expect(chamadas).toBe(0);
  });
  test('E0 permanece bloqueado inclusive para Setúbal sem homologação', async () => {
    let chamadas = 0;
    const ler = criarLeituraAcompanhamento({ renovacoes: 'E0' as LeitorOS }, async () => { chamadas++; return pagina(); });
    expect((await ler({ ...pedido, unidadeId: 'SETUBAL-NAO-MAPEADO' }, signal())).estado).toBe('indisponivel');
    expect(chamadas).toBe(0);
  });
  test('preserva zero comprovado e ausência como null sem inferir totais', () => {
    const result = normalizarPagina(pagina(), pedido, 'E3');
    expect(result?.indicadores['Renovações urgentes']).toBe(0);
    expect(result?.indicadores['Vencimentos próximos']).toBeNull();
    expect(result?.parcial).toBe(false);
  });
  test('rejeita resposta de outra unidade', () => {
    expect(normalizarPagina({ ...pagina(), unidadeId: 'OUTRA' }, pedido, 'E3')).toBeNull();
  });
  test('rejeita aba e leitor divergentes', () => {
    expect(normalizarPagina({ ...pagina(), aba: 'frequencia' }, pedido, 'E3')).toBeNull();
    expect(normalizarPagina({ ...pagina(), leitor: 'E2' }, pedido, 'E3')).toBeNull();
  });
  test('rejeita duplicação de identidade sem inventar deduplicação', () => {
    const p = pagina();
    expect(normalizarPagina({ ...p, registros: [...p.registros, ...p.registros] }, pedido, 'E3')).toBeNull();
  });
  test('paginação repassa cursor e impede repetição', async () => {
    let cursor: string | null = null;
    const ler = criarLeituraAcompanhamento({ renovacoes: 'E3' }, async p => { cursor = p.cursor; const result = pagina(); return { ...result, fonte: { ...result.fonte, pagination: { ...result.fonte.pagination, next_cursor: null } }, proximoCursor: null }; });
    expect((await ler({ ...pedido, cursor: 'pagina-2' }, signal())).estado).toBe('ok');
    expect(cursor).toBe('pagina-2');
    expect(normalizarPagina(pagina(), { ...pedido, cursor: 'pagina-2' }, 'E3')).toBeNull();
  });
  test('escopo incompleto não chama transporte', async () => {
    let chamadas = 0;
    const ler = criarLeituraAcompanhamento({ renovacoes: 'E3' }, async () => { chamadas++; return pagina(); });
    expect((await ler({ ...pedido, usuarioId: '' }, signal())).estado).toBe('sem_acesso');
    expect((await ler({ ...pedido, unidadeId: '' }, signal())).estado).toBe('sem_acesso');
    expect(chamadas).toBe(0);
  });
  test('cancelamento descarta resultado atrasado', async () => {
    const c = new AbortController();
    const ler = criarLeituraAcompanhamento({ renovacoes: 'E3' }, async () => { c.abort(); return pagina(); });
    expect((await ler(pedido, c.signal)).estado).toBe('erro');
  });
  test('falha não devolve detalhes sensíveis', async () => {
    const ler = criarLeituraAcompanhamento({ renovacoes: 'E3' }, async () => { throw new Error('detalhe privado'); });
    expect(await ler(pedido, signal())).toEqual({ estado: 'erro', motivo: 'falha_leitura' });
  });
  test('renovações aceita apenas E3, sem presumir cobertura de outras abas', async () => {
    for (const leitor of ['E1', 'E2', 'E3', 'E4', 'E5'] as const) {
      const ler = criarLeituraAcompanhamento({ renovacoes: leitor }, async () => ({ ...pagina(), leitor }));
      expect((await ler(pedido, signal())).estado).toBe(leitor === 'E3' ? 'ok' : 'erro');
    }
    for (const aba of abasAcompanhamento) {
      expect((await criarLeituraAcompanhamento({})({ ...pedido, aba: aba.id }, signal())).estado).toBe('indisponivel');
    }
  });
  test('rejeita envelope sem metadados e cobertura de outra unidade', () => {
    const p = pagina();
    expect(normalizarPagina({ ...p, fonte: undefined }, pedido, 'E3')).toBeNull();
    expect(normalizarPagina({ ...p, fonte: { ...p.fonte, coverage: { ...p.fonte.coverage, authorized_unit_ids: ['22222222-2222-4222-8222-222222222222'] } } }, pedido, 'E3')).toBeNull();
  });
  test('fonte antiga não apresenta indicadores como atuais', () => {
    const p = pagina();
    const result = normalizarPagina({ ...p, parcial: true, fonte: { ...p.fonte, status: 'partial', stale: true, reason_code: 'source_stale' } }, pedido, 'E3');
    expect(result?.indicadores['Renovações urgentes']).toBeNull();
  });
  test('rejeita cursor e limite incompatíveis com a fonte', () => {
    const p = pagina();
    expect(normalizarPagina({ ...p, proximoCursor: 'diferente' }, pedido, 'E3')).toBeNull();
    expect(normalizarPagina({ ...p, fonte: { ...p.fonte, pagination: { ...p.fonte.pagination, limit: 201 } } }, pedido, 'E3')).toBeNull();
  });
  test('sem vínculo explícito não presume UUID CRM igual ao OS', () => {
    expect(normalizar(pagina(), pedido, 'E3')).toBeNull();
  });
  test('UUIDs CRM e OS distintos usam somente o par comprovado', () => {
    const os = '22222222-2222-4222-8222-222222222222';
    const p = pagina();
    const valor = { ...p, fonte: { ...p.fonte, coverage: { authorized_unit_ids: [os], covered_unit_ids: [os], missing_unit_ids: [], complete: true } } };
    expect(normalizar(valor, pedido, 'E3', [{ crm_unit_id: pedido.unidadeId, os_unit_id: os }])?.unidadeId).toBe(pedido.unidadeId);
    expect(normalizarPagina(valor, pedido, 'E3')).toBeNull();
  });
  test('fonte parcial mesmo com unidade coberta não confirma zero', () => {
    const p = pagina();
    expect(normalizarPagina({ ...p, parcial: true, fonte: { ...p.fonte, status: 'partial', reason_code: 'incomplete_source' } }, pedido, 'E3')?.indicadores['Renovações urgentes']).toBeNull();
  });
  test('HTTP lógico indisponível não vira página vazia disponível', async () => {
    const p = pagina();
    const ler = criarLeituraAcompanhamento({ renovacoes: 'E3' }, async () => ({ ...p, parcial: true, registros: [], fonte: { ...p.fonte,
      status: 'unavailable', reason_code: 'source_missing', pagination: { ...p.fonte.pagination, total: null } } }));
    expect(await ler(pedido, signal())).toEqual({ estado: 'indisponivel', motivo: 'sem_cobertura' });
  });
});