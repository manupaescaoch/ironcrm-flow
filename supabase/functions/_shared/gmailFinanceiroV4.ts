// Preparação pura: sugestões históricas nunca aprovam ou criam uma obrigação.
const digitos = (v: unknown) => String(v ?? '').replace(/\D/g, '');

// Definição do proprietário (CNPJ 14 dígitos -> valor) precede o histórico; continua sob revisão humana.
export function sugerirClassificacao(dados: any, historico: any[], fornecedores: any[], centrosCusto: unknown = {}) {
  const cnpj = digitos(dados.cpf_cnpj);
  if (cnpj.length !== 14) return { fornecedor: null, categoria: null, centro_custo: null, centro_custo_fonte: null, revisao: true };
  const candidatos = fornecedores.filter((f) => f.ativo && digitos(f.cnpj) === cnpj);
  const aprovados = historico.filter((c) => digitos(c.fornecedor_documento) === cnpj && c.conferencia_status === 'aprovada');
  const unico = (campo: string) => {
    const valores = [...new Set(aprovados.map((c) => c[campo]).filter((v) => typeof v === 'string' && v.trim()))];
    return valores.length === 1 ? valores[0] : null;
  };
  const mapa = centrosCusto && typeof centrosCusto === 'object' && !Array.isArray(centrosCusto) ? centrosCusto as Record<string, unknown> : {};
  const definido = typeof mapa[cnpj] === 'string' && (mapa[cnpj] as string).trim() ? (mapa[cnpj] as string).trim().toUpperCase() : null;
  const doHistorico = unico('centro_custo');
  const apiProSetubal = cnpj === '12799249000198' && digitos(dados.pagador_cnpj) === '67802937000151' &&
    /\bEVO\s+API\s+PRO\b/i.test(String(dados.descricao ?? ''));
  return {
    fornecedor: candidatos.length === 1 ? candidatos[0].nome : null,
    categoria: apiProSetubal ? 'Sistemas e softwares' : unico('categoria'), centro_custo: definido ?? doHistorico,
    centro_custo_fonte: definido ? 'Definição do proprietário para este CNPJ' : doHistorico ? 'Histórico aprovado do mesmo CNPJ' : null,
    competencia: dados.competencia ?? null, descricao: dados.descricao ?? null,
    fonte: apiProSetubal ? 'Categoria definida pelo proprietário para EVO API PRO de Setúbal; revisão obrigatória' : aprovados.length ? 'Histórico aprovado do mesmo CNPJ; confirmar natureza da despesa' : 'Sem histórico aprovado seguro',
    revisao: true,
  };
}

// Não é identidade fiscal suficiente para vincular/gravar automaticamente.
export function previaPar(boleto: any, nota: any) {
  const b = boleto.dados ?? {}, n = nota.dados ?? {};
  const mesma = boleto.unidade_id === nota.unidade_id && Boolean(boleto.unidade_id) &&
    boleto.message_id === nota.message_id && Boolean(boleto.message_id) &&
    b.tipo_documento === 'boleto' && n.tipo_documento === 'nota_fiscal' &&
    digitos(b.cpf_cnpj).length === 14 && digitos(b.cpf_cnpj) === digitos(n.cpf_cnpj) &&
    digitos(b.pagador_cnpj).length === 14 && digitos(b.pagador_cnpj) === digitos(n.pagador_cnpj) &&
    typeof b.valor === 'number' && b.valor === n.valor;
  if (!mesma) return null;
  return { ...b, competencia: b.competencia ?? n.competencia ?? null,
    descricao: n.descricao ?? b.descricao ?? null, documentos: [b.numero_documento, n.numero_documento],
    quantidade_obrigacoes_proposta: 1, revisao_obrigatoria: true };
}

// Contrato candidato para múltiplas caixas; não conecta nem lê a caixa pessoal.
export function prepararEscopoCaixa(caixa: { email: string; autorizada: boolean; pessoal: boolean; marcadores: string[] }) {
  if (!caixa.autorizada) throw new Error('Caixa sem autorização do proprietário');
  const marcadores = caixa.marcadores.map((v) => v.trim()).filter(Boolean);
  if (caixa.pessoal && !marcadores.length) throw new Error('Caixa pessoal exige marcador financeiro específico');
  if (marcadores.some((v) => !/^[\p{L}\p{N} _\-/]{1,100}$/u.test(v))) throw new Error('Marcador inválido');
  return { email: caixa.email.toLowerCase(), filtro: marcadores.length ? `{${marcadores.map((v) => `label:"${v}"`).join(' ')}}` : '',
    chaveMensagem: (id: string) => `${caixa.email.toLowerCase()}|${id}` };
}

// Falhas da IA não produzem extração válida; transporte injetado apenas em testes.
export async function extracaoValidada<T>(executar: () => Promise<{ ok: boolean; dados?: T; error?: string }>): Promise<T> {
  const r = await executar();
  if (!r.ok || !r.dados) throw new Error(r.error ?? 'Extração indisponível');
  return r.dados;
}