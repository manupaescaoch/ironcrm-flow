import { UNIDADES_FORMULARIO } from './formularioUnidades';
export function valoresUnidadesOperacionais(ids: string[]) {
  const legacy: Record<string, string[]> = {
    'b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6': ['ZONA NORTE'],
    'f3d048da-31d7-48df-b1f1-7e2a809c9a9a': ['ZONA SUL'],
  };
  return [...new Set(ids.flatMap(id => {
    const oficial = UNIDADES_FORMULARIO.find(u => u.id === id)?.value;
    return [...(oficial ? [oficial] : []), ...(legacy[id] || [])];
  }))];
}
export function idUnidadeOperacional(valor: string, ids: string[]) {
  return ids.find(id => valoresUnidadesOperacionais([id]).includes(valor)) || null;
}