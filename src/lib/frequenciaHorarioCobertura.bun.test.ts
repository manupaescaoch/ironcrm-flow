import { expect, test } from 'bun:test';
import { apresentarDireto, criarConsumidorDireto } from './acompanhamentoAlunosDireto';

const unit = 'fab23884-583b-483a-a40c-fa5161d6f710';
const pedido = { usuarioId: 'teste', unidadeId: 'unidade-teste', aba: 'operacao', cursor: null, inicio: '2026-10-01', fim: '2026-10-30' };
const resposta = { estado: 'ok', versao: '2.0', aba: 'operacao', unidadeId: pedido.unidadeId, unit_id: unit, respondidoEm: '2026-11-22T20:35:00Z', atualizado_em: null, parcial: false, presencas: { status: 'parcial', itens: [{ dia_semana: 1, hora: 8, entradas: 20, ocorrencias_cobertas: 2, media: 10 }], proximoCursor: null, total_entradas: 20, dias_esperados: 30, dias_cobertos: ['2026-10-25', '2026-10-26'] } };
test('outubro parcial preserva valores e informa dois dias cobertos, sem preencher histórico', () => {
  const r = apresentarDireto(resposta, pedido);
  if (r.estado !== 'ok') throw new Error('faltou pagina');
  expect(r.pagina.parcial).toBe(true); expect(r.pagina.horario?.totalEntradas).toBe(20);
  expect(r.pagina.horario?.datasCobertas).toEqual(['2026-10-25', '2026-10-26']); expect(r.pagina.horario?.diasCobertos).toBe(2);
});
test('cobertura incompleta também sinaliza parcial mesmo com status ok', () => {
  const r = apresentarDireto({ ...resposta, presencas: { ...resposta.presencas, status: 'ok' } }, pedido);
  if (r.estado !== 'ok') throw new Error('faltou pagina'); expect(r.pagina.parcial).toBe(true);
});
test('dias ainda não fechados é erro de período e não frequência indisponível', () => {
  expect(apresentarDireto({ estado: 'indisponivel', motivo: 'dias_ainda_nao_fechados' }, pedido)).toEqual({ estado: 'erro', motivo: 'periodo_nao_fechado' });
});
test('hoje ou futuro é recusado antes de enviar consulta', async () => {
  let chamadas = 0;
  const ler = criarConsumidorDireto(async () => { chamadas++; return resposta; });
  const r = await ler({ ...pedido, fim: '2099-01-01' }, new AbortController().signal);
  expect(r).toEqual({ estado: 'erro', motivo: 'periodo_nao_fechado' }); expect(chamadas).toBe(0);
});