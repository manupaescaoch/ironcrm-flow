import { describe, expect, test } from 'bun:test';
import { criarLaboratorio, proximoPrazoLab, coberturaRotinaLab, UNIDADES_LAB, type NovoItemLab } from './gestaoOperacionalLaboratorio';
const entrada = (unidade = 'lab:boa-viagem'): NovoItemLab => ({ unidade, origem: 'tarefa', titulo: 'VERIFICAR SALA FICTÍCIA', responsavel: 'PESSOA FICTÍCIA A', prazo: '2026-11-21', frequencia: 'diaria' });
async function local(run: (db: Awaited<ReturnType<typeof criarLaboratorio>>) => Promise<void>) {
  const db = await criarLaboratorio();
  try { await run(db); } finally { await db.encerrar(); }
}
describe('Laboratório local — não certifica autorização hospedada', () => {
  for (const origem of ['tarefa', 'atividade', 'rotina'] as const) {
    test(`${origem}: ciclo local completo mantém origem, unidade e histórico`, () => local(async db => {
      const i = await db.criar({ ...entrada(), origem });
      await db.editar(i.id, i.unidade, 'ITEM EDITADO', '2026-11-22');
      await db.reatribuir(i.id, i.unidade, 'PESSOA FICTÍCIA B');
      await db.checklist(i.id, i.unidade, [{ titulo: 'CHECK', concluido: true }]);
      await db.evidencia(i.id, i.unidade, 'EVIDÊNCIA');
      await db.concluir(i.id, i.unidade);
      await db.arquivar(i.id, i.unidade, true);
      const salvo = (await db.listar(i.unidade)).find(row => row.id === i.id);
      expect(salvo?.origem).toBe(origem); expect(salvo?.unidade).toBe('lab:boa-viagem');
      expect(salvo?.status).toBe('concluida'); expect(salvo?.arquivada).toBe(true);
      expect(salvo?.evidencias).toEqual(['EVIDÊNCIA']); expect(salvo?.checklist[0]?.concluido).toBe(true);
      const h = await db.historico(i.id, i.unidade);
      expect(h).toHaveLength(7); expect(h[0]?.depois.titulo).toBe(entrada().titulo);
      const primeiro = h[0];
      if (!primeiro) throw new Error('Histórico ausente');
      primeiro.depois.titulo = 'ALTERAÇÃO NO RETORNO';
      expect((await db.historico(i.id, i.unidade))[0]?.depois.titulo).toBe(entrada().titulo);
    }));
  }
  test('instâncias independentes nunca compartilham dados', () => local(async a => {
    await a.criar(entrada());
    await local(async b => expect(await b.listar('lab:boa-viagem')).toEqual([]));
    expect(await a.listar('lab:boa-viagem')).toHaveLength(1);
  }), 30000);
  test('cada uma das cinco unidades fictícias mantém seu próprio registro', () => local(async db => {
    for (const u of UNIDADES_LAB) await db.criar({ ...entrada(u.id), titulo: u.nome });
    for (const u of UNIDADES_LAB) expect((await db.listar(u.id)).map(i => i.titulo)).toEqual([u.nome]);
  }));
  test('rejeita unidade externa ao laboratório', () => local(async db => {
    await expect(db.criar(entrada('unidade-real'))).rejects.toThrow('laboratório');
  }));
  test('criação, edição e reatribuição persistem e deixam evidência do antes/depois', () => local(async db => {
    const i = await db.criar(entrada());
    await db.editar(i.id, i.unidade, 'TÍTULO NOVO', '2026-11-22');
    await db.reatribuir(i.id, i.unidade, 'PESSOA FICTÍCIA B');
    const [salvo] = await db.listar(i.unidade);
    expect(salvo?.titulo).toBe('TÍTULO NOVO'); expect(salvo?.prazo).toBe('2026-11-22');
    expect(salvo?.responsavel).toBe('PESSOA FICTÍCIA B');
    const h = await db.historico(i.id, i.unidade);
    expect(h.map(e => e.acao)).toEqual(['criação', 'edição', 'reatribuição']);
    expect(h[2]?.antes?.responsavel).toBe('PESSOA FICTÍCIA A');
    expect(h.every(e => e.operador === 'TESTADOR LOCAL' && Number.isFinite(Date.parse(e.instante)))).toBe(true);
  }));
  test('checagem completa e evidência não dão baixa global', () => local(async db => {
    const i = await db.criar({ ...entrada(), origem: 'rotina' });
    await db.checklist(i.id, i.unidade, [{ titulo: 'CHECK FICTÍCIO', concluido: true }]);
    await db.evidencia(i.id, i.unidade, 'EVIDÊNCIA FICTÍCIA');
    expect((await db.listar(i.unidade))[0]?.status).toBe('a_fazer');
    await db.concluir(i.id, i.unidade);
    expect((await db.listar(i.unidade))[0]?.status).toBe('concluida');
  }));
  test('conclusão repetida é idempotente e gera uma única próxima tarefa', () => local(async db => {
    const i = await db.criar(entrada());
    await db.concluir(i.id, i.unidade); await db.concluir(i.id, i.unidade);
    expect(await db.listar(i.unidade)).toHaveLength(2);
    expect((await db.historico(i.id, i.unidade)).filter(e => e.acao === 'conclusão expressa')).toHaveLength(1);
  }));
  test('recorrência manual repetida/concorrente gera somente uma próxima ocorrência', () => local(async db => {
    const i = await db.criar(entrada()); await db.concluir(i.id, i.unidade);
    const [a, b] = await Promise.all([db.gerarProxima(i.id, i.unidade), db.gerarProxima(i.id, i.unidade)]);
    expect(a.id).toBe(b.id); expect(a.prazo).toBe('2026-11-22');
    expect(await db.listar(i.unidade)).toHaveLength(2); expect(a.evidencias).toEqual([]);
  }));
  test('arquivar/restaurar preserva registro e histórico', () => local(async db => {
    const i = await db.criar(entrada()); await db.arquivar(i.id, i.unidade, true);
    expect((await db.listar(i.unidade))[0]?.arquivada).toBe(true);
    await db.arquivar(i.id, i.unidade, false);
    expect((await db.listar(i.unidade))[0]?.arquivada).toBe(false);
    expect((await db.historico(i.id, i.unidade)).map(e => e.acao)).toEqual(['criação', 'arquivamento', 'restauração']);
  }));
  test('ID de outra unidade não permite alteração nem consulta de histórico local', () => local(async db => {
    const i = await db.criar(entrada());
    await expect(db.editar(i.id, 'lab:madalena', 'NÃO ALTERAR', i.prazo)).rejects.toThrow('não encontrado');
    expect(await db.historico(i.id, 'lab:madalena')).toEqual([]);
    expect((await db.listar(i.unidade))[0]?.titulo).toBe(entrada().titulo);
  }));
  test('entrada inválida não deixa registro nem alteração parcial', () => local(async db => {
    await expect(db.criar({ ...entrada(), titulo: '' })).rejects.toThrow('título');
    const i = await db.criar(entrada());
    await expect(db.editar(i.id, i.unidade, 'NÃO SALVAR', '2026-02-30')).rejects.toThrow('Prazo inválido');
    expect((await db.listar(i.unidade))[0]?.titulo).toBe(i.titulo);
    expect(await db.historico(i.id, i.unidade)).toHaveLength(1);
  }));
  test('tarefa não concluída não gera recorrência', () => local(async db => {
    const i = await db.criar(entrada()); await expect(db.gerarProxima(i.id, i.unidade)).rejects.toThrow('Conclua');
  }));
});
describe('Calendário candidato local — intervalos do legado, sem alterar o legado', () => {
  for (const [freq, prazo] of [['diaria', '2026-11-22'], ['quinzenal', '2026-12-06'], ['mensal', '2026-12-21'], ['semanal:seg,sex', '2026-11-23']]) {
    test(freq, () => expect(proximoPrazoLab('2026-11-21', freq)).toBe(prazo));
  }
  test('limite final não permite uma nova ocorrência além da data', () => expect(proximoPrazoLab('2026-11-21', 'diaria', '2026-11-21')).toBeNull());
  test('final de mês preserva último dia válido', () => expect(proximoPrazoLab('2026-01-31', 'mensal')).toBe('2026-02-28'));
  test('semanal sem dias não inventa um calendário', () => expect(proximoPrazoLab('2026-11-21', 'semanal')).toBeNull());
  test('frequência de rotina não comprovada fica desconhecida', () => {
    expect(coberturaRotinaLab('mensal', 'sab')).toBeNull();
    expect(coberturaRotinaLab('semanal:seg,sex', 'sab')).toBe(false);
    expect(coberturaRotinaLab('semanal:seg,sex', 'seg')).toBe(true);
  });
});