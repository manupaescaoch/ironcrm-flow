export type TipoPagamento = 'codigo_pix' | 'chave_pix' | 'linha_digitavel' | 'codigo_barras' | 'link_pagamento';

export interface DadoPagamento {
  tipo: TipoPagamento;
  label: string;
  valor: string;
}

const LABELS: Record<TipoPagamento, string> = {
  codigo_pix: 'Pix copia e cola',
  chave_pix: 'Chave Pix',
  linha_digitavel: 'Linha digitável',
  codigo_barras: 'Código de barras',
  link_pagamento: 'Link de pagamento',
};

const ORDEM: TipoPagamento[] = ['codigo_pix', 'linha_digitavel', 'codigo_barras', 'chave_pix', 'link_pagamento'];

/** Boletos são copiados só com números, que todo app de banco aceita; os demais vão como estão. */
export function textoParaCopiar(tipo: TipoPagamento, valor: string): string {
  const v = valor.trim();
  if (tipo === 'linha_digitavel' || tipo === 'codigo_barras') {
    const digitos = v.replace(/\D/g, '');
    return digitos || v;
  }
  return v;
}

/** Dados de pagamento da conta, na ordem de uso, sem repetir o mesmo número de boleto. */
export function dadosPagamento(conta: Partial<Record<TipoPagamento, string | null>>): DadoPagamento[] {
  const vistos = new Set<string>();
  const lista: DadoPagamento[] = [];
  for (const tipo of ORDEM) {
    const bruto = conta[tipo];
    if (!bruto || !bruto.trim()) continue;
    const chave = textoParaCopiar(tipo, bruto);
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    lista.push({ tipo, label: LABELS[tipo], valor: bruto.trim() });
  }
  return lista;
}
