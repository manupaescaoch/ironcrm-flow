// Preparação de produção nunca autoriza efeitos durante a homologação.
export function validarControles(controles: { ativo?: boolean; criar_contas?: boolean; notificar_telegram?: boolean }): string | null {
  return Object.values(controles).some((v) => v === true)
    ? 'Ativação depende de autorização expressa e liberação de produção. A homologação permanece desligada.' : null;
}

export function previaDocumento(doc: any, unidade: string) {
  const dados = doc.dados ?? {};
  const elegivel = doc.status === 'simulado';
  return {
    elegivel,
    lancamento: elegivel ? {
      unidade, fornecedor: dados.fornecedor ?? null, fornecedor_documento: dados.cpf_cnpj ?? null,
      pagador_cnpj: dados.pagador_cnpj ?? null, valor: dados.valor ?? null,
      data_vencimento: dados.data_vencimento ?? null, competencia: dados.competencia ?? null,
      linha_digitavel: dados.linha_digitavel ?? null, categoria: dados.categoria ?? null,
      centro_custo: dados.centro_custo ?? null, conferencia_status: 'pendente_conferencia',
    } : null,
    telegram: elegivel ? [
      'PRÉVIA — NÃO ENVIADA', `Unidade: ${unidade}`, `Fornecedor: ${dados.fornecedor ?? 'Não identificado'}`,
      `Valor: ${typeof dados.valor === 'number' ? dados.valor.toFixed(2) : 'Não identificado'}`,
      `Vencimento: ${dados.data_vencimento ?? 'Não identificado'}`, 'Situação: pendente de conferência',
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