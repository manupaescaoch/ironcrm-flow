# EVO Intelligence — Fase 1: API `evochat-crm-indicadores`

API exclusiva, **somente leitura**, para o EVO Chat consultar indicadores comerciais do CRM e cruzar seus leads com os registros do CRM.
As APIs existentes (`painel-comercial`, `funil-comercial-resumo`, `evochat-inbound-lead`) **não foram alteradas nem reimplantadas**.

## 1. Acesso

| Item | Valor |
|---|---|
| Endereço | mesmo endereço base das funções do CRM, terminando em `/evochat-crm-indicadores` |
| Método | `POST` (JSON) |
| Autenticação | cabeçalho `x-evo-token` = secret `EVO_CHAT_CRM_TOKEN` (exclusivo do EVO Chat, comparação em tempo constante) |
| Chamada | sempre pelo servidor do EVO Chat, nunca pelo navegador |
| Limite | 30 requisições por minuto (por instância do servidor; melhor esforço) |
| Período máximo | 366 dias |
| Cruzamento | até 200 itens por requisição; até 20 candidatos por item |

Respostas de erro: `401 unauthorized` (sem chave / chave errada), `405` (método), `400 parametros_invalidos` ou `periodo_invalido`, `429 muitas_requisicoes` (com `Retry-After`), `503 acesso_nao_configurado`, `500 nao_foi_possivel_consultar` (sem detalhes internos).
Os logs técnicos registram só modo, unidade, recorte, quantidade de itens e duração — nunca telefones, IDs ou chaves.

## 2. Unidades (IDs oficiais)

| Chave | ID | Observação |
|---|---|---|
| `madalena` | `b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6` | |
| `boa_viagem` | `f3d048da-31d7-48df-b1f1-7e2a809c9a9a` | |
| `setubal` | `00000000-0000-0000-0000-000000000000` | ID zerado é o oficial e está mantido |
| `rede` | — | soma explícita das três unidades (inclui Setúbal) |

Os IDs são conferidos na tabela de unidades a cada chamada.

## 3. Modo `indicadores`

```json
{ "modo": "indicadores", "unidade": "setubal", "recorte": { "tipo": "mes_atual" } }
```

**Recortes** (sempre America/Recife):

| `recorte` | Período |
|---|---|
| `{"tipo":"dia"}` ou `{"tipo":"dia","data":"2026-11-17"}` | um dia (padrão: hoje) |
| `{"tipo":"ultimos_7_dias"}` | hoje e os 6 dias anteriores |
| `{"tipo":"ultimos_30_dias"}` | hoje e os 29 dias anteriores |
| `{"tipo":"mes_atual"}` | dia 1 do mês até hoje |
| `{"tipo":"personalizado","inicio":"2026-11-01","fim":"2026-11-17"}` | datas inclusivas, até 366 dias |

**Corte opcional** `"corte":"20:00"` (relatório diário das 20h): aplicado a cadastro de leads, registro de agendamentos e follow-ups do último dia, e à classificação de pendências (o que era pendente às 20h).
Limitação declarada na resposta: matrículas só têm data (sem horário), então entram completas; marcações de presença, cancelamento e reagendamento refletem o estado atual dos registros.

**Estrutura da resposta** (por unidade em `unidades.<chave>`, e em `rede` quando `unidade = "rede"`):

| Bloco | Conteúdo | Tipo |
|---|---|---|
| `fluxo_periodo.captacao` | leads cadastrados e por origem (lista oficial) | fluxo, `leads.created_at` |
| `fluxo_periodo.agendamentos_registrados` | experimentais registradas no período | fluxo, `interacoes.created_at` |
| `fluxo_periodo.experimentais` | agendadas para o período, comparecimentos registrados e confirmados, faltas confirmadas, marcações de falta sem evidência, cancelamentos, reagendamentos, pendentes, futuros, revisão e motivos | fluxo, data da aula |
| `fluxo_periodo.matriculas` | total; `com_experimental_verificavel`, `sem_experimental_registrada`, `vinculo_inconclusivo` e motivos | fluxo, `data_fechamento` |
| `fluxo_periodo.ticket_medio` | média, soma, com/sem valor | fluxo |
| `fluxo_periodo.followups_comerciais` | D+1/D+7/D+15/D+30 previstos, concluídos, pendentes, cancelados, por tipo | fluxo, `data_prevista` |
| `fotografia_atual` | alunos ativos (oficial da gestão + matriculados no CRM como referência), leads ativos, FUs atrasados | estado atual |
| `conversao_coorte` | leads do período com 30 dias de maturação: agendaram, compareceram, matricularam e taxas | coorte |
| `taxas_mesma_populacao` | taxa de comparecimento entre ciclos com resultado seguro | taxa |
| `qualidade` | cobertura de telefone, valor do plano, data de matrícula e desfecho; duplicidades; telefones em mais de uma unidade; registros sem correspondência; matrículas sem vínculo verificável; última atualização | qualidade |

Regras:
- **Indisponível = `null` + `motivo`**, nunca zero. Ex.: `faltas_confirmadas: {"valor": null, "motivo": "controle_de_presenca_sem_registros_no_periodo"}`.
- Fluxo não tem taxas. Taxas só aparecem na coorte e entre ciclos da mesma população.
- **Faltas confirmadas** exigem resposta "não compareceu" do controle de presença, vinculada à mesma interação, lead, unidade, data e hora (regra existente). "Não compareceu" sem evidência fica separado.
- **Matrícula com experimental verificável**: experimental do mesmo lead e unidade, com presença, não cancelada, até 30 dias antes da matrícula (ou no mesmo dia). Experimental antiga, sem presença, de outra unidade ou posterior → `vinculo_inconclusivo` com motivo.
- **Cancelamentos** = experimentais canceladas. Cancelamentos de plano estão fora desta fase.

Exemplo real (Setúbal, 01–17/11/2026):

```json
{
  "api": "evochat-crm-indicadores",
  "versao": "1",
  "modo": "indicadores",
  "gerado_em": "2026-11-18T15:00:00.000Z",
  "fuso_horario": "America/Recife",
  "periodo": {
    "tipo": "personalizado",
    "inicio": "2026-11-01",
    "fim": "2026-11-17",
    "fim_exclusivo": "2026-11-18",
    "inicio_ts": "2026-11-01T00:00:00-03:00",
    "fim_ts": "2026-11-18T00:00:00-03:00",
    "dias": 17,
    "corte": null,
    "referencia_ts": "2026-11-18T03:00:00.000Z"
  },
  "unidades": {
    "setubal": {
      "unidade": {
        "chave": "setubal",
        "id": "00000000-0000-0000-0000-000000000000",
        "nome": "EVO SETÚBAL"
      },
      "fluxo_periodo": {
        "captacao": {
          "leads_cadastrados": 72,
          "por_origem": {
            "WHATSAPP": 45,
            "VISITA PRESENCIAL": 14,
            "INSTAGRAM": 12,
            "NÃO INFORMADO": 1
          },
          "base_data": "leads.created_at"
        },
        "agendamentos_registrados": {
          "valor": 71,
          "base_data": "interacoes.created_at (agendou_experimental)"
        },
        "experimentais": {
          "base_data": "interacoes.data_experimental",
          "agendadas_para_o_periodo": 63,
          "comparecimentos_registrados": 29,
          "comparecimentos_confirmados": 28,
          "faltas_confirmadas": {
            "valor": 0
          },
          "marcacoes_de_falta_sem_evidencia": 34,
          "cancelamentos": 0,
          "cancelamentos_conclusivos": 0,
          "reagendamentos": 2,
          "pendentes_confirmacao": 0,
          "pendentes_sem_horario_verificavel": 0,
          "futuros_sem_resultado": 0,
          "revisao_necessaria": 35,
          "motivos_revisao": {
            "falta_pode_ser_valor_padrao": 32,
            "data_atual_do_lead_divergente": 1,
            "reagendamento_sem_ciclo_anterior_comprovado": 2
          },
          "ciclos_analisados": 63
        },
        "matriculas": {
          "base_data": "interacoes.data_fechamento",
          "total": 29,
          "com_experimental_verificavel": 8,
          "sem_experimental_registrada": 4,
          "vinculo_inconclusivo": 17,
          "motivos_vinculo_inconclusivo": {
            "experimental_sem_presenca_confirmada": 13,
            "experimental_fora_da_janela": 3,
            "experimental_posterior_a_matricula": 1
          }
        },
        "ticket_medio": {
          "valor": 530.74,
          "soma_valor_plano": 15391.5,
          "matriculas_com_valor": 29,
          "matriculas_sem_valor": 0
        },
        "followups_comerciais": {
          "base_data": "follow_ups.data_prevista",
          "tipos": "D+1, D+7, D+15, D+30",
          "previstos": 201,
          "concluidos": 151,
          "pendentes": 0,
          "cancelados": 50,
          "por_tipo": {
            "D+7": 38,
            "D+30": 93,
            "D+1": 29,
            "D+15": 41
          }
        }
      },
      "fotografia_atual": {
        "medido_em": "2026-11-18T15:00:00.000Z",
        "alunos_ativos": {
          "oficial": {
            "valor": 212,
            "fonte": "gestao_metas.alunos_ativos_manual",
            "atualizado_em": "2026-11-18T13:04:38.659778+00:00"
          },
          "leads_matriculados_ativos_no_crm": 192,
          "observacao": "O número oficial é o informado pela gestão. A contagem do CRM é referência e pode divergir (renovações, saídas não registradas)."
        },
        "leads_ativos": 463,
        "followups_comerciais_atrasados": 0
      },
      "conversao_coorte": {
        "criterio": "Leads cadastrados no período com pelo menos 30 dias; eventos da mesma unidade em até 30 dias do cadastro.",
        "leads_na_coorte": 0,
        "leads_fora_da_coorte_imaturos": 72,
        "agendaram": 0,
        "compareceram": 0,
        "matricularam": 0,
        "taxa_agendamento": {
          "valor": null,
          "motivo": "sem_leads_maduros"
        },
        "taxa_comparecimento_entre_agendados": {
          "valor": null,
          "motivo": "sem_agendamentos_na_coorte"
        },
        "taxa_matricula": {
          "valor": null,
          "motivo": "sem_leads_maduros"
        }
      },
      "taxas_mesma_populacao": {
        "taxa_comparecimento_conclusiva": {
          "valor": null,
          "motivo": "ciclos_em_revisao_no_periodo",
          "base": 28
        }
      },
      "qualidade": {
        "cobertura_telefone_normalizado": {
          "valor": 100,
          "com_telefone": 475,
          "total_leads": 475,
          "referencia": "fotografia_atual"
        },
        "cobertura_valor_plano": {
          "valor": 100,
          "com_valor": 29,
          "total": 29,
          "referencia": "matriculas_do_periodo"
        },
        "cobertura_data_matricula": {
          "matriculas_sem_data_historico": 6,
          "observacao": "Matrículas sem data não entram em nenhum período; contagem do histórico completo."
        },
        "cobertura_desfecho_experimentais": {
          "valor": 44.44,
          "com_desfecho_conclusivo": 28,
          "ciclos_passados": 63
        },
        "duplicidades_telefone_na_unidade": {
          "telefones": 0,
          "leads_envolvidos": 0,
          "telefones_com_mais_de_um_ativo": 0
        },
        "telefones_em_mais_de_uma_unidade": 67,
        "registros_sem_correspondencia": {
          "interacoes_sem_lead": 0,
          "leads_sem_telefone": 0
        },
        "matriculas_sem_vinculo_verificavel": 17,
        "ultima_atualizacao": {
          "lead": "2026-11-18T13:45:08.883207+00:00",
          "interacao": "2026-11-18T13:29:09.633016+00:00"
        }
      }
    }
  },
  "definicoes": "{...}",
  "limitacoes": [
    "Matrículas usam data_fechamento, que só tem data (sem horário).",
    "Marcações de presença, cancelamento e reagendamento refletem o estado atual dos registros, não uma trilha histórica imutável.",
    "Limite de requisições aplicado por instância do servidor (melhor esforço)."
  ]
}
```

## 4. Modo `cruzamento`

```json
{
  "modo": "cruzamento",
  "incluir_historico": true,
  "itens": [
    { "evochat_lead_id": "chat-123", "crm_lead_id": "1f0c…", "telefone": "+55 81 99999-0001", "unidade": "setubal" },
    { "evochat_lead_id": "chat-124", "telefone": "81 99999-0002", "unidade": "madalena" }
  ]
}
```

- `evochat_lead_id`: ID do lead **no EVO Chat** (só devolvido, nunca gravado).
- `crm_lead_id`: ID do lead **no CRM** (o mesmo devolvido por `evochat-inbound-lead` quando o lead é criado). É o identificador persistente; o telefone é correspondência auxiliar, normalizado pela regra do banco (`canonical_phone`).

**Status por item**

| Status | Significado | Pendente de validação |
|---|---|---|
| `confirmado_por_id` | ID do CRM existe; telefone e unidade, se enviados, conferem | não |
| `telefone_unico` | um único lead com o telefone na unidade informada | não |
| `conflito_id_telefone` / `conflito_id_unidade` / `conflito_id_telefone_unidade` | ID existe, mas telefone e/ou unidade divergem | sim |
| `id_crm_nao_encontrado` | ID enviado não existe | sim |
| `id_crm_nao_encontrado_telefone_encontrado` | ID não existe, mas o telefone tem leads | sim |
| `telefone_multiplo` | mais de um lead com o telefone; todos devolvidos, com **sugestão** (ativo mais recente) | sim |
| `outra_unidade` | telefone só existe em outra unidade | sim |
| `sem_correspondencia` | nada encontrado | sim |
| `dados_insuficientes` | sem ID e sem telefone válido | sim |

`crm_lead_id_confirmado` só vem preenchido quando não há pendência. A sugestão **não** atribui matrícula a ninguém.

**Histórico de cada candidato** (sem nome, telefone, e-mail ou observações): `crm_lead_id`, `criado_em`, `origem`, `status_funil`, `ativo`, `matriculado_atualmente`, `unidade_captacao`, `motivo_perda` (categoria segura), `data_perda`, `experimentais[]` (`interacao_id`, `agendamento_registrado_em`, `data_experimental`, `hora_experimental`, `unidade`, `estado`, `motivo_revisao`, `comparecimento_registrado`, `comparecimento_confirmado`, `falta_confirmada`, `falta_sem_evidencia`, `cancelado`, `reagendou`, `data_reagendamento`, `pendente_confirmacao`), `matriculas[]` (`interacao_id`, `data_matricula`, `unidade`, `valor_plano`, `plano`, `classificacao`, `motivo_classificacao`, `experimental_vinculada_id`) e `followups_comerciais` (totais e etapas).

Exemplo de item (IDs fictícios):

```json
{
  "indice": 0, "evochat_lead_id": "chat-124", "crm_lead_id_informado": null, "unidade_informada": "madalena",
  "status": "telefone_multiplo", "pendente_validacao": true, "crm_lead_id_confirmado": null,
  "sugestao_crm_lead_id": "11111111-1111-1111-1111-111111111111",
  "observacao_sugestao": "Somente sugestão (ativo mais recente na unidade). Nenhuma matrícula é atribuída automaticamente.",
  "avisos": [],
  "candidatos": [
    { "crm_lead_id": "11111111-1111-1111-1111-111111111111", "correspondencia": { "por_id": false, "por_telefone": true },
      "na_unidade_informada": true, "sugerido": true,
      "historico": { "criado_em": "2026-10-01T12:00:00+00:00", "origem": "WHATSAPP", "status_funil": "convertido",
        "unidade_captacao": { "chave": "madalena", "id": "b4df0ba8-…" },
        "experimentais": [ { "interacao_id": "…", "data_experimental": "2026-10-05", "hora_experimental": "09:00", "estado": "comparecimentos_conclusivos", "comparecimento_confirmado": true, "falta_confirmada": false, "pendente_confirmacao": false } ],
        "matriculas": [ { "interacao_id": "…", "data_matricula": "2026-10-06", "valor_plano": 599, "classificacao": "com_experimental_verificavel" } ],
        "followups_comerciais": { "total": 4, "concluidos": 4, "pendentes": 0, "atrasados": 0 } } },
    { "crm_lead_id": "22222222-2222-2222-2222-222222222222", "correspondencia": { "por_id": false, "por_telefone": true },
      "na_unidade_informada": true, "sugerido": false, "historico": { "…": "…" } }
  ]
}
```

## 5. Testes e validação

**Automáticos:** 28 testes novos + 58 testes existentes do resumo comercial = **86 aprovados, 0 falhas**.
- Paridade: as regras de presença copiadas para `_shared/comercialRegras.ts` deram resultado idêntico ao resumo comercial em 300 cenários aleatórios.
- Recortes (dia, 7/30 dias, mês atual, personalizado, corte 20h, limites), telefone, 3 classes de matrícula, `null` com motivo, falta sem evidência, ticket, duplicidades, rede com Setúbal, 9 status do cruzamento, ausência de dados pessoais, limite de requisições, 401/405/400/429/503.

**Dados reais (somente leitura):** a função completa rodou localmente com os dados reais e foi comparada, campo a campo, com consultas SQL independentes. Foram 19 indicadores × 3 unidades × outubro e novembro, com **0 divergências**.

| 01–17/11 | Madalena | Boa Viagem | Setúbal | Rede |
|---|---|---|---|---|
| Leads cadastrados | 23 | 20 | 72 | 115 |
| Agendamentos registrados | 19 | 14 | 71 | 104 |
| Experimentais no período | 22 | 14 | 63 | 99 |
| Comparecimentos confirmados | 12 | 1 | 28 | 41 |
| Faltas confirmadas | null (sem controle) | null (sem controle) | 0 | 0 |
| Matrículas (verificável / sem exp. / inconclusiva) | 10 (6/2/2) | 3 (1/1/1) | 29 (8/4/17) | 42 (15/7/20) |
| Ticket médio | R$ 603,99 | R$ 491,66 | R$ 530,74 | R$ 545,39 |
| FU comerciais previstos / concluídos | 86 / 61 | 31 / 18 | 201 / 151 | 318 / 230 |

Também conferido:
- A rede é igual à soma das unidades.
- Setúbal sozinha é igual a Setúbal dentro da rede.
- O corte das 20h de 17/11 reduziu Setúbal de 9 para 7 leads e de 8 para 7 agendamentos.
- Os recortes de 7 dias, 30 dias, mês atual e 1 ano responderam corretamente. O de 1 ano levou cerca de 15 s localmente.
- No cruzamento com leads reais, os casos duplicado, outra unidade, único, EVO Chat, ID com unidade errada, inexistente e sem dados deram os status esperados. Nenhum telefone, nome ou e-mail voltou na resposta.

**No ar:**
- Chave ausente → 401.
- Chave errada → 401.
- `painel-comercial`, `funil-comercial-resumo` e `evochat-inbound-lead` continuam respondendo 401 sem chave.

## 6. Diferenças encontradas nos indicadores

1. **Consolidado do `painel-comercial` não inclui Setúbal.** Ele soma só Madalena e Boa Viagem. Na nova API, a `rede` soma as três unidades. O painel não foi alterado.
2. **Contagem por dia no `painel-comercial`.** O painel conta leads pelo dia em UTC e só os ativos. A nova API usa o horário de Recife e conta todos os cadastrados. Em Setúbal, de 01 a 17/11, o painel dá 70 e a nova API dá 72.
3. **Data da experimental gravada à meia-noite UTC.** A data atual do lead é gravada assim e, lida no horário de Recife, cai no dia anterior. Com isso, a regra de presença do resumo marca "data divergente" sem haver divergência. A nova API lê essa data como data (opção explícita, testada), e o resumo antigo continua como está. Efeito em novembro, na rede: antes eram 98 de 99 ciclos em revisão e 1 confirmado; agora são 58 em revisão e 41 confirmados. A revisão que resta vem principalmente de "não compareceu" sem evidência (51).
4. **Matrículas vinculadas.** No diagnóstico, qualquer experimental do lead contava como vínculo. Com a regra de evidência, no último ano:

   | Unidade | Verificáveis | Sem experimental | Inconclusivas |
   |---|---|---|---|
   | Madalena | 266 | 102 | 68 |
   | Boa Viagem | 150 | 47 | 47 |
   | Setúbal | 50 | 71 | 59 |

5. **Faltas confirmadas.** Madalena e Boa Viagem não têm controle de presença, então o valor vem `null`. Setúbal tem controle desde 02/11 e, até agora, 0 faltas confirmadas.
6. **Alunos ativos.** O número oficial da gestão é diferente dos matriculados ativos no CRM:

   | Unidade | Oficial da gestão | Matriculados ativos no CRM |
   |---|---|---|
   | Madalena | 302 | 426 |
   | Boa Viagem | 199 | 392 |
   | Setúbal | 212 | 192 |

   A API devolve os dois números.
7. **Ticket médio de Boa Viagem.** As 185 matrículas sem valor são antigas. No último ano são 23, e em outubro e novembro nenhuma.
8. **Qualidade dos telefones.**
   - Boa Viagem tem 78,89% dos leads com telefone normalizado.
   - Há telefones repetidos dentro da mesma unidade: 34 na Madalena e 13 em Boa Viagem. Nenhum deles tem mais de um lead ativo.
   - 98 telefones aparecem em mais de uma unidade.

## 7. Implantação e pendências

- **Implantada:** somente a função nova `evochat-crm-indicadores`. Nada foi publicado no site.
- **Não alterado:** telas, banco, automações, FU, WhatsApp, Telegram e as três funções existentes.
- **Pendente:** configurar no EVO Chat a mesma chave `EVO_CHAT_CRM_TOKEN` criada no CRM. Uma chamada real com essa chave ainda não foi feita, porque o valor da chave não é visível.

## Registro das chamadas (19/11/2026)

Cada chamada fica registrada na tabela `integracao_requisicoes` (integração `evochat-crm-indicadores`): horário, identificador único, se o cabeçalho `x-evo-token` veio (nunca o valor), resultado da autenticação (`autorizada`, `recusada`, `nao_configurada`, `nao_avaliada`), modo (`indicadores`, `cruzamento`, `outro` ou vazio), código HTTP, motivo (`sem_chave`, `chave_incorreta`, `acesso_nao_configurado`, `metodo_nao_permitido`, `limite_excedido`, `json_invalido`, `parametros_invalidos`, `periodo_invalido`, `erro_interno`, `preflight`) e tempo de processamento em ms.
Só administradores leem; só o servidor grava; registros com mais de 90 dias são apagados todo dia às 03h15 de Recife. A gravação acontece depois da resposta: falhar ao gravar não muda a resposta nem a autenticação.
