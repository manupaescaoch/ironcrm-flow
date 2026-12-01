/** Pure NPS invite rules: turn, daily quota, priority and Telegram card. No I/O. */
export const NPS_GRUPO = 'comercial' as const;
export const NPS_HORARIOS = ['10:00', '15:00'] as const;
export type AlunoConviteNps = { alunoId: string; unidadeId: string };

/** Preserve the day's prioritized roster. Odd totals give the extra student to 10h. */
export function dividirConvitesNps<T extends AlunoConviteNps>(unidadeId: string, alunos: readonly T[]) {
  if (!unidadeId) throw new Error('Unidade obrigatória');
  const ids = new Set<string>();
  for (const aluno of alunos) {
    if (aluno.unidadeId !== unidadeId) throw new Error('Aluno de outra unidade');
    if (!aluno.alunoId || ids.has(aluno.alunoId)) throw new Error('Aluno sem identidade ou duplicado');
    ids.add(aluno.alunoId);
  }
  const corte = Math.ceil(alunos.length / 2);
  return [
    { unidadeId, grupo: NPS_GRUPO, horario: NPS_HORARIOS[0], alunos: alunos.slice(0, corte) },
    { unidadeId, grupo: NPS_GRUPO, horario: NPS_HORARIOS[1], alunos: alunos.slice(corte) },
  ] as const;
}

/** Dates are the approved calendar, not inferred holidays or a retroactive catch-up. */
export function turnoNpsPrevisto(
  now: Date,
  datasPrevistas: readonly string[],
  ativadoEm: Date | null,
  unidadePausada: boolean,
): typeof NPS_HORARIOS[number] | null {
  if (unidadePausada || !ativadoEm || !Number.isFinite(ativadoEm.getTime()) || !Number.isFinite(now.getTime())) return null;
  const partes = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(now).map(p => [p.type, p.value]));
  const dia = `${partes.year}-${partes.month}-${partes.day}`;
  // Scheduler latency tolerance: only minutes :00–:04 of 10h/15h count as the turn.
  const turno = partes.hour === '10' ? '10:00' : partes.hour === '15' ? '15:00' : null;
  if (!datasPrevistas.includes(dia) || !turno || Number(partes.minute) > 4) return null;
  const hora = turno;
  // Activation after the scheduled instant cannot recover the missed turn.
  const instantePrevisto = new Date(`${dia}T${hora}:00-03:00`);
  if (ativadoEm > instantePrevisto) return null;
  return hora;
}
/** Day quota spread over the remaining approved dates; each turn gets its half, never the missed one. */
export function cotaTurnoNps(pendentes: number, convidadosHoje: number, datasRestantes: number, turno: typeof NPS_HORARIOS[number]): number {
  if (datasRestantes < 1 || pendentes < 1) return 0;
  const cotaDia = Math.ceil((pendentes + convidadosHoje) / datasRestantes);
  const manha = Math.ceil(cotaDia / 2);
  return Math.min(pendentes, turno === '10:00' ? manha : cotaDia - manha);
}

export const PRIORIDADES_NPS = ['🔴 Experiência inicial', '🟡 Adaptação', '🔵 Consolidação', '🟣 Retenção', '⚪ Fidelização'] as const;
/** Enrollment-age priority (P2 "dias sem treinar" has no CRM source and is not inferred). */
export function prioridadeNps(diasMatricula: number): { ordem: number; rotulo: string } | null {
  if (!Number.isFinite(diasMatricula) || diasMatricula < 7) return null;
  const ordem = diasMatricula <= 15 ? 0 : diasMatricula <= 30 ? 1 : diasMatricula <= 60 ? 2 : diasMatricula <= 90 ? 3 : 4;
  return { ordem, rotulo: PRIORIDADES_NPS[ordem] };
}

const html = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const proper = (s: string) => s.toLocaleLowerCase('pt-BR').replace(/(^|\s)\p{L}/gu, c => c.toLocaleUpperCase('pt-BR'));
export const NPS_LINK = 'https://crm.app-evoclub.fit/nps';
export function mensagemNps(nome: string) {
  const primeiro = proper(nome.trim().split(/\s+/)[0] ?? '');
  return `Olá, ${primeiro}! Tudo bem? 💙\n\nNa EVO Club, buscamos evoluir todos os dias, e sua opinião é fundamental nesse processo.\n\nQueremos saber como está sendo sua experiência conosco, o que estamos fazendo bem e onde podemos melhorar.\n\nPreparamos uma pesquisa rápida para você responder.\n\n🔗 ${NPS_LINK}\n\nContamos com sua sinceridade!\n\nSua evolução é o que nos move.\n\nEquipe EVO Club`;
}
export function cardNps(unidade: string, nome: string, numero: string, diasMatricula: number, prioridade: string) {
  const mensagem = mensagemNps(nome);
  return { link: `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`,
    text: `<b>FU | NPS</b>\n\n📍 <b>Unidade:</b> ${html(unidade)}\n👤 <b>Aluno:</b> ${html(nome)}\n📞 <b>Contato:</b> ${numero}\n📅 <b>Tempo de matrícula:</b> ${diasMatricula} dias\n🎯 <b>Prioridade:</b> ${prioridade}\n\n<b>Mensagem proposta:</b>\n\n${html(mensagem)}` };
}
export const tecladoNps = (id: string, link: string) => ({ inline_keyboard: [[{ text: '💬 Abrir', url: link }, { text: '✅ Enviado', callback_data: `npc:${id}` }]] });
export function textoConfirmadoNps(unidade: string, aluno: string, quando: string, responsavel: string) {
  return `<b>✅ Envio confirmado | NPS</b>\n\n📍 <b>Unidade:</b> ${html(unidade)}\n👤 <b>Aluno:</b> ${html(aluno)}\n🕒 <b>Confirmado:</b> ${html(new Date(quando).toLocaleString('pt-BR', { timeZone: 'America/Recife' }))}\n👤 <b>Responsável:</b> ${html(responsavel)}\n\nConfirmação manual de envio; resposta acompanhada no CRM.`;
}
