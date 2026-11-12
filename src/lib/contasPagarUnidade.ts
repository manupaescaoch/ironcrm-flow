export interface UnidadeOpcao {
  id: string;
  nome: string;
}

/** Unidade que já vem marcada ao abrir "Nova Conta": a do topo, se a pessoa tiver acesso; senão a primeira permitida. */
export function unidadeInicialConta(atualId: string | null | undefined, permitidas: UnidadeOpcao[]): string | null {
  if (atualId && permitidas.some((u) => u.id === atualId)) return atualId;
  return permitidas[0]?.id ?? null;
}

/** Só aceita cadastrar em unidade que a pessoa pode acessar. */
export function unidadeContaPermitida(id: string | null | undefined, permitidas: UnidadeOpcao[]): boolean {
  return !!id && permitidas.some((u) => u.id === id);
}
