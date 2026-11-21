# Indicações CRM → EVO OS

Leitura: `evo-os-formularios` (POST, header `x-evo-token` já usado pelo EVO OS), corpo:
`{"tipo":"indicacoes","unidade":"boa_viagem|madalena|setubal|todas","periodo_inicio":"YYYY-MM-DD","periodo_fim":"YYYY-MM-DD"}`.
`tipo: todos` continua retornando só cancelamento/NPS.

Cada item: interacao_id, unidade_id, unidade, lead_indicado_id, lead_indicado_nome, fechou_matricula,
data_interacao, data_matricula, indicador_lead_id, indicador_nome, quem_indicou_texto,
status_conciliacao (vinculada | pendente_conciliacao), vinculada_em.

Pendências no EVO OS: consumir o tipo, cruzar com ABC EVO (o CRM não tem ID ABC EVO), regras de desconto.
Aflitos/Santa Cruz ainda não estão no mapa de unidades dessa leitura (mesma limitação de cancelamento/NPS).

## Retorno oficial dos benefícios

O candidato do Clube de Indicações reutiliza esta mesma função e chave, com uma ação explícita separada. Contrato, etapas de ativação e limites em [clube-indicacoes/contrato.md](clube-indicacoes/contrato.md). A leitura histórica acima continua igual; o retorno não foi implantado.
