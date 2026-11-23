import { describe, expect, test } from 'bun:test';
import { apresentarDireto, criarConsumidorDireto } from './acompanhamentoAlunosDireto';
import { pedidoDireto, respostaDiretaV2, ABAS_DIRETAS, assinarDeclaracao } from '../../supabase/functions/_shared/acompanhamentoDireto';
import type { PedidoLeitura } from './acompanhamentoAlunosLeitura';

const unit = 'fab23884-583b-483a-a40c-fa5161d6f710', crm = '00000000-0000-0000-0000-000000000000';
const stamp = '2026-11-22T12:00:00Z';
const row = { student_uid: `${unit}:1`, registro_uid: `${unit}:99`, nome: 'ALUNO SINTÉTICO', data: '2026-11-25', dias: 3, status: 'A vencer', plano: 'ANUAL', professor: null };
const list = { status: 'ok', itens: [row], total: 101, proximo_cursor: '100' };
const unavailable = { status: 'indisponivel' };
function fixture(aba: typeof ABAS_DIRETAS[number]): Record<string, unknown> {
  const base = { versao: '2.0', aba, unit_id: unit, respondido_em: stamp, atualizado_em: null, status: 'ok', dias: 30 };
  if (aba === 'renovacoes') return { ...base, ...list, referencia: '2026-11-22', faixas: [{ faixa: 'renewal-7', desde: 0, ate: 7, total: null }] };
  if (aba === 'aniversariantes') return { ...base, itens: [{ student_uid: `${unit}:1`, nome: row.nome, nascimento: '2000-11-22', aniversario_em: '2026-11-22', telefone: '81999999999', contatos: [{ ano: 2026, confirmado_em: stamp }], atualizado_em: null }], total: 101, proximo_cursor: '100' };
  if (aba === 'treinos') return { ...base, status: 'parcial', referencia: '2026-11-22', vencidos: list, a_vencer: { ...list, total: 0, itens: [], proximo_cursor: null }, sem_treino: unavailable, validade_ausente: null };
  if (aba === 'operacao') return { ...base, status: 'parcial', periodo_inicio: '2026-11-01', periodo_fim: '2026-11-21', presencas: { ...list, itens: [{ dia_semana: 1, hora: 8, entradas: 50, ocorrencias_cobertas: 3, media: null }], dias_cobertos: ['2026-11-02'], dias_esperados: 21, total_entradas: 50 }, reservas: unavailable, ocupacao: unavailable };
  return { ...base, status: 'parcial', periodo_inicio: '2026-10-23', periodo_fim: '2026-11-21', cobertura_inicio: '2026-10-23', agregados: { ativos: 101, ausentes: null, sem_bairro: null, sem_cep: null, sem_distancia: null, unidade_localizada: null, regioes: [{ regiao: 'REGIÃO SINTÉTICA', ativos: 5, ausentes: null }], faixas: [] }, acompanhamento: { ...list, dias: 30, atualizado_em: stamp, totais: { '7': null, '14': 5, '21': 3, '30': 1 }, indicadores: { ativos: 101, contrato_recente_sem_presenca: null, ultima_presenca_desconhecida: null }, sem_checkin: { ...list, proximo_cursor: null }, retencao_historica: unavailable } };
}
const pedido = (aba: PedidoLeitura['aba'], cursor: string | null = null): PedidoLeitura => ({ usuarioId: 'usuario-sintetico', unidadeId: crm, aba, cursor });
const resposta = (aba: typeof ABAS_DIRETAS[number], raw = fixture(aba)) => ({ ...respostaDiretaV2(raw, aba, unit, null, ['renovacoes', 'treinos', 'frequencia'].includes(aba) ? 30 : undefined), unidadeId: crm });

describe('cinco abas diretas v2 — somente novas regras', () => {
  for (const aba of ABAS_DIRETAS) test(`${aba}: seletor, resposta e página preservam dados e paginação`, () => {
    const body = pedidoDireto(aba, unit, 'usuario_sintetico', null, 100);
    expect(body.aba).toBe(aba);
    const result = apresentarDireto(resposta(aba), pedido(aba));
    expect(result.estado).toBe('ok');
    if (result.estado !== 'ok') throw new Error('normalizacao');
    expect(result.pagina.registros.length).toBe(1);
    expect(result.pagina.proximoCursor).toBe('100');
    expect(result.pagina.atualizadoEm).toBe(aba === 'frequencia' ? stamp : null);
  });
  test('janelas oficiais das três abas e período de horário', () => {
    expect(pedidoDireto('renovacoes', unit, 'usuario_sintetico', null, 100, 15).dias).toBe(15);
    expect(() => pedidoDireto('renovacoes', unit, 'usuario_sintetico', null, 100, 14)).toThrow();
    expect(() => pedidoDireto('treinos', unit, 'usuario_sintetico', null, 100, 21)).toThrow();
    expect(pedidoDireto('operacao', unit, 'usuario_sintetico', null, 100, undefined, '2026-11-01', '2026-11-30').fim).toBe('2026-11-30');
    expect(() => pedidoDireto('operacao', unit, 'usuario_sintetico', null, 100, undefined, '2026-11-01', '2026-12-01')).toThrow();
  });
  test('parcial não elimina dados disponíveis nem transforma supressões em zero', () => {
    const r = apresentarDireto(resposta('frequencia'), pedido('frequencia'));
    if (r.estado !== 'ok') throw new Error('normalizacao');
    expect(r.pagina.parcial).toBe(true);
    expect(r.pagina.indicadores.Ausentes).toBe(101);
    expect(r.pagina.indicadores['Alertas de retenção']).toBeNull();
    expect(r.pagina.detalhes?.[0].registros[0].celulas[2]).toBeNull();
    const t = apresentarDireto(resposta('treinos'), { ...pedido('treinos'), grupo: 'a_vencer' });
    if (t.estado !== 'ok') throw new Error('normalizacao');
    expect(t.pagina.registros).toEqual([]);
    expect(t.pagina.indicadores['Treinos a vencer']).toBe(0);
    expect(t.pagina.indicadores['Avaliações pendentes']).toBeNull();
  });
  test('indisponibilidade e outra unidade nunca viram página com zeros', () => {
    for (const aba of ABAS_DIRETAS) expect(apresentarDireto({ estado: 'indisponivel', motivo: 'sem_cobertura' }, pedido(aba))).toEqual({ estado: 'indisponivel', motivo: 'sem_cobertura' });
    expect(apresentarDireto(resposta('renovacoes', { ...fixture('renovacoes'), status: 'indisponivel' }), pedido('renovacoes')).estado).toBe('indisponivel');
    expect(apresentarDireto({ ...resposta('renovacoes'), unidadeId: 'outra' }, pedido('renovacoes')).estado).toBe('erro');
    expect(() => respostaDiretaV2({ ...fixture('renovacoes'), itens: [{ ...row, student_uid: 'outra:1' }] }, 'renovacoes', unit, null, 30)).toThrow();
    expect(() => respostaDiretaV2({ ...fixture('renovacoes'), proximo_cursor: '100' }, 'renovacoes', unit, '100', 30)).toThrow();
  });
  test('transporte usa somente servidor CRM, filtros/cursor; quatro outras abas não consultam', async () => {
    const bodies: Record<string, unknown>[] = [];
    const ler = criarConsumidorDireto(async body => { bodies.push(body); return { estado: 'indisponivel' }; });
    await ler({ ...pedido('renovacoes', '100'), dias: 15 }, new AbortController().signal);
    expect(bodies[0]).toEqual({ acao: 'ler_direto', unidade_id: crm, aba: 'renovacoes', cursor: '100', limite: 100, dias: 15 });
    for (const aba of ['central', 'vencidos', 'experiencia', 'comercial'] as const) expect((await ler(pedido(aba), new AbortController().signal)).estado).toBe('indisponivel');
    expect(bodies).toHaveLength(1);
    expect(() => pedidoDireto('E0', unit, 'usuario_sintetico', null, 100)).toThrow();
  });
  test('ES256 aceita os três novos seletores com corpo e escopo vinculados, chave apenas sintética', async () => {
    const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']);
    for (const aba of ['renovacoes', 'treinos', 'operacao'] as const) {
      const corpo = JSON.stringify(pedidoDireto(aba, unit, 'usuario_sintetico', null, 100));
      const { token, claims } = await assinarDeclaracao(pair.privateKey, { kid: 'teste_123', emissor: 'urn:crm:sintetico', audiencia: 'urn:os:sintetico', crmUserRef: 'usuario_sintetico', sessao: 'sessao-sintetica', unidadeOS: unit, unidadesOS: [unit], aba, corpo });
      const [h, p, s] = token.split('.');
      const sig = Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pair.publicKey, sig, new TextEncoder().encode(`${h}.${p}`))).toBe(true);
      expect(claims.aba).toBe(aba);
      expect(claims.unit_ids).toEqual([unit]);
    }
  });
});