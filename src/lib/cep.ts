/** CEP brasileiro: opcional, 8 dígitos. Exibição 00000-000, gravação só dígitos. */
export const cepDigits = (v: string | null | undefined) => (v || '').replace(/\D/g, '').slice(0, 8);

export const formatCep = (v: string | null | undefined) => {
  const d = cepDigits(v);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
};

/** null = vazio (permitido); string = 8 dígitos; false = inválido. */
export const parseCep = (v: string | null | undefined): string | null | false => {
  const d = (v || '').replace(/\D/g, '');
  if (!d) return null;
  return /^\d{8}$/.test(d) ? d : false;
};
