/** Pure preparation only: no database writes, provider calls or activation. */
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
  const hora = `${partes.hour}:${partes.minute}`;
  if (!datasPrevistas.includes(dia) || (hora !== '10:00' && hora !== '15:00')) return null;
  // Activation after the scheduled instant cannot recover the missed turn.
  const instantePrevisto = new Date(`${dia}T${hora}:00-03:00`);
  if (ativadoEm > instantePrevisto) return null;
  return hora;
}