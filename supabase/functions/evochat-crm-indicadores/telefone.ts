// Porta fiel de public.canonical_phone (mesma regra da trava de duplicidade do banco).
export function canonicalPhone(phone: string | null | undefined): string | null {
  if (phone == null) return null;
  let d = String(phone).replace(/[^0-9]/g, '');
  if (d === '') return null;
  if ((d.length === 12 || d.length === 13) && d.startsWith('55')) d = d.slice(2);
  if (d.length === 10 && ['6', '7', '8', '9'].includes(d[2])) d = d.slice(0, 2) + '9' + d.slice(2);
  return d;
}
