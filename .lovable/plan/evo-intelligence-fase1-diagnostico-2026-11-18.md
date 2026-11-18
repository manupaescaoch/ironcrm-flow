# Fase 1 | EVO Intelligence — Integração CRM → EVO Chat

## 1. Diagnóstico

**IDs reais das unidades (tabela `unidades`)**
| Unidade | ID | Situação |
|---|---|---|
| Madalena | b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6 | ok |
| Boa Viagem | f3d048da-31d7-48df-b1f1-7e2a809c9a9a | ok |
| Setúbal | 00000000-0000-0000-0000-000000000000 | ID "provisório", slug `nao-definida` |

**Setúbal.** O ID zerado é o ID real em uso: 475 leads, 727 interações e 1.621 FUs gravados nele. 48 tabelas fazem referência a `unidades` e 10 arquivos do sistema têm esse ID fixo, além de backups. Trocar o ID agora quebraria vínculos, histórico e restauração. A proposta é manter o ID e tratar o zerado como oficial e intencional. Só o slug `nao-definida` fica como pendência opcional, sem uso no código.

**Consolidado do `painel-comercial`.** Hoje ele soma **só Madalena + Boa Viagem**, e Setúbal fica de fora. Também conta os leads pelo dia em UTC, não no horário de Recife: um lead criado depois das 21h entra no dia seguinte. Os consumidores atuais dependem desse formato, então nada disso muda nesse endpoint.

**`funil-comercial-resumo`.** Não filtra por unidade e só aceita `inicio`/`fim`; qualquer outro campo responde 400. As regras de presença (falta só com evidência) estão em `operacionais.ts`.

**`evochat-inbound-lead`.** Cria o lead e a experimental e devolve `lead_id`. Não guarda nenhum identificador do próprio EVO Chat. Só 6 leads vieram por ele (4 BV, 2 Madalena), então o cruzamento vai depender principalmente do telefone.

**Qualidade dos dados (dados reais, hoje)**
| | Madalena | Boa Viagem | Setúbal |
|---|---|---|---|
| Leads (ativos) | 1.290 (1.175) | 886 (847) | 475 (463) |
| Leads sem telefone normalizado | 5 | **187** | 0 |
| Telefones repetidos na unidade (leads) | 34 (91), todos com só 1 ativo | 13 (33), idem | 0 |
| Matrículas | 452 | 407 | 188 |
| — diretas (lead sem experimental) | 115 | 209 | 74 |
| — vinculadas a experimental | 337 | 198 | 114 |
| Matrículas sem valor do plano | 2 | **185** | 3 |
| Matrículas sem data | 1 | 1 | 6 |
| Experimentais / compareceram | 1.071 / 667 | 637 / 374 | 390 / 163 |
| "Não compareceu" sem evidência (passado) | 382 | 256 | 212 |
| Faltas confirmadas pelo Telegram | 0 | 0 | 0 (controle só desde 02/11) |
| Alunos ativos: meta manual × leads matriculados | 302 × 426 | 199 × 392 | 212 × 192 |

98 telefones aparecem em mais de uma unidade (199 leads). Pela regra atual, não são duplicidade: são pessoas diferentes por unidade.

## 2. Proposta

**Nova função somente leitura `evochat-crm-indicadores`.** As três funções atuais não mudam de comportamento.

- **Acesso:** chave própria `EVO_CHAT_CRM_TOKEN` no cabeçalho `x-evo-token`, comparada em tempo constante. Sem a chave, a resposta é 401. A chave administrativa fica só no servidor. Trocar a chave do EVO Chat não derruba Comercial, Financeiro nem EVO OS.
- **Unidades:** `madalena`, `boa_viagem`, `setubal` ou `rede` (as três). O consolidado da rede é explícito e inclui Setúbal. Os IDs são conferidos contra a tabela `unidades` a cada chamada.
- **Período:** datas no horário de Recife, até 366 dias.

**Modo `indicadores`**, com cada indicador declarando a data em que se baseia:
- **Captação e origem:** data de criação do lead. Origem normalizada na lista oficial.
- **Agendamentos criados:** data em que a experimental foi registrada (`interacoes.created_at`).
- **Experimentais, comparecimentos, cancelamentos e reagendamentos:** data da aula.
- **Faltas confirmadas:** somente com evidência de presença, reaproveitando a regra atual. "Não compareceu" sem evidência vai para "sem confirmação", nunca para falta.
- **Matrículas:** data da matrícula, separadas em vinculadas a experimental e diretas.
- **Ticket médio:** só matrículas com valor, informando quantas ficaram sem valor.
- **Alunos ativos:** valor oficial da meta manual, como no painel atual, e contagem de matriculados ativos como referência, com a diferença.
- **Follow-ups:** previstos no período, concluídos e pendentes, mais os atrasados no momento.
- **Qualidade:** duplicidades, telefones ausentes, matrículas sem data ou valor.

**Modo `cruzamento`.** O EVO Chat envia até 500 itens com `lead_id` (quando tiver) e telefone. Cada item volta com um status:
- `confirmado_por_id`: o `lead_id` existe na unidade.
- `conflito_id_telefone`: o `lead_id` existe, mas o telefone não bate.
- `telefone_unico`: um só lead com esse telefone na unidade.
- `telefone_multiplo`: mais de um lead com o telefone; volta o mais recente ativo e a lista de IDs.
- `outra_unidade`: o telefone só existe em outra unidade.
- `sem_correspondencia`: nada encontrado.

Para cada lead encontrado, volta o `lead_id`, a unidade, a situação no funil, as datas da experimental e da matrícula e se a matrícula foi direta. Nome e telefone não voltam. O telefone é normalizado pela mesma regra do banco (`canonical_phone`) usada na trava de duplicidade.

**Reaproveitamento.** As regras puras do `funil-comercial-resumo` (presença, datas de Recife) vão para `_shared/` e o arquivo antigo passa a reexportá-las. Isso exige reimplantar o `funil-comercial-resumo`, mas só depois que os testes atuais passarem e a resposta antes/depois for idêntica.

## 3. Arquivos envolvidos
- Novo: `supabase/functions/evochat-crm-indicadores/index.ts`, `indicadores.ts`, `cruzamento.ts` e testes.
- Novo: `supabase/functions/_shared/comercialRegras.ts` (regras movidas, sem mudança).
- Ajuste mínimo: `funil-comercial-resumo/regras.ts` e `operacionais.ts`, que viram reexportação.
- Sem alteração: `painel-comercial`, `evochat-inbound-lead`, automações, FU, Telegram, telas.
- Sem alteração no banco (sem migração).

## 4. Riscos e cuidados
- **Divergência entre bases de data:** cada número diz qual data usa. Os totais podem diferir do painel atual, que conta em UTC e deixa Setúbal fora do consolidado. Isso vai documentado na resposta.
- **Ticket médio de Boa Viagem:** pouco confiável, porque 185 das 407 matrículas não têm valor. Ele sai com a cobertura.
- **Faltas:** quase não há evidência histórica. O número de faltas confirmadas vai ser baixo até o controle por Telegram acumular dados.
- **Telefones:** a regra do `painel-comercial` (modo `contratos`) remove o 9º dígito, e a do banco adiciona. O cruzamento novo usa a do banco, e o modo `contratos` continua igual.
- **Desempenho:** leitura paginada com contagens no servidor; testes com o período máximo.
- **Reimplantação do resumo:** é o único ponto que toca algo existente. Se a comparação antes/depois divergir, ele não é reimplantado e as regras ficam duplicadas.

## 5. Testes
- Unitários, com dados fictícios:
  - base de data de cada indicador;
  - matrícula direta × vinculada;
  - falta só com evidência;
  - os 6 status do cruzamento;
  - duplicidade dentro e fora da unidade;
  - consolidado da rede com as 3 unidades;
  - validação do período e do corpo do pedido.
- Compatibilidade: todos os testes atuais do `funil-comercial-resumo`, e as respostas antes/depois idênticas para outubro e novembro.
- Segurança, no ar: sem chave → 401; chave errada → 401; método errado → 405; corpo inválido → 400.
- Dados reais, por unidade: cada indicador conferido com uma consulta SQL independente (somente leitura) para Madalena, Boa Viagem e Setúbal, em outubro e em novembro.
- Nenhuma gravação, nenhuma mensagem e nenhuma publicação do site.

## 6. Pendências para você decidir
- **Cancelamentos:** confirmar se o indicador é de experimental cancelada ou de cancelamento de plano.
- **Chave nova:** depois da implantação, você cria a chave `EVO_CHAT_CRM_TOKEN` pelo campo seguro e cola a mesma no EVO Chat.
- **Identificador do EVO Chat (opcional, fase seguinte):** guardar o ID do próprio EVO Chat no CRM exige mudar o `evochat-inbound-lead` e o banco, por isso fica fora desta fase. O EVO Chat deve guardar o `lead_id` que já recebe hoje.
