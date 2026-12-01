/** NPS = % promotores (9–10) − % detratores (0–6), rounded; null when there are no valid answers. */
export function calcularNps(notas: number[]) {
  const validas = notas.filter(n => Number.isInteger(n) && n >= 0 && n <= 10);
  if (!validas.length) return null;
  const promotores = validas.filter(n => n >= 9).length;
  const detratores = validas.filter(n => n <= 6).length;
  return { score: Math.round(((promotores - detratores) / validas.length) * 100), total: validas.length, promotores, detratores };
}
