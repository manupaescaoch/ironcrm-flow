import { fuDate, fuDay, effectiveFuDay } from './fuBusinessDays.ts';
import { isDiaUtilFu, janelaEnvioFu } from './fuJanelaEnvio.ts';

/** Preparation only: no provider, database, scheduler or credentials are imported. */
export const RENOVACAO_DISPAROS_REAIS = false;
export const RENOVACAO_D1_REAL = false;
export const UNIDADES_RENOVACAO = [
  '00000000-0000-0000-0000-000000000000',
  'f3d048da-31d7-48df-b1f1-7e2a809c9a9a',
  'b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6',
] as const;
export const ETAPAS_RENOVACAO = [
  { id: 'D-30', dias: -30, responsavel: 'Coordenador técnico', grupo: 'coordenadores', mensagem: 'Oi, [Nome]! Tudo bem?\n\nQueria saber como estão sendo seus treinos aqui na EVO. Está conseguindo evoluir como gostaria?\n\nPra gente é muito importante acompanhar não só seus resultados, mas também como você está se sentindo com toda a experiência.\n\nTem algo que você acha que podemos melhorar?' },
  { id: 'D-15', dias: -15, responsavel: 'Recepção', grupo: 'comercial', mensagem: 'Oi, [Nome]! Tudo bem? 💙\n\nPassando para avisar que seu plano na EVO está chegando ao período de renovação.\n\nQueremos que você continue treinando com a gente, aproveitando toda a estrutura e o acompanhamento que já conhece.\n\nPosso te apresentar as condições para renovar?' },
  { id: 'D-7', dias: -7, responsavel: 'Recepção', grupo: 'comercial', mensagem: 'Oi, [Nome]! Tudo bem?\n\nVi aqui que seu plano na EVO vence no dia [Data].\n\nQueria deixar sua renovação organizada para que você continue treinando normalmente, sem nenhuma interrupção.\n\nPodemos resolver tudo por aqui mesmo. Quer que eu te envie as informações?' },
  { id: 'D-3', dias: -3, responsavel: 'Gerente', grupo: 'gerencia', mensagem: 'Oi, [Nome]! Tudo bem? Aqui é [Gerente], gerente da EVO [Unidade].\n\nVi que seu plano está próximo do vencimento e queria falar pessoalmente com você.\n\nAntes de qualquer coisa, gostaria de saber como tem sido sua experiência com a gente e se existe algo que possamos melhorar.\n\nQueremos muito continuar tendo você por aqui!' },
  { id: 'D-1', dias: -1, responsavel: 'Recepção', grupo: 'comercial', mensagem: 'Oi, [Nome]! Tudo bem?\n\nPassando para lembrar que seu plano na EVO vence amanhã.\n\nSua renovação ainda está pendente e queria saber se posso ajudar a deixar tudo organizado para você continuar treinando normalmente.\n\nPosso te ajudar por aqui?' },
  { id: 'D+1', dias: 1, responsavel: 'Gerente', grupo: 'gerencia', mensagem: 'Oi, [Nome]! Tudo bem? Aqui é [Gerente], da EVO [Unidade].\n\nPercebi que seu plano chegou ao fim e queria entender se aconteceu alguma coisa ou se podemos ajudar de alguma forma.\n\nSua presença é muito importante para a gente e seria ótimo continuar tendo você treinando conosco.\n\nPodemos conversar?' },
] as const;
export type EtapaRenovacao = typeof ETAPAS_RENOVACAO[number]['id'];
export type GrupoRenovacao = typeof ETAPAS_RENOVACAO[number]['grupo'];

/** Only a future authenticated server adapter may attest this evidence. A list row is NOT evidence. */
export type ContratoRenovacao = {
  unidadeId: string; contratoId: string | null; alunoId: string | null;
  identidadeComprovada: boolean; vencimento: string | null; vencimentoComprovado: boolean;
  cobertura: 'completa' | 'parcial' | 'indisponivel'; referencia: string | null;
  renovado: boolean | null; situacao: 'vigente' | 'vencido' | 'cancelado' | 'indisponivel';
  vencidoSemRenovacaoComprovadoEm: string | null;
};
export type RegistroRenovacao = {
  chave: string; unidadeId: string; contratoId: string; etapa: EtapaRenovacao;
  data: string; vencimento: string; status: 'pendente' | 'contato_confirmado' | 'concluida' | 'suspensa';
  aviso: 'nao_enviado' | 'enviado' | 'incerto';
};
export type ContextoRenovacao = {
  unidadeId: string; agora: Date; ativadoEm: string | null;
  grupos: Partial<Record<GrupoRenovacao, number>>;
  /** Synthetic authorization evidence only; does not grant any application role. */
  autorizado: boolean; d1ComprovacaoDisponivel: boolean;
};
export type DecisaoRenovacao = {
  etapa: EtapaRenovacao; chave: string | null; dataOficial: string | null; data: string | null;
  status: 'programada' | 'elegivel_simulacao' | 'bloqueada' | 'sem_retroativo' | 'preservada' | 'suspensa';
  motivo: string; acao: 'nenhuma' | 'criar' | 'recalcular' | 'suspender';
};
const dataValida = (v: string | null): v is string => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v) && fuDay(fuDate(v)) === v;
export function deslocarDataRenovacao(data: string, dias: number): string {
  const d = fuDate(data); d.setDate(d.getDate() + dias); return fuDay(d);
}
export function dataAvisoRenovacao(vencimento: string, dias: number): string {
  let data = effectiveFuDay(deslocarDataRenovacao(vencimento, dias));
  while (!isDiaUtilFu(data)) data = effectiveFuDay(deslocarDataRenovacao(data, 1));
  return data;
}
export const chaveRenovacao = (unidade: string, contrato: string, etapa: EtapaRenovacao) => JSON.stringify(['renovacao', unidade, contrato, etapa]);

/** Pure lifecycle planner. Never creates tasks or sends a message. */
export function planejarRenovacao(c: ContratoRenovacao, ctx: ContextoRenovacao, existentes: readonly RegistroRenovacao[] = []): DecisaoRenovacao[] {
  const janela = janelaEnvioFu(ctx.agora), hoje = janela.dia;
  const escopo = ctx.autorizado && ctx.unidadeId === c.unidadeId && (UNIDADES_RENOVACAO as readonly string[]).includes(c.unidadeId);
  return ETAPAS_RENOVACAO.map(e => {
    const chave = c.contratoId ? chaveRenovacao(c.unidadeId, c.contratoId, e.id) : null;
    const encontrados = existentes.filter(r => r.unidadeId === c.unidadeId && r.contratoId === c.contratoId && r.etapa === e.id);
    const anterior = encontrados[0];
    const oficial = dataValida(c.vencimento) ? deslocarDataRenovacao(c.vencimento, e.dias) : null;
    const data = dataValida(c.vencimento) ? dataAvisoRenovacao(c.vencimento, e.dias) : null;
    const decidir = (status: DecisaoRenovacao['status'], motivo: string, acao: DecisaoRenovacao['acao'] = 'nenhuma'): DecisaoRenovacao => ({ etapa: e.id, chave, dataOficial: oficial, data, status, motivo, acao });
    if (!escopo) return decidir('bloqueada', 'unidade_ou_permissao');
    if (encontrados.length > 1 || (anterior && anterior.chave !== chave)) return decidir('bloqueada', 'identidade_duplicada');
    if (anterior && anterior.status !== 'pendente') return decidir('preservada', anterior.status);
    if (!c.contratoId?.trim() || !c.alunoId?.trim() || !c.identidadeComprovada) return decidir('bloqueada', 'sem_identidade_contrato');
    if (c.renovado === true || c.situacao === 'cancelado') return decidir('suspensa', c.renovado ? 'renovacao_confirmada' : 'contrato_cancelado', anterior ? 'suspender' : 'nenhuma');
    if (!data || !oficial || !c.vencimentoComprovado || c.cobertura !== 'completa' || c.referencia !== hoje) return decidir('bloqueada', 'sem_cobertura_atualizada');
    if (c.renovado !== false) return decidir('bloqueada', 'renovacao_nao_comprovada');
    if (e.id === 'D+1') {
      if (!ctx.d1ComprovacaoDisponivel || c.situacao !== 'vencido' || c.vencidoSemRenovacaoComprovadoEm !== hoje || (c.vencimento ?? hoje) >= hoje) return decidir('bloqueada', 'd1_sem_comprovacao_os');
    } else if (c.situacao !== 'vigente' || (c.vencimento ?? hoje) < hoje) return decidir('bloqueada', 'contrato_nao_vigente');
    if (!dataValida(ctx.ativadoEm)) return decidir('bloqueada', 'disparos_desligados');
    // Compare the official stage, not its shifted notification date: activation never catches old stages.
    if (oficial < ctx.ativadoEm || (!anterior && data < hoje)) return decidir('sem_retroativo', 'etapa_anterior_ativacao_ou_execucao');
    if (anterior?.aviso !== undefined && anterior.aviso !== 'nao_enviado') return decidir('preservada', anterior.aviso === 'incerto' ? 'entrega_incerta_sem_reenvio' : 'aviso_ja_enviado');
    if (anterior && anterior.data !== data && anterior.data > hoje && data > hoje) return decidir('programada', 'vencimento_alterado_comprovado', 'recalcular');
    if (anterior && anterior.data !== data) return decidir('bloqueada', 'alteracao_nao_futura');
    if (ctx.grupos[e.grupo] !== 1) return decidir('bloqueada', 'grupo_ausente_ou_ambiguo');
    if (data > hoje) return decidir('programada', 'aguardando_data');
    if (!janela.permitido) return decidir('programada', 'aguardando_janela_util');
    if (anterior) return decidir('preservada', 'tarefa_existente_sem_duplicar');
    return decidir('elegivel_simulacao', 'contato_manual', 'criar');
  });
}

export function mensagemRenovacao(etapa: EtapaRenovacao, dados: { nome: string; unidade: string; vencimento: string; telefone: string; gerente?: string }) {
  const e = ETAPAS_RENOVACAO.find(x => x.id === etapa);
  if (!e || !dataValida(dados.vencimento)) throw new Error('notificacao_invalida');
  const data = dados.vencimento.split('-').reverse().join('/');
  const escapar = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const nome = escapar(dados.nome), unidade = escapar(dados.unidade);
  const texto = e.mensagem.split('[Nome]').join(nome).split('[Data]').join(data).split('[Unidade]').join(unidade).split('[Gerente]').join(escapar(dados.gerente || '[Gerente]'));
  return `<b>FU | RENOVAÇÃO | ${e.id}</b>\n\n📍 <b>Unidade:</b> ${unidade}\n\n👤 <b>Aluno:</b> ${nome}\n\n👤 <b>Responsável:</b> ${e.responsavel}\n\n📞 <b>Contato:</b> ${escapar(dados.telefone)}\n\n📅 <b>Vencimento:</b> ${data}\n\n<b>Mensagem proposta:</b>\n\n${texto}`;
}