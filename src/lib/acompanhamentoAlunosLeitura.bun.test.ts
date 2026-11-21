import { describe, expect, test } from 'bun:test';
import { criarLeituraAcompanhamento, normalizarPagina, type LeitorOS, type PedidoLeitura } from './acompanhamentoAlunosLeitura';
import { abasAcompanhamento } from './acompanhamentoAlunosTeste';

// Synthetic normalized envelopes, NOT captured OS responses or proof of real authorization.
const pedido: PedidoLeitura = { usuarioId: 'teste-usuario', unidadeId: 'teste-unidade', aba: 'renovacoes', cursor: null };
const pagina = () => ({ unidadeId: pedido.unidadeId, aba: pedido.aba, leitor: 'E1', atualizadoEm: null, parcial: true, indicadores: { 'Renovações urgentes': 0 }, registros: [{ id: 'sintetico', celulas: ['ALUNO TESTE', null, null, 'PENDENTE'] }], proximoCursor: 'pagina-2' });
const signal = () => new AbortController().signal;
describe('limite interno de leitura de acompanhamento', () => {
  test('sem contrato não realiza transporte', async () => {
    expect(await criarLeituraAcompanhamento({})(pedido, signal())).toEqual({ estado: 'indisponivel', motivo: 'contrato_pendente' });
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
    const result = normalizarPagina(pagina(), pedido, 'E1');
    expect(result?.indicadores['Renovações urgentes']).toBe(0);
    expect(result?.indicadores['Vencimentos próximos']).toBeNull();
    expect(result?.parcial).toBe(true);
  });
  test('rejeita resposta de outra unidade', () => {
    expect(normalizarPagina({ ...pagina(), unidadeId: 'OUTRA' }, pedido, 'E1')).toBeNull();
  });
  test('rejeita aba e leitor divergentes', () => {
    expect(normalizarPagina({ ...pagina(), aba: 'frequencia' }, pedido, 'E1')).toBeNull();
    expect(normalizarPagina({ ...pagina(), leitor: 'E2' }, pedido, 'E1')).toBeNull();
  });
  test('rejeita duplicação de identidade sem inventar deduplicação', () => {
    const p = pagina();
    expect(normalizarPagina({ ...p, registros: [...p.registros, ...p.registros] }, pedido, 'E1')).toBeNull();
  });
  test('paginação repassa cursor e impede repetição', async () => {
    let cursor: string | null = null;
    const ler = criarLeituraAcompanhamento({ renovacoes: 'E1' }, async p => { cursor = p.cursor; return { ...pagina(), proximoCursor: null }; });
    expect((await ler({ ...pedido, cursor: 'pagina-2' }, signal())).estado).toBe('ok');
    expect(cursor).toBe('pagina-2');
    expect(normalizarPagina(pagina(), { ...pedido, cursor: 'pagina-2' }, 'E1')).toBeNull();
  });
  test('escopo incompleto não chama transporte', async () => {
    let chamadas = 0;
    const ler = criarLeituraAcompanhamento({ renovacoes: 'E1' }, async () => { chamadas++; return pagina(); });
    expect((await ler({ ...pedido, usuarioId: '' }, signal())).estado).toBe('sem_acesso');
    expect((await ler({ ...pedido, unidadeId: '' }, signal())).estado).toBe('sem_acesso');
    expect(chamadas).toBe(0);
  });
  test('cancelamento descarta resultado atrasado', async () => {
    const c = new AbortController();
    const ler = criarLeituraAcompanhamento({ renovacoes: 'E1' }, async () => { c.abort(); return pagina(); });
    expect((await ler(pedido, c.signal)).estado).toBe('erro');
  });
  test('falha não devolve detalhes sensíveis', async () => {
    const ler = criarLeituraAcompanhamento({ renovacoes: 'E1' }, async () => { throw new Error('detalhe privado'); });
    expect(await ler(pedido, signal())).toEqual({ estado: 'erro', motivo: 'falha_leitura' });
  });
  test('aceita E1–E5 sem atribuir cobertura real às nove abas', async () => {
    for (const leitor of ['E1', 'E2', 'E3', 'E4', 'E5'] as const) {
      const ler = criarLeituraAcompanhamento({ renovacoes: leitor }, async () => ({ ...pagina(), leitor }));
      expect((await ler(pedido, signal())).estado).toBe('ok');
    }
    for (const aba of abasAcompanhamento) {
      expect((await criarLeituraAcompanhamento({})({ ...pedido, aba: aba.id }, signal())).estado).toBe('indisponivel');
    }
  });
});