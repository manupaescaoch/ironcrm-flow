# EVO CRM — Auditoria final e ativação condicionada dos follow-ups

**Referência: 22/11/2026, horário de Recife.**

## Resultado executivo — estado efetivo no servidor

- **Novos fluxos integralmente ativados: 0.** Não é uma ativação geral concluída: nenhuma das novas réguas passou integralmente pelos requisitos de fonte, persistência, botões, agendamento e ausência de retroativos.
- **Proteções comerciais efetivadas: 2 unidades.** Boa Viagem e Madalena agora bloqueiam FU Comercial D+ pelo Z-API nas funções automática/manual/retry e no digest legado. Destino previsto é o COMERCIAL Telegram da própria unidade, mas **as notificações Telegram permanecem desligadas**.
- **Setúbal:** não entrou na configuração nova; canal, mensagens e cron comerciais originais preservados. Não houve execução do seu lote nem mudança de outras famílias.
- **Pendências, prazos, responsáveis, interações, históricos e grupos não foram alterados.** Nenhuma tarefa foi criada ou confirmada. Nenhum cron foi criado, pausado ou reprogramado. Nenhum formulário de Madalena foi alterado.
- **Zero mensagens de teste e zero disparos imediatos.** As quatro verificações hospedadas foram leituras autenticadas de proteção, sem processar candidatos ou chamar Telegram/Z-API.
- **Frontend não publicado.** Apenas duas funções comerciais existentes foram implantadas; a configuração server-side foi gravada e relida.

### Contagem da tabela principal

São 17 famílias/etapas por unidade, totalizando 51 linhas: **10 ATIVO (já existentes), 29 BLOQUEADO e 12 PENDENTE**. Não contar os 10 já ativos como novas ativações. A linha Comercial agrupa D+1/D+7/D+15; cada etapa de Renovação, Coordenação, Gerência e Recepção ocupa uma linha.

**ATIVO:** rotina já habilitada no servidor e preservada; não significa nova homologação integral de todos os requisitos de apresentação/botão. **PENDENTE:** callback/agendamento existente, mas execução individual e/ou responsável não comprovados integralmente; não houve reativação nem suspensão dessas rotinas neste atendimento. **BLOQUEADO:** novo envio não liberado, com motivo real identificado.

## Evidências da alteração efetiva

1. Implantação confirmada de `send-follow-ups-automaticos` e `send-fu-digest-comercial`, sem implantar o webhook, callback operacional, funções OS ou outras automações.
2. Configuração relida: proteção comercial ativa para exatamente Boa Viagem/Madalena; notificações inativas; início registrado em 23/11/2026. Identificadores internos não são reproduzidos neste relatório.
3. Quatro chamadas HTTP 200 autenticadas: duas funções × duas unidades. Sender informou destino `telegram_comercial`, Z-API automático false e zero envios; digest confirmou exclusão do seu destino legado com zero envios. Não usar uma resposta 200 de proteção como prova de entrega Telegram.
4. Sender/retry/manual e digest obedecem à mesma política. A proteção impede o retorno silencioso ao WhatsApp mesmo sem homologação da notificação.
5. Liberação de notificações é independente: exige flag explícita e início. O candidato rejeita período anterior ao início e recorta a consulta futura, mas **não foi autorizado como aviso completo**, porque ainda é resumo sem Abrir/Enviado e sem confirmação comercial Telegram própria.
6. Cinco testes novos de regras/ativação passaram; seis testes do arquivo ajustado à nova configuração passaram. Só testes dos arquivos alterados foram executados; suítes de Renovação, Aniversários, Treinos, Coordenação e Gerência já aprovadas não foram repetidas. Verificação das duas funções comerciais passou.

## Tabela obrigatória por FU e unidade

Horários em America/Recife. “Próximo” é condicionado a aluno/etapa elegível e janela útil; bloqueados não têm envio prometido.

| Nome do FU | Unidade | Responsável | Grupo de destino | Frequência / horário | Mensagem | Situação | Próximo envio / verificação | Motivo / limite |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Comercial D+1/D+7/D+15 | Setúbal | Comercial | Z-API original | Seg–sex 09h; retry 10h30 | C1/C7/C15 | ATIVO | 23/11/2026 09h | Original preservado; horários condicionados à elegibilidade |
| Matriculados / Recepção BV | Setúbal | Comercial | COMERCIAL da própria unidade | Janela útil 08h–17h59; callback a cada 30 min | BV | ATIVO | 23/11/2026 08h, se houver matrícula elegível não notificada | Já existente; não reativado. Padronização completa do cabeçalho/Responsável ainda precisa ajuste sem alterar o texto aprovado |
| Matriculados / Recepção M+3 | Setúbal | Recepção | COMERCIAL da própria unidade | Janela útil 08h–17h59; callback a cada 30 min | R3 | ATIVO | 23/11/2026 08h; só tarefas elegíveis | Já existente; não reativado. Padronização completa do cabeçalho/Responsável ainda precisa ajuste sem alterar o texto aprovado |
| Matriculados / Recepção M+32 | Setúbal | Recepção | COMERCIAL da própria unidade | Janela útil 08h–17h59; callback a cada 30 min | R32 | ATIVO | 07/12/2026 08h, primeiro prazo atual; recalcular pela matrícula | Já existente; não reativado. Padronização completa do cabeçalho/Responsável ainda precisa ajuste sem alterar o texto aprovado |
| Coordenador M+7 | Setúbal | Coordenador técnico — ainda não identificado inequivocamente | COORDENADORES configurado no servidor; divergência com regra antiga singular | Callback diário 08h, seg–sex/sem feriados | T7 | PENDENTE | Agenda 23/11 08h; entrega não confirmada | Todos os registros usam marcador [COORDENADOR]; nenhum coordenador ativo vinculado encontrado no cronograma; padrão Nina incompleto e botões reais sem homologação |
| Coordenador M+21 | Setúbal | Coordenador técnico — ainda não identificado inequivocamente | COORDENADORES configurado no servidor; divergência com regra antiga singular | Callback diário 08h, seg–sex/sem feriados | T21 | PENDENTE | Agenda 23/11 08h; entrega não confirmada | Todos os registros usam marcador [COORDENADOR]; nenhum coordenador ativo vinculado encontrado no cronograma; padrão Nina incompleto e botões reais sem homologação |
| Gerente M+15 | Setúbal | Gerente — único no cronograma | GERÊNCIA da própria unidade | Callback diário 08h, seg–sex/sem feriados | G15 | PENDENTE | Agenda 23/11 08h; entrega não confirmada | Agenda existente, sem novo acionamento; não há avisos/confirmacões individuais na evidência lida; cabeçalho/Responsável incompletos e fluxo real sem homologação |
| Gerente M+30 | Setúbal | Gerente — único no cronograma | GERÊNCIA da própria unidade | Callback diário 08h, seg–sex/sem feriados | G30 | PENDENTE | Agenda 23/11 08h; entrega não confirmada | Agenda existente, sem novo acionamento; não há avisos/confirmacões individuais na evidência lida; cabeçalho/Responsável incompletos e fluxo real sem homologação |
| Renovação D-30 | Setúbal | Coordenador técnico | COORDENADORES da própria unidade | Marco do vencimento; janela útil | D-30 | BLOQUEADO | Sem agenda operacional liberada | Identidade oficial do contrato/sucessor, cobertura do dia e persistência/reserva reais não homologadas; planejador isolado sem consumidor ativo |
| Renovação D-15 | Setúbal | Recepção | COMERCIAL da própria unidade | Marco do vencimento; janela útil | D-15 | BLOQUEADO | Sem agenda operacional liberada | Identidade oficial do contrato/sucessor, cobertura do dia e persistência/reserva reais não homologadas; planejador isolado sem consumidor ativo |
| Renovação D-7 | Setúbal | Recepção | COMERCIAL da própria unidade | Marco do vencimento; janela útil | D-7 | BLOQUEADO | Sem agenda operacional liberada | Identidade oficial do contrato/sucessor, cobertura do dia e persistência/reserva reais não homologadas; planejador isolado sem consumidor ativo |
| Renovação D-3 | Setúbal | Gerente | GERÊNCIA da própria unidade | Marco do vencimento; janela útil | D-3 | BLOQUEADO | Sem agenda operacional liberada | Identidade oficial do contrato/sucessor, cobertura do dia e persistência/reserva reais não homologadas; planejador isolado sem consumidor ativo |
| Renovação D-1 | Setúbal | Recepção | COMERCIAL da própria unidade | Marco do vencimento; janela útil | D-1 | BLOQUEADO | Sem agenda operacional liberada | Identidade oficial do contrato/sucessor, cobertura do dia e persistência/reserva reais não homologadas; planejador isolado sem consumidor ativo |
| Renovação D+1 | Setúbal | Gerente | GERÊNCIA da própria unidade | Marco do vencimento; janela útil | D+1 | BLOQUEADO | Sem agenda operacional liberada | D+1: falta prova oficial de vencido sem renovação; flag real permanece false |
| Retenção +7 | Setúbal | Não definido em evidência | Destino não homologado | Pretendido: segunda 09h | Não localizado modelo aprovado | BLOQUEADO | Sem previsão de envio; não existe agenda equivalente comprovada | Não há implementação específica/registro de execução; fonte de ausência pode ser lida, mas não há régua consolidada homologada |
| Treinos a Vencer | Setúbal | Coordenação | COORDENADORES da própria unidade | Pretendido: segunda 08h21 | TR | BLOQUEADO | Não ocorrerá em 23/11 08h21: candidato desligado | Leitura automática autorizada, cobertura integral e reserva/partes persistidas não conectadas; horário não instalado; feriado sem decisão |
| Aniversariantes | Setúbal | Comercial | COMERCIAL da própria unidade | Pretendido: diário 14h30 | AN | BLOQUEADO | Não ocorrerá em 23/11 14h30: candidato desligado | Escritor de confirmação/identidade, reserva e registro no webhook/scheduler ausentes; leitura automática e exceção de fim de semana/feriado pendentes |
| Comercial D+1/D+7/D+15 | Boa Viagem | Comercial | COMERCIAL da própria unidade | Seg–sex 09h; retry 10h30 | C1/C7/C15 | BLOQUEADO | Sem envio Telegram liberado | Z-API bloqueado e destino Telegram configurado; falta aviso individual com Abrir/Enviado e persistência correspondente |
| Matriculados / Recepção BV | Boa Viagem | Comercial | COMERCIAL da própria unidade | Janela útil 08h–17h59; callback a cada 30 min | BV | ATIVO | 23/11/2026 08h, se houver matrícula elegível não notificada | Já existente; não reativado. Padronização completa do cabeçalho/Responsável ainda precisa ajuste sem alterar o texto aprovado |
| Matriculados / Recepção M+3 | Boa Viagem | Recepção | COMERCIAL da própria unidade | Janela útil 08h–17h59; callback a cada 30 min | R3 | ATIVO | 23/11/2026 08h; só tarefas elegíveis | Já existente; não reativado. Padronização completa do cabeçalho/Responsável ainda precisa ajuste sem alterar o texto aprovado |
| Matriculados / Recepção M+32 | Boa Viagem | Recepção | COMERCIAL da própria unidade | Janela útil 08h–17h59; callback a cada 30 min | R32 | ATIVO | 07/12/2026 08h, primeiro prazo atual; recalcular pela matrícula | Já existente; não reativado. Padronização completa do cabeçalho/Responsável ainda precisa ajuste sem alterar o texto aprovado |
| Coordenador M+7 | Boa Viagem | Coordenador técnico — ainda não identificado inequivocamente | COORDENADORES configurado no servidor; divergência com regra antiga singular | Callback diário 08h, seg–sex/sem feriados | T7 | PENDENTE | Agenda 23/11 08h; entrega não confirmada | Todos os registros usam marcador [COORDENADOR]; nenhum coordenador ativo vinculado encontrado no cronograma; padrão Nina incompleto e botões reais sem homologação |
| Coordenador M+21 | Boa Viagem | Coordenador técnico — ainda não identificado inequivocamente | COORDENADORES configurado no servidor; divergência com regra antiga singular | Callback diário 08h, seg–sex/sem feriados | T21 | PENDENTE | Agenda 23/11 08h; entrega não confirmada | Todos os registros usam marcador [COORDENADOR]; nenhum coordenador ativo vinculado encontrado no cronograma; padrão Nina incompleto e botões reais sem homologação |
| Gerente M+15 | Boa Viagem | Gerente — único no cronograma | GERÊNCIA da própria unidade | Callback diário 08h, seg–sex/sem feriados | G15 | PENDENTE | Agenda 23/11 08h; entrega não confirmada | Agenda existente, sem novo acionamento; não há avisos/confirmacões individuais na evidência lida; cabeçalho/Responsável incompletos e fluxo real sem homologação |
| Gerente M+30 | Boa Viagem | Gerente — único no cronograma | GERÊNCIA da própria unidade | Callback diário 08h, seg–sex/sem feriados | G30 | PENDENTE | Agenda 23/11 08h; entrega não confirmada | Agenda existente, sem novo acionamento; não há avisos/confirmacões individuais na evidência lida; cabeçalho/Responsável incompletos e fluxo real sem homologação |
| Renovação D-30 | Boa Viagem | Coordenador técnico | COORDENADORES da própria unidade | Marco do vencimento; janela útil | D-30 | BLOQUEADO | Sem agenda operacional liberada | Identidade oficial do contrato/sucessor, cobertura do dia e persistência/reserva reais não homologadas; planejador isolado sem consumidor ativo |
| Renovação D-15 | Boa Viagem | Recepção | COMERCIAL da própria unidade | Marco do vencimento; janela útil | D-15 | BLOQUEADO | Sem agenda operacional liberada | Identidade oficial do contrato/sucessor, cobertura do dia e persistência/reserva reais não homologadas; planejador isolado sem consumidor ativo |
| Renovação D-7 | Boa Viagem | Recepção | COMERCIAL da própria unidade | Marco do vencimento; janela útil | D-7 | BLOQUEADO | Sem agenda operacional liberada | Identidade oficial do contrato/sucessor, cobertura do dia e persistência/reserva reais não homologadas; planejador isolado sem consumidor ativo |
| Renovação D-3 | Boa Viagem | Gerente | GERÊNCIA da própria unidade | Marco do vencimento; janela útil | D-3 | BLOQUEADO | Sem agenda operacional liberada | Identidade oficial do contrato/sucessor, cobertura do dia e persistência/reserva reais não homologadas; planejador isolado sem consumidor ativo |
| Renovação D-1 | Boa Viagem | Recepção | COMERCIAL da própria unidade | Marco do vencimento; janela útil | D-1 | BLOQUEADO | Sem agenda operacional liberada | Identidade oficial do contrato/sucessor, cobertura do dia e persistência/reserva reais não homologadas; planejador isolado sem consumidor ativo |
| Renovação D+1 | Boa Viagem | Gerente | GERÊNCIA da própria unidade | Marco do vencimento; janela útil | D+1 | BLOQUEADO | Sem agenda operacional liberada | D+1: falta prova oficial de vencido sem renovação; flag real permanece false |
| Retenção +7 | Boa Viagem | Não definido em evidência | Destino não homologado | Pretendido: segunda 09h | Não localizado modelo aprovado | BLOQUEADO | Sem previsão de envio; não existe agenda equivalente comprovada | Não há implementação específica/registro de execução; fonte de ausência pode ser lida, mas não há régua consolidada homologada |
| Treinos a Vencer | Boa Viagem | Coordenação | COORDENADORES da própria unidade | Pretendido: segunda 08h21 | TR | BLOQUEADO | Não ocorrerá em 23/11 08h21: candidato desligado | Leitura automática autorizada, cobertura integral e reserva/partes persistidas não conectadas; horário não instalado; feriado sem decisão |
| Aniversariantes | Boa Viagem | Comercial | COMERCIAL da própria unidade | Pretendido: diário 14h30 | AN | BLOQUEADO | Não ocorrerá em 23/11 14h30: candidato desligado | Escritor de confirmação/identidade, reserva e registro no webhook/scheduler ausentes; leitura automática e exceção de fim de semana/feriado pendentes |
| Comercial D+1/D+7/D+15 | Madalena | Comercial | COMERCIAL da própria unidade | Seg–sex 09h; retry 10h30 | C1/C7/C15 | BLOQUEADO | Sem envio Telegram liberado | Z-API bloqueado e destino Telegram configurado; falta aviso individual com Abrir/Enviado e persistência correspondente |
| Matriculados / Recepção BV | Madalena | Comercial | COMERCIAL da própria unidade | Janela útil 08h–17h59; callback a cada 30 min | BV | ATIVO | 23/11/2026 08h, se houver matrícula elegível não notificada | Já existente; não reativado. Padronização completa do cabeçalho/Responsável ainda precisa ajuste sem alterar o texto aprovado |
| Matriculados / Recepção M+3 | Madalena | Recepção | COMERCIAL da própria unidade | Janela útil 08h–17h59; callback a cada 30 min | R3 | ATIVO | 23/11/2026 08h; só tarefas elegíveis | Já existente; não reativado. Padronização completa do cabeçalho/Responsável ainda precisa ajuste sem alterar o texto aprovado |
| Matriculados / Recepção M+32 | Madalena | Recepção | COMERCIAL da própria unidade | Janela útil 08h–17h59; callback a cada 30 min | R32 | ATIVO | 07/12/2026 08h, primeiro prazo atual; recalcular pela matrícula | Já existente; não reativado. Padronização completa do cabeçalho/Responsável ainda precisa ajuste sem alterar o texto aprovado |
| Coordenador M+7 | Madalena | Coordenador técnico — ainda não identificado inequivocamente | COORDENADORES configurado no servidor; divergência com regra antiga singular | Callback diário 08h, seg–sex/sem feriados | T7 | PENDENTE | Agenda 23/11 08h; entrega não confirmada | Todos os registros usam marcador [COORDENADOR]; nenhum coordenador ativo vinculado encontrado no cronograma; padrão Nina incompleto e botões reais sem homologação |
| Coordenador M+21 | Madalena | Coordenador técnico — ainda não identificado inequivocamente | COORDENADORES configurado no servidor; divergência com regra antiga singular | Callback diário 08h, seg–sex/sem feriados | T21 | PENDENTE | Agenda 23/11 08h; entrega não confirmada | Todos os registros usam marcador [COORDENADOR]; nenhum coordenador ativo vinculado encontrado no cronograma; padrão Nina incompleto e botões reais sem homologação |
| Gerente M+15 | Madalena | Gerente — não identificado no cronograma | GERÊNCIA da própria unidade | Callback diário 08h, seg–sex/sem feriados | G15 | PENDENTE | Agenda 23/11 08h; entrega não confirmada | Agenda existente, sem novo acionamento. Não há avisos/confirmacões individuais na evidência lida; cabeçalho/Responsável incompletos; sem gerente vinculado no cronograma de Madalena |
| Gerente M+30 | Madalena | Gerente — não identificado no cronograma | GERÊNCIA da própria unidade | Callback diário 08h, seg–sex/sem feriados | G30 | PENDENTE | Agenda 23/11 08h; entrega não confirmada | Agenda existente, sem novo acionamento. Não há avisos/confirmacões individuais na evidência lida; cabeçalho/Responsável incompletos; sem gerente vinculado no cronograma de Madalena |
| Renovação D-30 | Madalena | Coordenador técnico | COORDENADORES da própria unidade | Marco do vencimento; janela útil | D-30 | BLOQUEADO | Sem agenda operacional liberada | Identidade oficial do contrato/sucessor, cobertura do dia e persistência/reserva reais não homologadas; planejador isolado sem consumidor ativo |
| Renovação D-15 | Madalena | Recepção | COMERCIAL da própria unidade | Marco do vencimento; janela útil | D-15 | BLOQUEADO | Sem agenda operacional liberada | Identidade oficial do contrato/sucessor, cobertura do dia e persistência/reserva reais não homologadas; planejador isolado sem consumidor ativo |
| Renovação D-7 | Madalena | Recepção | COMERCIAL da própria unidade | Marco do vencimento; janela útil | D-7 | BLOQUEADO | Sem agenda operacional liberada | Identidade oficial do contrato/sucessor, cobertura do dia e persistência/reserva reais não homologadas; planejador isolado sem consumidor ativo |
| Renovação D-3 | Madalena | Gerente | GERÊNCIA da própria unidade | Marco do vencimento; janela útil | D-3 | BLOQUEADO | Sem agenda operacional liberada | Identidade oficial do contrato/sucessor, cobertura do dia e persistência/reserva reais não homologadas; planejador isolado sem consumidor ativo |
| Renovação D-1 | Madalena | Recepção | COMERCIAL da própria unidade | Marco do vencimento; janela útil | D-1 | BLOQUEADO | Sem agenda operacional liberada | Identidade oficial do contrato/sucessor, cobertura do dia e persistência/reserva reais não homologadas; planejador isolado sem consumidor ativo |
| Renovação D+1 | Madalena | Gerente | GERÊNCIA da própria unidade | Marco do vencimento; janela útil | D+1 | BLOQUEADO | Sem agenda operacional liberada | D+1: falta prova oficial de vencido sem renovação; flag real permanece false |
| Retenção +7 | Madalena | Não definido em evidência | Destino não homologado | Pretendido: segunda 09h | Não localizado modelo aprovado | BLOQUEADO | Sem previsão de envio; não existe agenda equivalente comprovada | Não há implementação específica/registro de execução; fonte de ausência pode ser lida, mas não há régua consolidada homologada |
| Treinos a Vencer | Madalena | Coordenação | COORDENADORES da própria unidade | Pretendido: segunda 08h21 | TR | BLOQUEADO | Não ocorrerá em 23/11 08h21: candidato desligado | Leitura automática autorizada, cobertura integral e reserva/partes persistidas não conectadas; horário não instalado; feriado sem decisão |
| Aniversariantes | Madalena | Comercial | COMERCIAL da própria unidade | Pretendido: diário 14h30 | AN | BLOQUEADO | Não ocorrerá em 23/11 14h30: candidato desligado | Escritor de confirmação/identidade, reserva e registro no webhook/scheduler ausentes; leitura automática e exceção de fim de semana/feriado pendentes |

## Mensagens revisadas — preservação e pendências

Os códigos da tabela referenciam textos existentes/propostas abaixo. Marcadores são campos de modelo, não alunos ou responsáveis inventados. Não houve reescrita de texto aprovado nesta etapa.

- **C1:** “Oi, [Nome]! Como você está se sentindo depois da experimental? Ficou alguma dúvida sobre os planos ou sobre como funciona o acompanhamento na EVO? Posso ajudar você a escolher a melhor opção para sua rotina.”
- **C7:** “Oi, [Nome]! Tudo bem? Queria saber se você ainda tem interesse em começar a treinar na EVO. Se quiser, posso verificar os horários disponíveis e ajudar com sua matrícula.”
- **C15:** “Oi, [Nome]! Tudo bem? Vou encerrar nosso acompanhamento por enquanto, mas deixo o convite aberto para quando quiser começar a treinar na EVO. Se ficar alguma dúvida, pode me chamar por aqui.”
- **BV:** texto atual de boas-vindas com primeiro nome, unidade, matrícula confirmada e apoio na adaptação aos treinos/agendamentos. Há versões históricas de texto em memória; não foi substituído o atual por inferência de aprovação.
- **R3:** pergunta como estão os primeiros dias, organização de horários e adaptação aos treinos; oferece ajuda.
- **R32:** propõe acompanhamento da evolução por avaliação física mensal e ajuda para agendar.
- **T7:** coordenador pergunta como foram os primeiros treinos, acompanhamento e exercícios; oferece orientação.
- **T21:** coordenador pergunta evolução e adaptação dos exercícios antes do primeiro mês; sem resultados inventados.
- **G15:** gerente pergunta primeiras semanas, atendimento, horários e estrutura, e melhorias necessárias.
- **G30:** gerente solicita avaliação do primeiro mês e da equipe/experiência.
- **D-30:** experiência de treinos, evolução e melhoria; coordenação.
- **D-15:** plano chegando à renovação, continuidade e apresentação de condições; recepção.
- **D-7:** vencimento em [Data], organização da renovação sem interrupção; recepção.
- **D-3:** gerente se apresenta e pergunta experiência/melhorias antes da renovação.
- **D-1:** lembra que o plano vence amanhã e oferece organizar renovação. Se aviso mudar de dia útil, “amanhã” exige revisão; isto bloqueia ativação indiscriminada.
- **D+1:** gerente pergunta sobre fim do plano e possibilidade de continuidade; somente após prova oficial de vencimento sem renovação. Desativado.
- **TR:** “FU / COORDENAÇÃO / TREINOS A VENCER”; Unidade; Período segunda–domingo; Total; cada nome completo, professor e vencimento; orientar atualização da prescrição. “Professor não informado” quando ausente; partes numeradas sem cortar registro. Não liberar cobertura parcial.
- **AN:** “Feliz aniversário, [Primeiro nome]! Que seu novo ciclo seja cheio de saúde, conquistas e bons momentos! É muito bom ter você fazendo parte da EVO. Aproveite seu dia!” Proposta existente, ainda não ativa.
- **Retenção:** não foi localizado um modelo específico aprovado; não se criou um texto fictício nem se reutilizou a lista de Treinos.

### Padrão Nina

O padrão solicitado exige título FU / categoria / etapa, Unidade, Aluno, Responsável, Contato, Mensagem proposta e botões Abrir/Enviado. O aviso Comercial preparado só apresenta contagens/resumo e **não possui botões**; por isso não foi ativado. Cabeçalhos técnico/gerencial atuais usam “ACOMPANHAMENTO”; falta campo Responsável no bloco de apresentação. Matriculados BV não mostra Responsável e usa título sem etapa. Essas diferenças foram registradas, sem apresentar os avisos como integralmente aprovados no novo padrão.

## Botões Abrir e Enviado — o que foi comprovado

- **Matriculados/Recepção:** código mantém URL WhatsApp personalizada, sem callback no botão Abrir, e callback `fmc:` para Enviado. Banco mantém validação de usuário Telegram vinculado, papel/unidade, matrícula e mensagem original; confirmação grava usuário/data/hora sem concluir tarefa. Foram lidas três confirmações históricas persistidas (duas Setúbal, uma Boa Viagem). Isto comprova uso histórico, não um novo clique real executado neste atendimento.
- **Coordenador/Gerente:** handlers `ftc:`/`fgc:` e RPCs service-only estão presentes; conferem mensagem/grupo/unidade e têm idempotência. Não foram encontrados registros de confirmação para esses dois fluxos nas três unidades. Não se afirma homologação do botão real. Grupos e usuários autorizados existem, mas nome único de coordenador não foi encontrado no cronograma.
- **Comercial Telegram:** falta callback/persistência específicos no candidato, portanto botões não estão funcionando nesse aviso ainda não enviado.
- **Aniversários:** callback candidato `fac:` não está registrado no webhook; persistência é injetável/simulada.
- **Renovação:** planejador/painel não estão conectados a escritor ou webhook.
- Nenhum Abrir foi usado para contatar aluno; nenhum Enviado foi acionado em tarefa real; testes já aprovados de confirmação/recuperação visual não foram repetidos.

## Outras rotinas existentes conferidas — não reativadas

| Rotina | Escopo / destino | Estado efetivo observado | Próxima janela / limite |
| --- | --- | --- | --- |
| Confirmação experimental 24h/2h | Canal comercial existente; não confundir com novo FU Comercial Telegram | Agenda ativa a cada 15 min; resposta HTTP 200 recente no log | Próxima verificação natural; não foi alterado o modo original de contato |
| Presença experimental | Telegram da unidade, botões de presença por interação/data/hora | Agenda ativa a cada 5 min; resposta 200 recente | Slot elegível e mensagem original; não se confirmou presença em teste |
| Feedback pós-experimental | Fluxo comercial existente, após presença confirmada +3h | Agenda ativa a cada 30 min; 200 recente | Próxima verificação natural, só critérios existentes |
| REAG | Evento de reagendamento, endpoint existente e ledger append-only | Código/RPC presentes; sem cron específico; execução real nova não homologada aqui | Evento legítimo; não acionado |
| Confirmação recepção | Fallback manual existente | Código conserva o fallback; não foi ativado como segunda automação | Pedido manual autorizado; evitar duplicar confirmação automática |
| Aniversariantes da semana do cronograma | Atividade legada de equipe/cronograma, não FU aniversário diário OS | Log de aviso legado encontrado | Horário da atividade existente; não substitui candidato diário 14h30 |
| Formulários Madalena | Grupos específicos da própria unidade | 45 programações ativas relidas: 30 turno, 5 gerente, 10 relatório; pausa de respostas vazia | Horários originais; nenhuma fila histórica reprocessada |
| NPS / anamnese / cancelamento / encerramentos | Grupos da unidade nos endpoints existentes | Fluxos mantidos; logs históricos presentes; sem nova submissão de teste | Resposta legítima; próxima entrega integral Madalena ainda pendente |
| Tarefas EVO OPS / push | Responsável/setor/unidade | Agenda de prazos ativa; não convertida a WhatsApp | Rotina original |
| Rotinas / resumo semanal / cronograma | Destinos e horários originais | Agendas ativas preservadas | Sem alteração de outros módulos |
| G+7/G+30 gerencial legado | Nenhum novo digest | Entry point aposentado, sem efeitos | Não reativado; históricos preservados |
| D+30 comercial / M+7/M+30 recepção legados | Históricos existentes | D+30 fora do automático; nenhum M+7/M+30 pendente nas três unidades na leitura atual | Não reativados ou recriados |

**Limite importante:** o pedido mantém Setúbal original e as regras/horários das demais rotinas, mas pede contatos manuais aos alunos. Por isso não houve uma conversão silenciosa de confirmações experimentais/feedback existentes para grupos. Uma mudança dessas rotinas exigiria confirmar especificamente a exceção desejada e seu fluxo manual, em vez de duplicá-las ou desligá-las por inferência.

## Agendamentos e credenciais — sem exposição de valores

- 18 agendas cadastradas, 17 ativas; retry de anamneses permanece suspenso. Nenhuma alteração nos horários.
- Cron comercial diário referencia o helper de segredo do banco; retry referencia cabeçalho de segredo com origem diferente no comando. Apenas presença/origem declarativa foram conferidas; não foram lidos, comparados, impressos ou rotacionados valores.
- Nomes dos segredos necessários de Telegram, canal comercial e cron existem. A presença do nome não comprova equivalência entre o segredo do cron e o ambiente da função.
- Últimas chamadas do callback operacional individual não apareceram na janela de logs disponível. Cron `succeeded` sozinho não certifica envio nem que todas as etapas internas rodaram. Logs Telegram mostram avisos Matriculados recentes, mas não técnicos/gerenciais na janela consultada.
- Para Renovação/Treinos/Aniversários, API Key de consulta humana não autoriza criar sessão humana para cron. A autorização automatizada e cobertura real precisam ser comprovadas antes da execução.

## O que falta para ativar com segurança

1. **Comercial BV/Madalena:** complementar o aviso individual e confirmação Telegram atômica reaproveitando o webhook único e os registros existentes; fonte precisa exigir telefone/responsável/data/etapa válidos. Somente depois habilitar notificações explicitamente. Proteção Z-API já efetiva e não deve ser removida para compensar o bloqueio.
2. **Coordenação:** vínculo inequívoco de coordenador por unidade e resolução da diferença COORDENADOR/COORDENADORES nas regras antigas; revisão Nina e evidência de execução individual. Sem atribuir um gerente como coordenador por inferência.
3. **Gerência:** confirmar execução das etapas do callback, responsável Madalena, cabeçalho Nina e mensagem original. Não enviar resumo legado como substituto.
4. **Renovação:** prova oficial contrato/aluno/vencimento/sucessor/ausência de renovação e persistência/reserva/suspensão/recálculo real; D+1 continua bloqueado independentemente das demais.
5. **Treinos/Aniversários:** leitura de serviço suportada, cobertura integral referenciada, writers/claims e integração ao agendamento já existente; decidir exceção de feriados/fins de semana. Candidatos isolados não são execução implantada.
6. **Retenção:** especificação comprovada de destinatário/modelo/elegibilidade e implementação ainda ausentes. Não reconstruir usando nomes/telefones ou dados inventados.

## Fontes e limites

Código atual, relatórios de preparação, catálogo e definições públicas de banco, grupos, tarefas agregadas, configurações não secretas, cron e logs técnicos foram consultados. Grupos reais foram conferidos dentro do servidor sem reproduzir IDs. Não foram baixados dados pessoais ou expostos payloads individuais. A homologação da proteção comercial utilizou sessão autorizada do administrador geral; a configuração foi relida após gravação. Não se usou autenticação fictícia para afirmar ativação.

Não há processamento em segundo plano iniciado por este atendimento; nada adicional será ativado após o encerramento. Os itens bloqueados/pendentes acima continuam dependentes dos requisitos indicados. Este relatório registra **ativação parcial de proteção, não ativação geral de mensagens**.
