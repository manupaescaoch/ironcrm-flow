/** The selected unit is presentation scope, never a substitute for server RLS. */
export function escalaNaUnidade(registro: { unidade_id: string }, unidadeId: string | null | undefined) {
  return !!unidadeId && registro.unidade_id === unidadeId;
}

export function escalasDaUnidade<T extends { unidade_id: string }>(registros: T[], unidadeId: string | null | undefined): T[] {
  return registros.filter(registro => escalaNaUnidade(registro, unidadeId));
}

/** Refuse imported foreign-unit rows rather than silently moving their ownership. */
export function importacaoNaUnidade(registros: Array<{ unidade_id: string }>, unidadeId: string | null | undefined) {
  return !!unidadeId && registros.length > 0 && registros.every(registro => escalaNaUnidade(registro, unidadeId));
}

export function unidadeNoCabecalhoEscala(texto: string, unidades: Array<{ id: string; nome: string; slug: string }>) {
  const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
  const linha = ` ${normalizar(texto)} `;
  return unidades.find(u => {
    const nome = normalizar(u.nome).replace(/^EVO /, '');
    const aliases = [normalizar(u.nome), nome, normalizar(u.slug)];
    if (nome === 'MADALENA') aliases.push('ZONA NORTE');
    if (nome === 'BOA VIAGEM') aliases.push('ZONA SUL');
    return aliases.some(alias => alias && linha.includes(` ${alias} `));
  }) || null;
}

/** Pending work loses authority as soon as its screen scope is unmounted. */
export function criarControleEscala() {
  let ativo = true;
  let leitura = 0;
  return {
    ativar: () => { ativo = true; },
    encerrar: () => { ativo = false; leitura++; },
    ativo: () => ativo,
    novaLeitura: () => { const atual = ++leitura; return () => ativo && atual === leitura; },
  };
}