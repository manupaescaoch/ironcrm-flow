# Conferência de Ausentes — 23/11/2026

## Diagnóstico e correção restrita

O leitor OS inspecionado no snapshot `bd6cffa8` usa o mesmo `attendanceEnvelope` e `frequencyFollowup` nos modos usuário e serviço. O modo serviço retorna apenas a lista individual `acompanhamento`, achatada no envelope principal. As datas `periodo_inicio`, `periodo_fim` e `cobertura_inicio` do envelope de usuário descrevem o mapa geográfico (`frequencyEnvelope`), não a lista individual comparada. A leitura de serviço não oferece essas datas geográficas.

A conferência anterior comparava essas datas geográficas com campos ausentes no serviço. Também descartava a referência individual aninhada da leitura administrativa. Isso explica a diferença estrutural sem demonstrar divergência real dos alunos.

A correção preserva, exclusivamente dentro da conferência, os `dias` e a `referencia` explícitos de `acompanhamento` na resposta administrativa. Compara-os com os campos equivalentes do serviço e verifica o estado de cobertura da lista individual em ambos. Não deriva referência do período geográfico, do relógio, da coleta nem do pedido. Metadados individuais ausentes ou inválidos impedem aprovação, mesmo ausentes dos dois lados.

Ambos os pedidos existentes usam o padrão de 30 dias. O código OS usa a mesma data de referência e o mesmo cálculo individual, com verificação de cobertura dos ativos oficiais e acessos. Isso confirma equivalência semântica do contrato, não a igualdade das respostas reais de uma nova execução.

Identificadores, campos de presença, dias de ausência, totais e paginação continuam comparados. Diferenças reais continuam exibidas. Treinos com cobertura parcial fica inconclusivo, mesmo quando existem outras diferenças, que não são apagadas do relatório.

Não houve mudanças no EVO OS, nos critérios das automações, nos dados, nos 18 agendamentos, no Telegram ou nos FU. Foi implantada apenas a função de conferência; site não publicado.

## Validação

- 41 testes aprovados em três arquivos; 11 novos testes de regressão.
- Compilação automática: OK.
- A conferência hospedada recusou a sessão disponibilizada ao agente: HTTP 401, `sessao_invalida`. Não foi contornada a exigência de sessão administrativa persistida.
- As 12 consultas não foram reexecutadas nesta etapa. Não declarar 9 aprovadas por inferência a partir da correção.

| Unidade | Renovações | Ausentes | Treinos | Aniversariantes |
|---|---|---|---|---|
| Setúbal | Aguardando nova execução | Aguardando nova execução | Aguardando nova execução | Aguardando nova execução |
| Boa Viagem | Aguardando nova execução | Aguardando nova execução | Aguardando nova execução | Aguardando nova execução |
| Madalena | Aguardando nova execução | Aguardando nova execução | Aguardando nova execução | Aguardando nova execução |

Última execução real informada pelo administrador: 6 aprovadas, 3 divergentes e 3 inconclusivas. Setúbal: Renovações aprovada; Ausentes 7/7 correspondentes sem diferenças de campos; Treinos 78/78 correspondentes sem diferenças de campos e cobertura parcial. Nenhum resultado restante foi inventado.

## Próxima ação

O administrador deve clicar novamente em **Conferir com rotinas** na Gestão de Alunos com seu login real. A função corrigida já está disponível. O resultado exibirá apenas contagens e diferenças, sem dados pessoais. A homologação e a aptidão de cada rotina dependem desse resultado; não houve ativação automática.