// IDs oficiais (tabela unidades). O ID zerado de Setúbal é o ID real em uso e é mantido.
export const UNIDADES = {
  madalena: 'b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6',
  boa_viagem: 'f3d048da-31d7-48df-b1f1-7e2a809c9a9a',
  setubal: '00000000-0000-0000-0000-000000000000',
} as const;
export type UnidadeChave = keyof typeof UNIDADES;
export const CHAVES = Object.keys(UNIDADES) as UnidadeChave[];
export const chaveDoId = (id: string | null | undefined): UnidadeChave | null =>
  (CHAVES.find((k) => UNIDADES[k] === id) ?? null);
