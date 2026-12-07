# Clube de Indicações — contrato financeiro necessário

## Objetivo e restrições

Solicitação para a equipe do EVO Connect API disponibilizar uma consulta somente leitura, exclusiva de Setúbal, sobre as estruturas financeiras já existentes. Este documento é uma proposta de requisitos, não documentação de um endpoint existente. Não especifica URL, segredo ou formato inventado como implementado. Não criar integração financeira paralela, duplicar bancos ou estruturas.

O CRM mantém o motor em simulação. Nenhum desconto, aprovação, cobrança, mensagem ou alteração contratual é permitido. A rotina mensal permanece sem agendamento até aprovação da direção.

## Arquitetura definida pela direção em 07/12/2026

Toda a operação do Clube permanece no EVO CRM, reutilizando seu banco de dados, tabelas, permissões e motor de benefícios existentes. A futura consulta financeira será direta entre o backend do EVO CRM e o EVO Connect API, mediante autorização específica. O EVO OS não é intermediário obrigatório. Caminho futuro informado na Fase 7: `/gateway/referral-finance` no EVO Connect API; o consumidor e as credenciais permanecem desconectados, sem assumir um formato externo de resposta como homologado.

As estruturas abaixo são evidências do diagnóstico anterior, não requisitos para replicação ou novas dependências. Esta definição não ativa chamadas, muda integrações existentes ou autoriza descontos/publicação.

## Estruturas encontradas anteriormente no código do EVO OS

- `abc_evo_members`: aluno por `unit_id` e `id_member`, filial, situação cadastral, evidência bruta e atualização.
- `abc_evo_contracts`: `id_member_membership`, `id_member`, plano, datas, status, `valor`, evidência bruta e coleta. O sincronizador preenche `valor` com `saleValue`: valor da venda não comprova mensalidade vigente.
- `evo_payment_rows`: identidade da importação, cliente, datas programada/efetivada, recebido/em aberto, situação, tipo e evidência bruta. Não possui vínculo normalizado completo com aluno, contrato e competência de serviço.
- `abc_evo_connections` e `abc_evo_sync_logs`: evidências de sincronização por conexão/recurso; sucesso global não comprova cobertura financeira integral.
- `abc_status_financeiro_fotos`: foto manual agregada; não comprova inadimplência individual.
- Recebíveis e vendas já são inspecionados em diagnósticos do sincronizador. Os diagnósticos não equivalem a um contrato financeiro persistido e homologado para o CRM.
- EVO Connect MCP consulta alunos e contratos, mas seu contrato atual não fornece consulta de recebíveis/pagamentos.

A existência das estruturas foi verificada no snapshot de código. As linhas reais e a cobertura de Setúbal no banco do EVO OS não foram consultadas: não há conexão de leitura desse banco disponível neste projeto. Não declarar valores ou preenchimento a partir do esquema.

## Contrato mínimo solicitado

### Identidade e escopo

1. Autorizar o chamador no servidor exclusivamente para Setúbal. O filtro enviado pelo CRM nunca concede acesso.
2. Identificar aluno pelo código ABC (`idMember`), sem vincular por nome/telefone.
3. Identificar contrato pelo código do contrato do aluno (`idMemberMembership`), diferente do código do plano (`idMembership`).
4. Informar unidade do aluno e unidade financeira do contrato/cobrança, deixando explícitos casos transferidos; rejeitar identidade ambígua.
5. Publicar versão do contrato, fonte, competência solicitada, geração, última sincronização bem-sucedida de cada recurso e cobertura completa/parcial/indisponível, com motivo.

### Contrato e mensalidade

- Contrato vigente, plano e período de vigência.
- Situação contratual explícita, com inadimplência, trancamento, cancelamento e reativação identificados separadamente e respectivos momentos de validade.
- Mensalidade contratual real da competência, moeda BRL, valor em centavos ou decimal com escala explícita, periodicidade e composição dos descontos existentes.
- Distinguir valor da venda, valor total do contrato, próxima cobrança e mensalidade vigente.
- Créditos, abatimentos, prorrata, renegociação, múltiplos contratos e alterações de plano devem ter evidência e tratamento explícito. Caso sem regra comprovada permanece inconclusivo.

### Pagamentos e competência de serviço

- Identificador imutável do pagamento/evento e da cobrança.
- Identidade oficial aluno → contrato → cobrança → pagamento, com fonte e critério verificáveis.
- Competência/período de serviço a que a cobrança corresponde, vencimento, efetivação e situação.
- Valor devido, recebido, estornado e saldo remanescente; moeda e arredondamento explícitos.
- Distinguir mensalidade integral efetivamente paga, pagamento parcial, parcela de cartão, antecipação e liquidação bancária/adquirente.
- Eventos de estorno/chargeback/cancelamento vinculados à cobrança original. Pagamento revertido não pode continuar contando.
- Quantidade de mensalidades integralmente pagas somente quando a cobertura histórica e a classificação do provedor forem completas e comprovadas. Não contar dois comprovantes ou duas parcelas como duas mensalidades.
- Se parcelas quitarem uma única mensalidade, o provedor deve comprovar a integralização dessa competência; o CRM não soma parcelas para inventar integralização.
- Receita recebida deve indicar período, natureza bruta/líquida e cobertura. Não usar líquido Stone como receita mensal contratual.

### Completude e retomada

- Paginação/cursor estável, sinal explícito de fim, período coberto e marcador incremental.
- Ausência de linha em leitura parcial nunca significa inexistência de contrato/pagamento ou inadimplência.
- Retomada não pula registros; repetição com a mesma identidade é idempotente; alteração/estorno gera nova evidência identificável.
- Sem resultado financeiro verificável, retornar dados nulos e motivo, não zero artificial.
- Prazo de validade da evidência financeira deve ser aprovado junto ao contrato. A preparação interna usa a política conservadora vigente de 48h, sem habilitar fontes novas.

## Critérios de homologação antes de conectar o consumidor

- Amostras autorizadas de Setúbal: ativo com dois meses integralmente pagos; carência de um pagamento; parcela de cartão; antecipação; liquidação; estorno; inadimplente; trancado; cancelado; reativado; transferência; múltiplos contratos e dado ausente.
- Comparar cada resultado com o registro original, demonstrando identificação, mensalidade e competência sem aproximação por nome/valor/data.
- Cobertura completa/parcial, paginação, indisponibilidade, revogação, isolamento e repetição/retomada.
- Revalidar competência atual sem herdar elegibilidade do mês anterior.
- Teto, inadimplência, trancamento, cancelamento, reativação e data de corte continuam pendentes da direção. Qualquer caso dependente de regra pendente bloqueia concessão.
- Só após contrato e evidências aprovados: adaptar o leitor existente, homologar em simulação e pedir autorização separada para rotina mensal. Não aplicar desconto real nesta fase.
