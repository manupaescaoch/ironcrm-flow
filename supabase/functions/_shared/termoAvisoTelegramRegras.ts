// Regras puras dos avisos do termo no Telegram (texto, chaves, espera entre tentativas, classificação).

export const MAX_TENTATIVAS = 6;
/** Espera (minutos) antes de cada nova tentativa automática, pela quantidade de tentativas já feitas. */
const ESPERAS_MIN = [1, 5, 15, 60, 180, 360];

export function esperaMinutos(tentativasFeitas: number): number {
  return ESPERAS_MIN[Math.min(Math.max(tentativasFeitas, 1), ESPERAS_MIN.length) - 1];
}

export function proximaTentativa(tentativasFeitas: number, agora: Date = new Date()): Date | null {
  if (tentativasFeitas >= MAX_TENTATIVAS) return null;
  return new Date(agora.getTime() + esperaMinutos(tentativasFeitas) * 60_000);
}

export const chaveAceite = (aceiteId: string, destinatario: string) => `aceite:${aceiteId}:${destinatario}`;
export const chaveUnidadeCompleta = (termoVersaoId: string, unidadeId: string, destinatario: string) =>
  `unidade_completa:${termoVersaoId}:${unidadeId}:${destinatario}`;

export const CARGOS: Record<string, string> = {
  admin: 'Administrador', gerente: 'Gerente', coordenador: 'Coordenador', moderator: 'Recepção', user: 'Comercial',
};

export function escaparHtml(t: string): string {
  return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const fmtRecife = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Recife', day: '2-digit', month: '2-digit', year: 'numeric',
  hour: '2-digit', minute: '2-digit', second: '2-digit',
});
export function dataHoraRecife(iso: string): string {
  return fmtRecife.format(new Date(iso)).replace(',', ' às');
}

export interface ResumoUnidade { id: string; nome: string; ativos: number; aceitos: number; pendentes: number }

/** Unidades em que todos os usuários ativos aceitaram (unidade sem ativos não conta). */
export function unidadesCompletas(resumo: ResumoUnidade[]): ResumoUnidade[] {
  return resumo.filter((u) => u.ativos > 0 && u.pendentes <= 0);
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export interface DadosAceite {
  nome: string | null; email: string | null; cargo: string | null; aceitoEm: string; versao: number;
  aceiteId: string; unidades: ResumoUnidade[]; teste: boolean;
}

export function textoAceite(d: DadosAceite): string {
  const e = escaparHtml;
  const linhas = [
    `${d.teste ? '🧪 <b>TESTE</b> · ' : ''}✅ <b>Novo aceite do termo de propriedade intelectual</b>`,
    '',
    `👤 <b>Nome:</b> ${e(d.nome || 'Não informado')}`,
    `📧 <b>E-mail:</b> ${e(d.email || 'Não informado')}`,
    `🏢 <b>Unidade:</b> ${e(d.unidades.map((u) => u.nome).join(', ') || 'Não informada')}`,
    `💼 <b>Cargo:</b> ${e(d.cargo ? CARGOS[d.cargo] || d.cargo : 'Não informado')}`,
    `🕒 <b>Data e horário:</b> ${dataHoraRecife(d.aceitoEm)} (Recife)`,
    `📄 <b>Versão do termo:</b> ${d.versao}`,
    `🔑 <b>Registro:</b> <code>${e(d.aceiteId)}</code>`,
  ];
  if (d.unidades.length) {
    linhas.push('', '📊 <b>Situação na unidade:</b>');
    for (const u of d.unidades) {
      linhas.push(`• ${e(u.nome)}: ${plural(u.aceitos, 'aceitou', 'aceitaram')} · ${plural(u.pendentes, 'pendente', 'pendentes')}`);
    }
  }
  return linhas.join('\n');
}

export function textoUnidadeCompleta(u: ResumoUnidade, versao: number, concluidoEm: string, teste: boolean): string {
  return [
    `${teste ? '🧪 <b>TESTE</b> · ' : ''}🎉 <b>Unidade com todos os aceites</b>`,
    '',
    `🏢 <b>Unidade:</b> ${escaparHtml(u.nome)}`,
    `👥 <b>Usuários ativos:</b> ${u.ativos} de ${u.ativos} aceitaram`,
    `📄 <b>Versão do termo:</b> ${versao}`,
    `🕒 <b>Concluído em:</b> ${dataHoraRecife(concluidoEm)} (Recife)`,
  ].join('\n');
}

/** Resultado de um envio: só repete o que com certeza não chegou ao Telegram. */
export type ResultadoEnvio =
  | { tipo: 'enviado'; messageId: number | null }
  | { tipo: 'repetir'; erro: string }      // Telegram recusou temporariamente ou a conexão nem abriu
  | { tipo: 'definitivo'; erro: string }   // Telegram recusou de vez (ex.: conversa inexistente)
  | { tipo: 'incerto'; erro: string };     // pode ter chegado: não reenviar sozinho

export function classificarResposta(status: number, corpo: { ok?: boolean; result?: { message_id?: number } } | null): ResultadoEnvio {
  if (status >= 200 && status < 300 && corpo?.ok === true) return { tipo: 'enviado', messageId: corpo.result?.message_id ?? null };
  if (status === 429 || status >= 500) return { tipo: 'repetir', erro: `Telegram indisponível (${status})` };
  return { tipo: 'definitivo', erro: `Telegram recusou o envio (${status})` };
}

export function classificarFalhaRede(erro: unknown, expirou: boolean): ResultadoEnvio {
  if (expirou) return { tipo: 'incerto', erro: 'Sem resposta do Telegram a tempo' };
  const msg = erro instanceof Error ? erro.message.toLowerCase() : '';
  if (/trying to connect|dns|lookup|refused|unreachable/.test(msg)) return { tipo: 'repetir', erro: 'Sem conexão com o Telegram' };
  return { tipo: 'incerto', erro: 'Conexão com o Telegram interrompida' };
}

// ---------- Recusa, ativação e alertas de segurança ----------

export const chaveRecusa = (eventoId: string, destinatario: string) => `recusa:${eventoId}:${destinatario}`;
export const chaveAtivacao = (eventoId: string, destinatario: string) => `ativacao:${eventoId}:${destinatario}`;
/** Alertas: no máximo um por pessoa, tipo e hora cheia (UTC), para não inundar o Telegram. */
export function chaveAlerta(tipo: string, userId: string, quando: Date, destinatario: string): string {
  return `alerta:${tipo}:${userId}:${quando.toISOString().slice(0, 13)}:${destinatario}`;
}

/** Alertas que vão ao Telegram, com título legível. Exportações comuns e aceites não entram aqui. */
export const TITULOS_ALERTA: Record<string, string> = {
  violacao_permissao: 'Tentativa de abrir a central de segurança',
  rota_nao_autorizada: 'Tentativa de abrir página sem permissão',
  acesso_suspenso: 'Conta suspensa tentou acessar',
  tentativa_contornar_aviso: 'Tentativa de contornar o aviso',
  padrao_extracao_anormal: 'Possível extração de dados (exportações acima do normal)',
};
export const alertaVaiAoTelegram = (tipo: string) => Object.prototype.hasOwnProperty.call(TITULOS_ALERTA, tipo);

export interface Pessoa { nome: string | null; email: string | null; cargo: string | null; unidades: string[] }

function linhasPessoa(p: Pessoa): string[] {
  const e = escaparHtml;
  return [
    `👤 <b>Nome:</b> ${e(p.nome || 'Não informado')}`,
    `📧 <b>E-mail:</b> ${e(p.email || 'Não informado')}`,
    `💼 <b>Cargo:</b> ${e(p.cargo ? CARGOS[p.cargo] || p.cargo : 'Não informado')}`,
    `🏢 <b>Unidade:</b> ${e(p.unidades.join(', ') || 'Não informada')}`,
  ];
}

function linhasSituacao(unidades: ResumoUnidade[]): string[] {
  if (!unidades.length) return [];
  const out = ['', '📊 <b>Aceites pendentes:</b>'];
  for (const u of unidades) out.push(`• ${escaparHtml(u.nome)}: ${plural(u.aceitos, 'aceitou', 'aceitaram')} · ${plural(u.pendentes, 'pendente', 'pendentes')}`);
  return out;
}

export function textoRecusa(p: Pessoa, quando: string, versao: number | null, unidades: ResumoUnidade[], teste: boolean): string {
  return [
    `${teste ? '🧪 <b>TESTE</b> · ' : ''}⛔ <b>Termo recusado</b>`,
    'A pessoa escolheu "Não concordo" e saiu da plataforma.',
    '',
    ...linhasPessoa(p),
    `🕒 <b>Data e horário:</b> ${dataHoraRecife(quando)} (Recife)`,
    ...(versao ? [`📄 <b>Versão do termo:</b> ${versao}`] : []),
    ...linhasSituacao(unidades),
  ].join('\n');
}

export interface UnidadeEncerrada { nome: string; usuarios: number }

export function textoAtivacao(d: {
  quando: string; versao: number; unidades: UnidadeEncerrada[]; totalUsuarios: number; sessoes: number;
  pendentes: ResumoUnidade[]; teste: boolean; reativado: boolean;
}): string {
  const e = escaparHtml;
  const linhas = [
    d.teste ? '🧪 <b>TESTE</b> · 🔒 <b>Encerramento de sessões (teste)</b>' : '🔒 <b>Aviso de propriedade intelectual ativado</b>',
    '',
    `🕒 <b>Data e horário:</b> ${dataHoraRecife(d.quando)} (Recife)`,
    `📄 <b>Versão do termo:</b> ${d.versao}`,
  ];
  if (d.reativado) {
    linhas.push('', 'O aviso foi ligado de novo. As sessões não foram encerradas outra vez (isso só acontece uma vez).');
  } else {
    linhas.push('', '🚪 <b>Desconectados por unidade:</b>');
    for (const u of d.unidades) linhas.push(`• ${e(u.nome)}: ${plural(u.usuarios, 'pessoa', 'pessoas')}`);
    linhas.push(`Total: ${plural(d.totalUsuarios, 'pessoa', 'pessoas')} · ${plural(d.sessoes, 'sessão encerrada', 'sessões encerradas')}`);
  }
  linhas.push(...linhasSituacao(d.pendentes));
  return linhas.join('\n');
}

export function textoAlerta(tipo: string, p: Pessoa, quando: string, detalhe: string | null, teste: boolean): string {
  return [
    `${teste ? '🧪 <b>TESTE</b> · ' : ''}⚠️ <b>${escaparHtml(TITULOS_ALERTA[tipo] || 'Alerta de segurança')}</b>`,
    '',
    ...linhasPessoa(p),
    `🕒 <b>Data e horário:</b> ${dataHoraRecife(quando)} (Recife)`,
    ...(detalhe ? [`🔎 <b>Detalhe:</b> ${escaparHtml(detalhe)}`] : []),
    '',
    'Ninguém foi suspenso automaticamente. Repetições na mesma hora não geram novo aviso.',
  ].join('\n');
}

/** Texto curto do detalhe de um alerta, só com campos conhecidos (nunca dados de alunos). */
export function detalheAlerta(tipo: string, d: Record<string, unknown>): string | null {
  if (typeof d.rota === 'string') return `Página ${d.rota}`;
  if (typeof d.acao === 'string') return `Ação ${d.acao}`;
  if (typeof d.exportacoes_ultima_hora === 'number') return `${d.exportacoes_ultima_hora} exportações na última hora`;
  if (typeof d.motivo === 'string') return d.motivo;
  return tipo === 'acesso_suspenso' && typeof d.etapa === 'string' ? `Etapa ${d.etapa}` : null;
}
