export const RESPOSTAS_POR_PAGINA = 50;

export function escopoRespostasValido(escopo: { userId: string | null; unidadeId: string | null; formularioId: string | null; unidadesPermitidas: string[]; permitido: boolean }) {
  return !!escopo.userId && !!escopo.formularioId && !!escopo.unidadeId && escopo.permitido && escopo.unidadesPermitidas.includes(escopo.unidadeId);
}

export function intervaloRespostas(pagina: number) {
  const segura = Number.isSafeInteger(pagina) && pagina >= 0 ? pagina : 0;
  return { inicio: segura * RESPOSTAS_POR_PAGINA, fim: (segura + 1) * RESPOSTAS_POR_PAGINA - 1 };
}