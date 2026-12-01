export interface FuCoordenadorItem {
  id: string;
  titulo: string;
  responsavel: string;
  unidade_id: string;
  prazo: string | null;
  status: string;
  arquivada: boolean;
  fu_tecnico_etapa: string | null;
  fu_tecnico_status: string | null;
  fu_tecnico_confirmado_em: string | null;
  fu_tecnico_lead_id: string | null;
  lead?: { nome: string | null; telefone: string | null } | null;
}

export function pendenciasCoordenador(rows: FuCoordenadorItem[], unidadeId: string) {
  const vistos = new Set<string>();
  return rows.filter(row => {
    const pendente = row.unidade_id === unidadeId && !row.arquivada && row.status !== 'concluida'
      && ['M+7', 'M+21'].includes(row.fu_tecnico_etapa ?? '')
      && ['pendente', 'em_andamento'].includes(row.fu_tecnico_status ?? '')
      && !row.fu_tecnico_confirmado_em && !vistos.has(row.id);
    if (pendente) vistos.add(row.id);
    return pendente;
  });
}