import type { PaginaVisual } from './acompanhamentoAlunosLeitura';

export type PeriodoHorario = 'quatro_semanas' | 'ultima_semana' | 'mes_anterior';
export const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;
/** The CRM reader accepts at most 30 calendar days (inclusive) for "operacao". */
export const MAX_DIAS_CONSULTA = 30;

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function intervaloPeriodo(periodo: PeriodoHorario, hoje = new Date()) {
  const base = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  if (periodo === 'mes_anterior') {
    const inicio = new Date(base.getFullYear(), base.getMonth() - 1, 1);
    const ultimo = new Date(base.getFullYear(), base.getMonth(), 0);
    const diasMes = ultimo.getDate();
    const fim = diasMes > MAX_DIAS_CONSULTA ? new Date(inicio.getFullYear(), inicio.getMonth(), MAX_DIAS_CONSULTA) : ultimo;
    return { inicio: iso(inicio), fim: iso(fim), diasForaDoLimite: Math.max(0, diasMes - MAX_DIAS_CONSULTA) };
  }
  const dias = periodo === 'ultima_semana' ? 7 : 28;
  return { inicio: iso(new Date(base.getFullYear(), base.getMonth(), base.getDate() - (dias - 1))), fim: iso(base), diasForaDoLimite: 0 };
}

type Horario = NonNullable<PaginaVisual['horario']>;
/** Only published values: derived numbers need every input, otherwise they stay null. */
export function indicadoresHorario(h: Horario) {
  const medias = h.itens.filter(i => i.media !== null);
  const maior = medias.reduce<Horario['itens'][number] | null>((m, i) => !m || (i.media as number) > (m.media as number) ? i : m, null);
  return {
    entradas: h.totalEntradas,
    mediaDia: h.totalEntradas !== null && h.diasCobertos ? h.totalEntradas / h.diasCobertos : null,
    cobertura: h.diasCobertos !== null && h.diasEsperados ? h.diasCobertos / h.diasEsperados : null,
    maior,
  };
}

export function mapaHorario(h: Horario, destaques = 3) {
  const horas = [...new Set(h.itens.map(i => i.hora))].sort((a, b) => a - b);
  const celulas = new Map(h.itens.map(i => [`${i.dia}:${i.hora}`, i]));
  const max = Math.max(0, ...h.itens.map(i => i.media ?? 0));
  const topo = new Set(h.itens.filter(i => i.media !== null && i.media > 0).sort((a, b) => (b.media as number) - (a.media as number)).slice(0, destaques).map(i => `${i.dia}:${i.hora}`));
  return { horas, max, celula: (dia: number, hora: number) => celulas.get(`${dia}:${hora}`) ?? null, destaque: (dia: number, hora: number) => topo.has(`${dia}:${hora}`), intensidade: (media: number | null) => media === null || max === 0 ? 0 : media / max };
}
