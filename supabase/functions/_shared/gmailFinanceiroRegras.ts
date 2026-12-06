// Regras puras do Gmail Financeiro (homologação). Nunca cria contas nem envia mensagens.
import { acharCorrespondencia, identificarUnidade, soDigitos, type ContaExistente, type UnidadeCnpj } from './contasPagarTelegramRegras.ts';

export const MIMES_ACEITOS = ['application/pdf', 'application/xml', 'text/xml', 'image/jpeg', 'image/png'];
export const TAMANHO_MAX = 10 * 1024 * 1024;

export interface AnexoGmail { attachmentId: string; filename: string; mimeType: string; size: number }

/** Percorre as partes do e-mail e devolve só anexos financeiros aceitos. */
export function listarAnexos(payload: any): AnexoGmail[] {
  const out: AnexoGmail[] = [];
  const walk = (p: any) => {
    if (!p) return;
    const nome = String(p.filename ?? '');
    let mime = String(p.mimeType ?? '').toLowerCase();
    if (nome.toLowerCase().endsWith('.xml')) mime = 'application/xml';
    if (nome.toLowerCase().endsWith('.pdf') && mime === 'application/octet-stream') mime = 'application/pdf';
    if (p.body?.attachmentId && nome && MIMES_ACEITOS.includes(mime)) {
      out.push({ attachmentId: p.body.attachmentId, filename: nome, mimeType: mime, size: Number(p.body.size ?? 0) });
    }
    (p.parts ?? []).forEach(walk);
  };
  walk(payload);
  return out;
}

const tag = (xml: string, re: RegExp) => xml.match(re)?.[1]?.trim() ?? null;

/** Leitura estruturada de NF-e (sem IA). Retorna null se não for NF-e reconhecível. */
export function lerXmlNfe(xml: string): Record<string, any> | null {
  const chave = tag(xml, /Id="NFe(\d{44})"/);
  const emit = xml.match(/<emit>([\s\S]*?)<\/emit>/)?.[1] ?? '';
  const dest = xml.match(/<dest>([\s\S]*?)<\/dest>/)?.[1] ?? '';
  const vNF = tag(xml, /<vNF>([\d.]+)<\/vNF>/);
  if (!chave || !emit || !vNF) return null;
  const dup = [...xml.matchAll(/<dup>[\s\S]*?<nDup>(.*?)<\/nDup>[\s\S]*?<dVenc>(.*?)<\/dVenc>[\s\S]*?<vDup>(.*?)<\/vDup>[\s\S]*?<\/dup>/g)];
  return {
    tipo_documento: 'nota_fiscal', comprovante_pagamento: false,
    fornecedor: tag(emit, /<xNome>(.*?)<\/xNome>/), cpf_cnpj: tag(emit, /<CNPJ>(\d+)<\/CNPJ>/) ?? tag(emit, /<CPF>(\d+)<\/CPF>/),
    pagador_nome: tag(dest, /<xNome>(.*?)<\/xNome>/), pagador_cnpj: tag(dest, /<CNPJ>(\d+)<\/CNPJ>/),
    valor: Number(vNF), data_emissao: tag(xml, /<dhEmi>(\d{4}-\d{2}-\d{2})/),
    data_vencimento: dup[0]?.[2] ?? null, numero_documento: tag(xml, /<nNF>(\d+)<\/nNF>/), chave_nfe: chave,
    linha_digitavel: null, codigo_barras: null, descricao: null, categoria: null, competencia: null,
    parcelas: dup.map((d, i) => ({ numero: i + 1, vencimento: d[2], valor: Number(d[3]) })),
  };
}

export type StatusDoc = 'simulado' | 'duplicado' | 'possivel_vinculo' | 'outra_unidade' | 'sem_unidade' | 'comprovante' | 'ilegivel' | 'conferencia_manual' | 'fora_escopo';

export type CorrespondenciaDireta = { tipo: 'duplicado' | 'vinculo'; conta_id: string; divergente: boolean } | null;

/** Classifica com uma correspondência já consultada diretamente no histórico da unidade. */
export function classificarComCorrespondencia(
  dados: any, unidades: UnidadeCnpj[], unidadeAutorizada: string, corr: CorrespondenciaDireta,
): { status: StatusDoc; motivo: string; unidade_id: string | null; conta_id: string | null } {
  if (!dados || (dados.valor == null && !dados.fornecedor && !soDigitos(dados.linha_digitavel))) {
    return { status: 'ilegivel', motivo: 'Documento ilegível ou sem dados de cobrança', unidade_id: null, conta_id: null };
  }
  const textoDocumento = `${dados.tipo_documento ?? ''} ${dados.descricao ?? ''} ${dados.categoria ?? ''}`.toLowerCase();
  if (dados.categoria === 'Folha de pagamento' || /contracheque|holerite|sal[áa]rio|d[ée]cimo terceiro/.test(textoDocumento)) {
    return { status: 'fora_escopo', motivo: 'Documento de Folha: fora do escopo do Contas a Pagar', unidade_id: null, conta_id: null };
  }
  if (dados.comprovante_pagamento === true) {
    return { status: 'comprovante', motivo: 'Comprovante de pagamento: não cria conta', unidade_id: null, conta_id: null };
  }
  // Só CNPJ do pagador decide; nunca nome do fornecedor ou e-mail.
  const ident = identificarUnidade({ pagador_cnpj: dados.pagador_cnpj, cpf_cnpj: dados.cpf_cnpj }, unidades);
  if (!ident) return { status: 'sem_unidade', motivo: 'CNPJ do pagador ausente ou não cadastrado', unidade_id: null, conta_id: null };
  if (ident.unidade_id !== unidadeAutorizada) {
    return { status: 'outra_unidade', motivo: 'Documento de outra unidade: ignorado', unidade_id: ident.unidade_id, conta_id: null };
  }
  if (corr?.tipo === 'duplicado') return { status: 'duplicado', motivo: 'Mesma linha digitável/código/chave de uma conta existente em todo o histórico', unidade_id: ident.unidade_id, conta_id: corr.conta_id };
  if (corr?.tipo === 'vinculo') return { status: 'possivel_vinculo', motivo: corr.divergente ? 'Possível mesma obrigação com valor divergente' : 'Possível nota/boleto da mesma obrigação', unidade_id: ident.unidade_id, conta_id: corr.conta_id };
  const faltas = [dados.valor == null && 'valor', !dados.data_vencimento && 'vencimento', !soDigitos(dados.cpf_cnpj) && 'CNPJ do fornecedor'].filter(Boolean);
  return { status: 'simulado', motivo: faltas.length ? `Seria lançado para conferência; faltando: ${faltas.join(', ')}` : 'Seria lançado como pendente de conferência', unidade_id: ident.unidade_id, conta_id: null };
}

/** Compatibilidade com as regras e testes do Telegram, sem consulta limitada no Gmail. */
export function classificar(
  dados: any, unidades: UnidadeCnpj[], unidadeAutorizada: string, contas: ContaExistente[],
) {
  const corr = acharCorrespondencia(dados, contas);
  return classificarComCorrespondencia(dados, unidades, unidadeAutorizada, corr ? { tipo: corr.tipo, conta_id: corr.conta.id, divergente: corr.tipo === 'vinculo' ? corr.divergente : false } : null);
}
