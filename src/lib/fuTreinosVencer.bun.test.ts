import { expect, test } from 'bun:test';
import { UNIDADES_DIRETAS_OS } from '../../supabase/functions/_shared/acompanhamentoDireto.ts';
import { AGENDAMENTO_TREINOS, FU_TREINOS_VENCER_ATIVO, horarioTreinos, coletarTreinosSimulados, mensagensTreinos, simularExecucaoTreinos, type ContextoTreinos, type PaginaTreinos, type TreinoVencer, type EntregaSimulada } from '../../supabase/functions/_shared/fuTreinosVencerPreparacao.ts';

const unidadeId = Object.keys(UNIDADES_DIRETAS_OS)[0];
if (!unidadeId) throw new Error('fixture_sem_unidade');
const unit = UNIDADES_DIRETAS_OS[unidadeId];
const ctx: ContextoTreinos = { unidadeId, unidadeNome: 'EVO SETÚBAL', inicio: '2026-11-23', fim: '2026-11-29', gruposCoordenadoresValidos: 1 };
const aluno = (id = 'a', data: string | null = '2026-11-23'): TreinoVencer => ({ student_uid: `${unit}:${id}`, registro_uid: `${unit}:treino-${id}`, nome: 'ALUNO SIMULADO', professor: null, data });
const pagina = (itens = [aluno()], total = itens.length, proximoCursor: string | null = null): PaginaTreinos => ({ estado: 'ok', versao: '2.0', aba: 'treinos', unidadeId, unit_id: unit, dias: 7, referencia: ctx.inicio, parcial: false, a_vencer: { status: 'ok', itens, total, proximoCursor } });
const agora = new Date('2026-11-23T11:21:00Z');
function entrega() {
  const chaves = new Set<string>();
  const enviados: string[] = [];
  const logs: Parameters<EntregaSimulada['registrar']>[0][] = [];
  const deps: EntregaSimulada = {
    reservar: async chave => { if (chaves.has(chave)) return false; chaves.add(chave); return true; },
    enviar: async texto => { enviados.push(texto); return { ok: true }; },
    registrar: async evento => { logs.push(evento); },
  };
  return { deps, enviados, logs };
}

test('segunda 08h21 Recife preparada e desligada', () => {
  expect(FU_TREINOS_VENCER_ATIVO).toBe(false);
  expect(AGENDAMENTO_TREINOS.cronUTC).toBe('21 11 * * 1');
  expect(horarioTreinos(agora)).toEqual({ inicio: '2026-11-23', fim: '2026-11-29', previsto: true, ativo: false });
  expect(horarioTreinos(new Date('2026-11-24T11:21:00Z')).previsto).toBe(false);
  expect(horarioTreinos(new Date('2026-11-23T11:20:00Z')).previsto).toBe(false);
});
test('inclui segunda e domingo, exclui vencidos e próxima segunda', async () => {
  const itens = [aluno('1', '2026-11-22'), aluno('2', '2026-11-23'), aluno('3', '2026-11-29'), aluno('4', '2026-11-30')];
  expect((await coletarTreinosSimulados(ctx, async () => pagina(itens))).map(i => i.data)).toEqual(['2026-11-23', '2026-11-29']);
});
test('não inclui alunos sem validade e ordena pelo vencimento mais próximo', async () => {
  expect((await coletarTreinosSimulados(ctx, async () => pagina([aluno('3', null), aluno('2', '2026-11-28'), aluno()]))).map(i => i.data)).toEqual(['2026-11-23', '2026-11-28']);
});
test('consulta A vencer de 7 dias e lê todas as páginas', async () => {
  const pedidos: unknown[] = [];
  const r = await coletarTreinosSimulados(ctx, async p => { pedidos.push(p); return p.cursor ? pagina([aluno('b')], 2) : pagina([aluno()], 2, '100'); });
  expect(r).toHaveLength(2);
  expect(pedidos).toEqual([{ aba: 'treinos', dias: 7, unidade_id: unidadeId, cursor: null, limite: 100 }, { aba: 'treinos', dias: 7, unidade_id: unidadeId, cursor: '100', limite: 100 }]);
});
test('bloqueia lista parcial', async () => {
  await expect(coletarTreinosSimulados(ctx, async () => ({ ...pagina(), parcial: true }))).rejects.toThrow('cobertura_incompleta');
});
test('bloqueia fonte indisponível', async () => {
  const p = pagina(); p.a_vencer.status = 'indisponivel';
  await expect(coletarTreinosSimulados(ctx, async () => p)).rejects.toThrow('cobertura_incompleta');
});
test('bloqueia paginação truncada', async () => {
  await expect(coletarTreinosSimulados(ctx, async () => pagina([aluno()], 2))).rejects.toThrow('paginacao_incompleta');
});
test('bloqueia cursor repetido', async () => {
  await expect(coletarTreinosSimulados(ctx, async p => pagina([aluno(p.cursor ?? 'a')], 3, '100'))).rejects.toThrow('cursor_invalido');
});
test('bloqueia duplicidade entre páginas', async () => {
  await expect(coletarTreinosSimulados(ctx, async p => pagina([aluno()], 2, p.cursor ? null : '100'))).rejects.toThrow('identidade_invalida');
});
test('bloqueia referência antiga e período diferente de segunda a domingo', async () => {
  await expect(coletarTreinosSimulados(ctx, async () => ({ ...pagina(), referencia: '2026-11-22' }))).rejects.toThrow('cobertura_incompleta');
  await expect(coletarTreinosSimulados({ ...ctx, fim: '2026-11-30' }, async () => pagina())).rejects.toThrow('periodo_invalido');
});
test('bloqueia unidade divergente', async () => {
  await expect(coletarTreinosSimulados(ctx, async () => ({ ...pagina(), unidadeId: 'outra' }))).rejects.toThrow('escopo_invalido');
});
test('exige um único grupo de coordenadores', async () => {
  for (const gruposCoordenadoresValidos of [0, 2]) await expect(coletarTreinosSimulados({ ...ctx, gruposCoordenadoresValidos }, async () => pagina())).rejects.toThrow('destinatario_invalido');
});
test('entrega consolidada semanal uma única vez com registro de resultado', async () => {
  const e = entrega();
  expect(await simularExecucaoTreinos(agora, ctx, true, async () => pagina(), e.deps)).toBe('entregue');
  expect(await simularExecucaoTreinos(agora, ctx, true, async () => pagina(), e.deps)).toBe('duplicado');
  expect(e.enviados).toHaveLength(1);
  expect(e.logs[0]).toEqual({ chave: JSON.stringify(['fu_treinos_vencer', unidadeId, '2026-11-23']), em: '2026-11-23T11:21:00.000Z', destinatario: `${unidadeId}:coordenadores`, parte: 1, resultado: 'entregue' });
});
test('falha de leitura é registrada sem mensagem fictícia', async () => {
  const e = entrega();
  expect(await simularExecucaoTreinos(agora, ctx, true, async () => { throw new Error('fixture'); }, e.deps)).toBe('falha_consulta');
  expect(e.enviados).toHaveLength(0); expect(e.logs[0]?.resultado).toBe('falha_consulta');
});
test('entrega incerta não é reenviada e interrompe partes seguintes', async () => {
  const e = entrega(); e.deps.enviar = async texto => { e.enviados.push(texto); throw new Error('fixture_timeout'); };
  const itens = Array.from({ length: 50 }, (_, n) => aluno(String(n)));
  expect(await simularExecucaoTreinos(agora, ctx, true, async () => pagina(itens), e.deps)).toBe('incerto');
  expect(await simularExecucaoTreinos(agora, ctx, true, async () => pagina(itens), e.deps)).toBe('duplicado');
  expect(e.enviados).toHaveLength(1); expect(e.logs[0]?.resultado).toBe('incerto');
});
test('feriado ou fora do horário não consome reserva', async () => {
  const e = entrega(); let chamadas = 0;
  const ler = async () => { chamadas++; return pagina(); };
  expect(await simularExecucaoTreinos(agora, ctx, false, ler, e.deps)).toBe('fora_janela');
  expect(await simularExecucaoTreinos(new Date('2026-11-23T11:22:00Z'), ctx, true, ler, e.deps)).toBe('fora_janela');
  expect(chamadas).toBe(0); expect(e.logs).toHaveLength(0);
});
test('lista vazia registra sem elegíveis sem notificação', async () => {
  const e = entrega();
  expect(await simularExecucaoTreinos(agora, ctx, true, async () => pagina([]), e.deps)).toBe('sem_elegiveis');
  expect(e.enviados).toHaveLength(0); expect(e.logs[0]?.resultado).toBe('sem_elegiveis');
});
test('lista extensa entrega todas as partes dentro do limite Telegram', async () => {
  const e = entrega(); const itens = Array.from({ length: 80 }, (_, n) => aluno(String(n)));
  const partes = mensagensTreinos(ctx, itens);
  expect(partes.length).toBeGreaterThan(1);
  expect(await simularExecucaoTreinos(agora, ctx, true, async () => pagina(itens), e.deps)).toBe('entregue');
  expect(e.enviados).toHaveLength(partes.length);
  expect(e.enviados.every(p => p.length <= 4096)).toBe(true);
  expect(e.logs.map(l => l.parte)).toEqual(partes.map((_, n) => n + 1));
});