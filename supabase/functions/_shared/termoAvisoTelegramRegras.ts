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
