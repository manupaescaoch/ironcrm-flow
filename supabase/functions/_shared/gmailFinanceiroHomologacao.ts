// A leitura assistida foi autorizada; efeitos financeiros e avisos continuam bloqueados.
export function validarControles(controles: { ativo?: boolean; criar_contas?: boolean; notificar_telegram?: boolean }): string | null {
  return controles.criar_contas === true || controles.notificar_telegram === true
    ? 'Criação de contas e notificações continuam bloqueadas na operação assistida.' : null;
}

export function janelaAssistida(inicioAtual?: string | null, fimAtual?: string | null, agora = new Date()) {
  const inicio = inicioAtual ? new Date(inicioAtual) : agora;
  const fim = fimAtual ? new Date(fimAtual) : new Date(agora.getTime() + 72 * 60 * 60 * 1000);
  return {
    iniciada_em: inicio.toISOString(),
    ate: fim.toISOString(),
    encerrada: fim.getTime() <= agora.getTime(),
  };
}

export function previaDocumento(doc: any, unidade: string, sugestao: any = null, par: any = null) {
  const dados = doc.dados ?? {};
  const elegivel = doc.status === 'simulado';
  const revisavel = elegivel || (doc.status === 'possivel_vinculo' && par !== null);
  const base = par ?? dados;
  const lancamento = revisavel ? {
    unidade, fornecedor: sugestao?.fornecedor ?? base.fornecedor ?? null,
    fornecedor_documento: base.cpf_cnpj ?? null, pagador_cnpj: base.pagador_cnpj ?? null,
    descricao: base.descricao ?? null, valor: base.valor ?? null,
    data_vencimento: base.data_vencimento ?? null, competencia: base.competencia ?? null,
    linha_digitavel: base.linha_digitavel ?? null, categoria: sugestao?.categoria ?? base.categoria ?? null,
    centro_custo: sugestao?.centro_custo ?? null, conferencia_status: 'pendente_conferencia', status: 'pendente',
    documentos: base.documentos ?? [base.numero_documento].filter(Boolean),
    quantidade_obrigacoes_proposta: 1, revisao_obrigatoria: true,
  } : null;
  return {
    elegivel,
    lancamento, classificacao: sugestao,
    telegram: lancamento ? [
      'PRÉVIA — NÃO ENVIADA', 'DOCUMENTO RECEBIDO', '', `Unidade: ${unidade}`,
      `Fornecedor: ${lancamento.fornecedor ?? 'Não identificado'}`,
      `CNPJ do fornecedor: ${lancamento.fornecedor_documento ?? 'Não identificado'}`,
      `Descrição: ${lancamento.descricao ?? 'Não identificado'}`,
      `Categoria: ${lancamento.categoria ?? 'Conferir'}`,
      `Centro de custo: ${lancamento.centro_custo ?? 'Conferir'}`,
      `Valor: ${typeof base.valor === 'number' ? base.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'Não identificado'}`,
      `Vencimento: ${base.data_vencimento ?? 'Não identificado'}`,
      `Competência: ${lancamento.competencia ?? 'Não identificado'}`, `Linha digitável: ${lancamento.linha_digitavel ?? 'Não identificado'}`,
      'Status: Pendente de conferência',
    ].join('\n') : null,
    impedimento: elegivel ? null : doc.motivo ?? 'Documento não elegível',
    custo: null, custo_status: doc.metodo_extracao === 'xml' ? 'Leitura estruturada sem IA' : 'Consultar consumo real no relatório; não atribuído por documento',
  };
}

// Injeta apenas transportes em testes isolados: nenhum token real é expirado/revogado.
export async function lerGmailSeguro(url: string, headers: HeadersInit, transporte: typeof fetch = fetch): Promise<any> {
  const response = await transporte(url, { headers, signal: AbortSignal.timeout(35000) });
  const body = await response.text();
  if (!response.ok) throw new Error(`Gmail [${response.status}]: ${body.slice(0, 300)}`);
  return JSON.parse(body);
}