import { faixasExclusivas } from './acompanhamentoApresentacao';
import { z } from 'zod';
import type { PedidoLeitura, ResultadoLeitura, PaginaVisual } from './acompanhamentoAlunosLeitura';

export const seletoresDiretos = ['renovacoes', 'aniversariantes', 'frequencia', 'treinos', 'operacao'] as const;
export type FiltrosDiretos = { dias?: number; inicio?: string; fim?: string; grupo?: 'vencidos' | 'a_vencer' | 'sem_checkin' };
const valor = z.union([z.number().finite(), z.string().max(200)]).nullable();
const texto = z.string().max(200).nullable();
const data = z.string().max(100).nullable();
const aluno = z.object({ student_uid: z.string(), registro_uid: z.string(), nome: texto, data, dias: valor, status: texto, plano: texto, professor: texto });
const horario = z.object({ dia_semana: z.number().int().min(0).max(6), hora: z.number().int().min(0).max(23), entradas: valor, ocorrencias_cobertas: valor, media: valor });
const lista = z.object({ status: z.enum(['ok', 'parcial', 'indisponivel']), itens: z.array(aluno).max(200), total: valor, proximoCursor: z.string().regex(/^\d+$/).nullable() });
const resposta = z.object({ estado: z.literal('ok'), versao: z.literal('2.0'), aba: z.enum(seletoresDiretos), unidadeId: z.string(), unit_id: z.string().uuid(), respondidoEm: z.string().datetime({ offset: true }), atualizado_em: data, parcial: z.boolean() });
const celula = (v: unknown): string | null => typeof v === 'string' || typeof v === 'number' ? String(v) : null;
const numero = (v: unknown): number | null => { const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN; return Number.isFinite(n) ? n : null; };
const formatarData = (v: string | null) => v && /^\d{4}-\d{2}-\d{2}/.test(v) ? `${v.slice(8, 10)}/${v.slice(5, 7)}/${v.slice(0, 4)}` : null;
const regiao = z.object({ regiao: texto, ativos: valor, ausentes: valor });
const faixa = z.object({ faixa: texto, ativos: valor, ausentes: valor });

/** Presentation of the CRM's minimized v2 reply; no OS token, host or permission comes from the browser. */
export function apresentarDireto(raw: unknown, pedido: PedidoLeitura): ResultadoLeitura {
  const controle = z.object({ estado: z.string() }).safeParse(raw);
  if (!controle.success) return { estado: 'erro', motivo: 'resposta_invalida' };
  if (pedido.aba === 'operacao' && raw && typeof raw === 'object' && ['motivo', 'reason_code', 'error'].some(k => (raw as Record<string, unknown>)[k] === 'dias_ainda_nao_fechados')) return { estado: 'erro', motivo: 'periodo_nao_fechado' };
  if (controle.data.estado === 'sem_acesso') return { estado: 'sem_acesso', motivo: 'autorizacao' };
  if (controle.data.estado === 'indisponivel') return { estado: 'indisponivel', motivo: 'sem_cobertura' };
  try {
    const b = resposta.parse(raw);
    if (b.aba !== pedido.aba || b.unidadeId !== pedido.unidadeId) throw new Error('escopo');
    const pagina: PaginaVisual = { atualizadoEm: b.atualizado_em, parcial: b.parcial, indicadores: {}, registros: [], proximoCursor: null, detalhes: [] };
    const adicionarLista = (l: z.infer<typeof lista>) => {
      if (l.status === 'indisponivel') return false;
      if (l.proximoCursor && Number(l.proximoCursor) <= Number(pedido.cursor ?? 0)) throw new Error('cursor');
      if (l.itens.some(i => !i.student_uid.startsWith(`${b.unit_id}:`) || !i.registro_uid.startsWith(`${b.unit_id}:`)) || new Set(l.itens.map(i => i.registro_uid)).size !== l.itens.length) throw new Error('identidade');
      pagina.proximoCursor = l.proximoCursor;
      pagina.parcial ||= l.status === 'parcial';
      pagina.registros = l.itens.map(i => ({ id: i.registro_uid, celulas: pedido.aba === 'renovacoes' ? [i.nome, i.plano, formatarData(i.data), i.status] : pedido.aba === 'treinos' ? [i.nome, i.professor, formatarData(i.data), null, i.status] : [i.nome, formatarData(i.data), celula(i.dias), i.status] }));
      return true;
    };
    if (b.aba === 'aniversariantes') {
      const r = resposta.extend({ itens: z.array(z.object({ student_uid: z.string(), nome: texto, nascimento: data, telefone: texto, aniversario_em: data, idade: valor, contatos: z.array(z.object({ ano: z.number().int(), confirmado_em: z.string() })), atualizado_em: data })).max(200), total: valor, proximoCursor: z.string().regex(/^\d+$/).nullable() }).parse(raw);
      if (r.itens.some(i => !i.student_uid.startsWith(`${b.unit_id}:`)) || new Set(r.itens.map(i => i.student_uid)).size !== r.itens.length || (r.proximoCursor && Number(r.proximoCursor) <= Number(pedido.cursor ?? 0))) throw new Error('identidade');
      pagina.indicadores = { Aniversariantes: r.total };
      pagina.proximoCursor = r.proximoCursor;
      pagina.registros = r.itens.map(i => ({ id: i.student_uid, celulas: [i.nome, formatarData(i.aniversario_em ?? i.nascimento), i.telefone, null, i.aniversario_em ? i.contatos.some(c => c.ano === Number(i.aniversario_em?.slice(0, 4))) ? 'Parabenizado' : 'Pendente' : null] }));
    } else if (b.aba === 'renovacoes') {
      const r = resposta.merge(lista).extend({ faixas: z.array(z.object({ faixa: texto, desde: valor, ate: valor, total: valor })).nullable() }).parse(raw);
      if (!adicionarLista(r)) return { estado: 'indisponivel', motivo: 'sem_cobertura' };
      pagina.indicadores = { ...faixasExclusivas(r.faixas), 'Vencimentos próximos': r.total };
      pagina.detalhes?.push({ titulo: 'Faixas de vencimento', colunas: ['De (dias)', 'Até (dias)', 'Contratos'], registros: (r.faixas ?? []).map((f, n) => ({ id: String(n), celulas: [celula(f.desde), celula(f.ate), celula(f.total)] })) });
    } else if (b.aba === 'treinos') {
      const r = resposta.extend({ vencidos: lista, a_vencer: lista, validade_ausente: valor }).parse(raw);
      const l = pedido.grupo === 'a_vencer' ? r.a_vencer : r.vencidos;
      if (!adicionarLista(l)) return { estado: 'indisponivel', motivo: 'sem_cobertura' };
      pagina.indicadores = { 'Treinos vencidos': r.vencidos.total, 'Treinos a vencer': r.a_vencer.total, 'Avaliações pendentes': null, 'Sem validade informada': r.validade_ausente };
    } else if (b.aba === 'frequencia') {
      const r = resposta.extend({ agregados: z.object({ ativos: valor, ausentes: valor, regioes: z.array(regiao).nullable(), faixas: z.array(faixa).nullable() }).nullable(), acompanhamento: lista.extend({ atualizado_em: data, totais: z.record(valor), sem_checkin: lista.nullable(), indicadores: z.object({ ativos: valor, contrato_recente_sem_presenca: valor, ultima_presenca_desconhecida: valor }) }).nullable() }).parse(raw);
      const l = pedido.grupo === 'sem_checkin' ? r.acompanhamento?.sem_checkin : r.acompanhamento;
      if (l && adicionarLista(l)) pagina.atualizadoEm = r.acompanhamento?.atualizado_em ?? b.atualizado_em;
      pagina.indicadores = { Ausentes: r.acompanhamento?.status === 'ok' ? r.acompanhamento.total : r.agregados?.ausentes ?? null, 'Alunos ativos': r.acompanhamento?.indicadores.ativos ?? r.agregados?.ativos ?? null, 'Alertas de retenção': null, ...Object.fromEntries(['7', '14', '21', '30'].map(d => [`Ausentes há ${d} dias`, r.acompanhamento?.totais[d] ?? null])) };
      for (const [titulo, grupos, chave] of [['Regiões', r.agregados?.regioes, 'regiao'], ['Distâncias', r.agregados?.faixas, 'faixa']] as const) pagina.detalhes?.push({ titulo, colunas: [titulo, 'Ativos', 'Ausentes'], registros: (grupos ?? []).map((g, n) => ({ id: String(n), celulas: [celula(chave === 'regiao' && 'regiao' in g ? g.regiao : 'faixa' in g ? g.faixa : null), celula(g.ativos), celula(g.ausentes)] })) });
    } else {
      const r = resposta.extend({ presencas: z.object({ status: z.enum(['ok', 'parcial', 'indisponivel']), itens: z.array(horario).max(200), proximoCursor: z.string().regex(/^\d+$/).nullable(), total_entradas: valor, dias_esperados: valor, dias_cobertos: z.array(data).nullable() }) }).parse(raw);
      if (r.presencas.status === 'indisponivel') return { estado: 'indisponivel', motivo: 'sem_cobertura' };
      if (r.presencas.proximoCursor && Number(r.presencas.proximoCursor) <= Number(pedido.cursor ?? 0)) throw new Error('cursor');
      pagina.indicadores = { 'Entradas físicas': r.presencas.total_entradas, 'Dias cobertos': r.presencas.dias_cobertos?.length ?? null, Ocupação: null };
      pagina.proximoCursor = r.presencas.proximoCursor;
      const datasCobertas = r.presencas.dias_cobertos === null ? null : [...new Set(r.presencas.dias_cobertos.filter((d): d is string => d !== null).map(d => d.slice(0, 10)))].sort();
      if (datasCobertas?.some(d => (pedido.inicio && d < pedido.inicio) || (pedido.fim && d > pedido.fim))) throw new Error('cobertura_fora_periodo');
      const esperados = numero(r.presencas.dias_esperados);
      pagina.parcial ||= r.presencas.status === 'parcial' || (datasCobertas !== null && esperados !== null && datasCobertas.length < esperados);
      pagina.horario = { itens: r.presencas.itens.map(i => ({ dia: i.dia_semana, hora: i.hora, entradas: numero(i.entradas), media: numero(i.media), ocorrencias: numero(i.ocorrencias_cobertas) })), totalEntradas: numero(r.presencas.total_entradas), diasEsperados: esperados, diasCobertos: datasCobertas?.length ?? null, datasCobertas };
      pagina.registros = r.presencas.itens.map(i => ({ id: `${i.dia_semana}:${i.hora}`, celulas: [['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'][i.dia_semana], `${String(i.hora).padStart(2, '0')}:00`, celula(i.entradas), celula(i.media), celula(i.ocorrencias_cobertas)] }));
    }
    return { estado: 'ok', pagina };
  } catch { return { estado: 'erro', motivo: 'resposta_invalida' }; }
}

export type TransporteDireto = (corpo: Record<string, unknown>, signal: AbortSignal) => Promise<unknown>;
export function criarConsumidorDireto(transporte: TransporteDireto) {
  return async (pedido: PedidoLeitura, signal: AbortSignal): Promise<ResultadoLeitura> => {
    if (!pedido.usuarioId || !pedido.unidadeId) return { estado: 'sem_acesso', motivo: 'autorizacao' };
    if (!(seletoresDiretos as readonly string[]).includes(pedido.aba)) return { estado: 'indisponivel', motivo: 'sem_cobertura' };
    try {
      if (signal.aborted) throw new Error('cancelado');
      if (pedido.aba === 'operacao' && pedido.fim) {
        const hojeRecife = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
        if (pedido.fim >= hojeRecife) return { estado: 'erro', motivo: 'periodo_nao_fechado' };
      }
      const raw = await transporte({ acao: 'ler_direto', unidade_id: pedido.unidadeId, aba: pedido.aba, cursor: pedido.cursor, limite: 100, ...(pedido.dias !== undefined ? { dias: pedido.dias } : {}), ...(pedido.inicio && pedido.fim ? { inicio: pedido.inicio, fim: pedido.fim } : {}) }, signal);
      if (signal.aborted) throw new Error('cancelado');
      return apresentarDireto(raw, pedido);
    } catch { return { estado: 'erro', motivo: 'falha_leitura' }; }
  };
}