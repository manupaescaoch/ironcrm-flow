/** Presentation-only helpers for Acompanhamento de Alunos. Never invents values: missing data stays null. */
type N = number | string | null | undefined;
export type FaixaRenovacao = { desde?: N; ate?: N; total?: N };
const n = (v: N) => v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v);

/** Maps OS bands to exclusive 7/15/30 buckets; cumulative bands (e.g. 0–15) are not split and stay null. */
export function faixasExclusivas(faixas: FaixaRenovacao[] | null | undefined): Record<string, number | null> {
  const achar = (ate: number, desdeMin: number, desdeMax: number) => { const f = faixas?.find(f => n(f.ate) === ate && n(f.desde) !== null && n(f.desde)! >= desdeMin && n(f.desde)! <= desdeMax); return f ? n(f.total) : null; };
  return { 'Vencem em até 7 dias': achar(7, 0, 1), 'Vencem de 8 a 15 dias': achar(15, 8, 8), 'Vencem de 16 a 30 dias': achar(30, 16, 16) };
}

const dataBR = /^(\d{2})\/(\d{2})\/(\d{4})$/;
function chave(v: string | null): number | string | null {
  if (v == null || v === '') return null;
  const d = dataBR.exec(v); if (d) return Number(`${d[3]}${d[2]}${d[1]}`);
  const n = Number(v.replace(',', '.')); return Number.isFinite(n) && /^-?[\d.,]+$/.test(v) ? n : v.toLocaleUpperCase('pt-BR');
}

/** Sorts rows by a column (dates dd/mm/yyyy, numbers or text); empty values always go last. */
export function ordenarRegistros<T extends { celulas?: (string | null)[] }>(rows: T[], coluna: number | null, desc: boolean): T[] {
  if (coluna === null) return rows;
  return [...rows].sort((a, b) => {
    const x = chave(a.celulas?.[coluna] ?? null), y = chave(b.celulas?.[coluna] ?? null);
    if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
    const r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'pt-BR');
    return desc ? -r : r;
  });
}

export function filtrarPorAluno<T extends { celulas?: (string | null)[] }>(rows: T[], busca: string): T[] {
  const q = busca.trim().toLocaleUpperCase('pt-BR');
  return q ? rows.filter(r => (r.celulas?.[0] ?? '').toLocaleUpperCase('pt-BR').includes(q)) : rows;
}

export type JanelaAniversario = 'hoje' | 'sete_dias' | 'mes';
const dia = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function intervaloAniversario(j: JanelaAniversario, hoje = new Date()) {
  if (j === 'mes') return { inicio: dia(new Date(hoje.getFullYear(), hoje.getMonth(), 1)), fim: dia(new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0)) };
  return { inicio: dia(hoje), fim: dia(j === 'hoje' ? hoje : new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 6)) };
}
export const ROTULO_ANIVERSARIO: Record<JanelaAniversario, string> = { hoje: 'Aniversariantes de hoje', sete_dias: 'Próximos 7 dias', mes: 'Aniversariantes do mês' };
