import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { emitirToken, validarToken, dataPermitida, TOKEN_TTL_MS, RespostaSchema } from './core.ts';

const S = 'segredo-teste';

Deno.test('token válido é aceito', async () => {
  assertEquals(await validarToken(S, await emitirToken(S)), 'ok');
});
Deno.test('token expirado é recusado', async () => {
  const t = await emitirToken(S, Date.now() - TOKEN_TTL_MS - 1000);
  assertEquals(await validarToken(S, t), 'expirado');
});
Deno.test('token forjado ou de outro segredo é recusado', async () => {
  const t = await emitirToken('outro');
  assertEquals(await validarToken(S, t), 'invalido');
  assertEquals(await validarToken(S, 'encerramento_tecnico.9999999999999.x.abc'), 'invalido');
  assertEquals(await validarToken(S, undefined), 'invalido');
});
Deno.test('data: só hoje até 3 dias atrás', () => {
  const now = new Date('2026-11-10T15:00:00Z');
  assertEquals(dataPermitida('2026-11-10', now), true);
  assertEquals(dataPermitida('2026-11-07', now), true);
  assertEquals(dataPermitida('2026-11-06', now), false);
  assertEquals(dataPermitida('2026-11-11', now), false);
});
Deno.test('unidade fora da lista é recusada', () => {
  assertEquals(RespostaSchema.safeParse({ unidade: 'AFLITOS' }).success, false);
});

Deno.test('resposta completa do formulário é aceita e campos extras são descartados', () => {
  const r = RespostaSchema.safeParse({
    unidade: 'SETUBAL', coordenador_nome: 'FULANO', data: '2026-11-10',
    alinhamento_manha: true, alinhamento_manha_motivo: null, alinhamento_noite: false, alinhamento_noite_motivo: 'X',
    pontos_alinhados: ['A'], pontos_alinhados_detalhe: null, ronda_tecnica: 'SIM', ronda_motivo: null,
    teve_desvio: true, desvios: [{ profissional: 'A', desvio: 'B', correcao: 'C', situacao: 'PENDENTE', responsavel: 'D', prazo: '2026-11-11' }],
    teve_feedback: false, feedbacks: [], teve_destaque: false, destaques: [],
    escala_cumprida: false, escala_ocorrencias: [{ profissional: 'A', tipo: 'FALTA', cobertura: true, cobertura_responsavel: 'B' }],
    distribuicao_alunos: 'ADEQUADA', distribuicao_problema: null, distribuicao_ajuste: null,
    alunos_atendidos_tarde: 10, atendimentos_treinador: [{ treinador: 'A', quantidade: 3 }],
    experimentais_agendadas: 2, experimentais_realizadas: 1, experimentais_ausentes: 1,
    teve_ocorrencia_aluno: false, ocorrencias_aluno: [], sala_organizada: 'SIM', sala_problema: null, sala_providencia: null,
    teve_problema_estrutura: false, estrutura_problema: null, estrutura_impacto: null, estrutura_providencia: null,
    estrutura_gerente_comunicado: null, teve_pendencia: false, pendencias: [], prioridade_tecnica: 'NENHUMA', prioridade_detalhe: null,
    substitui_resposta_id: 'x', id: 'y', created_at: 'z',
  });
  assertEquals(r.success, true);
  if (r.success) assertEquals('substitui_resposta_id' in r.data || 'id' in r.data, false);
});
Deno.test('valores fora do limite são recusados', () => {
  assertEquals(RespostaSchema.safeParse({ unidade: 'SETUBAL', alunos_atendidos_tarde: -1 }).success, false);
});
