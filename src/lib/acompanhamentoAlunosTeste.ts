/** Inventory only, not an EVO OS payload schema. Never infer operational values here. */
export const ACOMPANHAMENTO_TESTE_PATH = '/design-system-teste/acompanhamento-alunos';
export const ACOMPANHAMENTO_PATH = '/acompanhamento-alunos';

export function manterPaginaAcompanhamento(pathname: string, desenvolvimento: boolean): boolean {
  return pathname === ACOMPANHAMENTO_PATH || (desenvolvimento && pathname === ACOMPANHAMENTO_TESTE_PATH);
}

export const abasAcompanhamento = [
  { id: 'central', titulo: 'Central de ações', indicadores: ['Renovações urgentes', 'Baixa frequência', 'Treinos e avaliações', 'Aniversariantes do dia'], colunas: ['Aluno', 'Prioridade', 'Ação', 'Origem', 'Situação'], dependencias: 'Aguardando prioridades e alertas oficiais do EVO OS.' },
  { id: 'renovacoes', titulo: 'Renovações', indicadores: ['Renovações urgentes', 'Vencimentos próximos', 'Em acompanhamento'], colunas: ['Aluno', 'Matrícula', 'Vencimento', 'Situação'], dependencias: 'Aguardando vencimentos e critérios oficiais de urgência do EVO OS.' },
  { id: 'frequencia', titulo: 'Frequência e retenção', indicadores: ['Alunos ativos', 'Ausentes', 'Alertas de retenção'], colunas: ['Aluno', 'Última presença', 'Dias sem presença', 'Alerta'], dependencias: 'Aguardando presenças, períodos e classificações de retenção do EVO OS.' },
  { id: 'treinos', titulo: 'Treinos e avaliações', indicadores: ['Treinos vencidos', 'Treinos a vencer', 'Avaliações pendentes'], colunas: ['Aluno', 'Professor', 'Treino', 'Avaliação', 'Situação'], dependencias: 'Aguardando treinos, avaliações e responsáveis oficiais do EVO OS.' },
  { id: 'vencidos', titulo: 'Vencidos por professor', indicadores: ['Vencidos', 'Professores responsáveis'], colunas: ['Aluno', 'Professor', 'Vencimento', 'Situação'], dependencias: 'Aguardando definição de vencido e vínculo oficial com o professor no EVO OS.' },
  { id: 'aniversariantes', titulo: 'Aniversariantes', indicadores: ['Aniversariantes', 'Contatos pendentes', 'Parabenizados'], colunas: ['Aluno', 'Aniversário', 'Telefone', 'Matrícula', 'Contato'], dependencias: 'Aguardando alunos ativos, identificador estável, nascimento e telefone do EVO OS.' },
  { id: 'experiencia', titulo: 'Experiência', indicadores: ['Experiência do aluno', 'Pendências de relacionamento'], colunas: ['Aluno', 'Indicador', 'Data', 'Situação'], dependencias: 'Aguardando indicadores oficiais de experiência do EVO OS.' },
  { id: 'comercial', titulo: 'Comercial', indicadores: ['Ações comerciais', 'Em acompanhamento'], colunas: ['Aluno', 'Ação', 'Responsável', 'Situação'], dependencias: 'Aguardando contrato comercial do EVO OS e correspondência de identidades confirmada.' },
  { id: 'operacao', titulo: 'Frequência por horário', indicadores: ['Entradas físicas', 'Dias cobertos', 'Ocupação'], colunas: ['Dia da semana', 'Horário', 'Entradas', 'Média', 'Ocorrências cobertas'], dependencias: 'Aguardando entradas físicas e cobertura do período no EVO OS.' },
] as const;