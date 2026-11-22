# FU Renovação — preparação na prévia

## Entrega

- Seis etapas e mensagens do documento: D-30 coordenador; D-15/D-7/D-1 recepção; D-3/D+1 gerente.
- Régua visível na aba Renovações nas três unidades, com cinco etapas pausadas e D+1 bloqueado. Mensagens propostas expansíveis; nenhuma contagem fictícia nem tarefa real apresentada como existente.
- Planejador puro compartilhado em `supabase/functions/_shared/fuRenovacao.ts`: identifica candidatos fictícios por contrato/unidade/etapa, com motivos de bloqueio e propostas de criação, recálculo ou suspensão. Ele não grava nem envia. Nenhum handler ativo importa o planejador.
- Sem integração, endpoint, tabela, migração, cron, credencial ou configuração hospedada novos. Nenhuma implantação ou publicação.

## Grupos conferidos somente por leitura

| Unidade | D-30 | D-15/D-7/D-1 | D-3/D+1 |
|---|---|---|---|
| Setúbal | COORDENADORES | COMERCIAL | GERÊNCIA |
| Boa Viagem | COORDENADORES | COMERCIAL | GERÊNCIA |
| Madalena | COORDENADORES | COMERCIAL | GERÊNCIA |

Há exatamente um grupo conectado, com destino preenchido, por tipo e unidade. Recepção reutiliza COMERCIAL conforme os FU Matriculados existentes; não foi criado grupo de Recepção. Conferência cadastral não comprova entrega Telegram: não houve envio de teste. Roteamento do Comercial/Z-API e outras famílias seguem intactos.

## Regras preparadas e validadas

Os dias são deslocamentos de calendário relativos ao vencimento oficial, não 30/15/7 dias úteis. A data oficial é preservada e apenas o aviso passa ao próximo dia útil permitido, conforme a regra permanente de fins de semana/feriados e janela Recife 08h–17h59. D-1 mantém o texto fornecido; eventual aviso deslocado requer revisão antes da ativação para não prometer “amanhã” fora do dia correto.

O planejador exige identificação de contrato e aluno atestada, vencimento comprovado, cobertura completa referenciada no dia, ausência de renovação explícita, unidade oficial e autorização atestada. Nenhum desses atributos é inferido de nome, telefone, tempo de resposta ou desaparecimento da lista. Dados apresentados pela aba não alimentam decisões de execução.

Renovação/cancelamento confirmado propõe suspensão das pendentes, mantendo concluídas e contatos confirmados. Recálculo só de pendente futura, com nova data também futura e prova de vencimento. Tarefas existentes não são recriadas; aviso entregue ou incerto não é reenviado. Histórico não é alterado. Não são recuperadas etapas anteriores à ativação, inclusive quando seu aviso caiu na segunda seguinte.

## Validação executada

- `bun test src/lib/fuRenovacao.bun.test.ts src/lib/acompanhamentoCincoAbas.bun.test.ts`: **38 testes aprovados, 142 asserções** (28 novos de renovação e 10 regressões da leitura).
- As seis etapas foram simuladas na sua data correta, incluindo D+1 com evidência fictícia explícita. Sem essa evidência, D+1 foi bloqueado.
- Chromium com sessão legítima e respostas OS interceptadas: três unidades, seis etapas/status, abertura das mensagens, troca de abas, 1280×1800, 390×844 e 1718×580; sem erros JavaScript ou overflow horizontal. Nenhuma chamada real ao OS, envio ou gravação de teste.
- Compilação automática e lint direcionado aprovados. Screenshots de teste ficam em `/tmp/browser/renovacao`, não são documentação de produção.

## Impedimentos reais para ativar

1. O DTO direto v2 atual não prova que `registro_uid` é a identidade imutável oficial do contrato; faltam vínculo contrato/aluno CRM, telefone confiável e responsável único da unidade.
2. Não há confirmação explícita atual de renovação/sucessor nem de contrato vencido sem renovação. **D+1 real permanece desligado**, mesmo que a simulação aceite prova fictícia.
3. Referência da fonte e cobertura integral/revisão do vencimento precisam de contrato oficial comprovado; paginação e resposta HTTP bem-sucedida não bastam.
4. Persistência de identidade de renovação nas tarefas existentes, reserva concorrente atômica, suspensão/recálculo auditados e releitura antes de enviar ainda não estão conectados. Simulação não certifica esses mecanismos hospedados nem permissões reais por perfil.
5. Depois da cobertura comprovada, a execução deve adaptar o agendamento, tarefas, webhook e auditoria existentes, sem criar integração paralela. Revalidar grupo exato e autorização no servidor; sem fallback WhatsApp.
6. Implantação/ativação dependem de autorização específica. A prévia só contém configuração visual e regras isoladas; não representa automação operacional concluída.

Não há tarefas retroativas, mensagens reais, alterações financeiras ou publicação nesta entrega.