# EVO OS → EVO CRM 2.0 — Contrato de leitura de Acompanhamento de Alunos

**Versão documental:** 2.0, 21/11/2026. Revisão focada na prioridade ABC EVO Connect API. **Estado:** preparação, não ativação.

Este documento descreve leitores existentes e o DTO de composição necessário ao CRM. Não cria uma API nova nem afirma que o CRM já está autorizado a consultar o OS. Nenhuma credencial, registro pessoal real, migração, integração ou publicação foi criada/alterada nesta auditoria.

## 1. Conclusão executiva

- Há dados locais suficientes para compor parcialmente as nove abas, mas **não existe um endpoint externo único que entregue a página completa**.
- **Prioridade ABC EVO Connect API:** reutilizar o transporte já configurado E0 para os recursos cuja cobertura, identidade e autorização forem comprovadas. O adaptador atual é de agenda/prévia de Setúbal, não uma API universal de alunos. Para os demais recursos, reutilizar E1–E5 já existentes, sem duplicar a integração ABC. Qualquer composição no CRM depende de autenticação autorizada e homologada.
- Leitura de treinos/avaliações (`acao=acompanhamento`) e RPC de aniversários foram exercitadas com uma sessão normal autorizada do OS: **HTTP 200 nas três unidades**. Isso comprova os leitores do OS, **não** a autenticação de um token emitido pelo CRM.
- Não utilizar credenciais ABC no CRM, chave de indicações, credencial administrativa compartilhada ou token copiado de sessão do navegador.
- Lacunas principais: autenticação CRM→OS, catálogo completo da API remota Connect, cobertura Connect de Boa Viagem/Madalena, IDs nominais estáveis no preview, contratos vencidos status 3, treinos legados, IDs de professores e respostas/filas individuais. Há agenda/ocupação **potencialmente aproveitáveis de Setúbal via E0**, mas ainda não homologadas para este contrato.

## 2. Cobertura real observada

Evidências da auditoria v1 realizada em 21/11/2026, preservadas como referência datada; não representam uma nova consulta nesta revisão. Documentação contém apenas agregados. A cobertura abaixo é da integração ABC local E1–E3, **não** da API remota EVO Connect.

| Unidade | Ativos oficiais | Cadastro local vinculado | Nascimento válido | Telefone válido pela regra atual | Registros de treinos na foto | Registros de avaliações na foto |
|---|---:|---:|---:|---:|---:|---:|
| Setúbal | 222 | 222 | 221 | 220 | 217 | 0 |
| Boa Viagem | 187 | 187 | 187 | 170 | 296 | 0 |
| Madalena | 297 | 297 | 297 | 295 | 388 | 0 |
| Subtotal das três | 706 | 706 | 705 | 685 | 901 | 0 |

Os 901 registros técnicos **não** são 901 alunos ativos: as regras existentes cruzam registros com a base oficial ativa e selecionam a prescrição/avaliação pertinente. Fotos de avaliações retornam `status=ok` e zero registros; isto não comprova inexistência histórica de avaliações.

Todos os 706 cadastros ativos têm nascimento com aparência ISO e telefone preenchido; a validação efetiva encontrou **1 nascimento inválido/futuro e 21 telefones inválidos**. Presença de campo não equivale a dado válido.

Santa Cruz/Aflitos: sem conexão/cobertura ABC local comprovada nesta consulta; não interpretar contagem zero armazenada como base ativa zero. Rede deve manter cobertura por unidade e subtotal identificado, sem excluir unidades autorizadas silenciosamente.

Últimas leituras completas de ativos/cadastros/contratos/acessos e fotos técnicas: Setúbal aproximadamente **02:00**, Boa Viagem **02:20**, Madalena **02:40**, horário Recife, em 21/11. Filial esperada/confirmada coincidem nas três; `blocked=false`, `last_status=ok`. O campo local `enabled=false` foi observado nas três conexões: não foi alterado e, isoladamente, não prova que o agendador esteja desligado; tampouco garante execução futura.

## 3. Inventário de leitores existentes

`OS_READ_BASE` abaixo é a base privada/configurada de transporte do backend do OS, **não** um endereço novo em `evo-os.app`. A equipe deve obter a configuração pública de transporte pelo mecanismo de conexão aprovado, sem incluir valores neste documento. Não concatenar essas rotas ao domínio da aplicação presumindo que há proxy configurado.

### E0. ABC EVO Connect API — prioridade de reutilização, alcance comprovado do adaptador

**Endpoint existente no OS:** `POST {OS_READ_BASE}/functions/v1/evo-connect`.

**Contrato de entrada implantado:**

```json
{"action":"agenda","date":"YYYY-MM-DD"}
```

- `action`: `status`, `agenda` ou `briefings`; ausência usa `status`. Ações diferentes recebem 400. Apenas POST/OPTIONS; outros métodos recebem 405.
- `date`: opcional. O handler verifica somente o formato numérico ISO, não a validade do calendário. Valor fora do formato é omitido, podendo resultar na data padrão remota. O consumidor seguro deve validar calendário e recusar divergência de data, nunca substituir silenciosamente por hoje.
- **As três ações acionam a mesma operação remota `preview`**, por POST HTTPS; não correspondem a três endpoints ABC independentes. Não fazer três leituras para alimentar os três blocos da mesma data.
- Destino e credencial diagnóstica são resolvidos no servidor do OS. O transporte remoto utiliza `x-evo-diagnostic-key` e, quando configurada, autenticação publicável de gateway em `Authorization`/`apikey`. Esses cabeçalhos não são credenciais de usuário do CRM e não devem ser fornecidos ao CRM/navegador.
- Nomes dos três parâmetros remotos necessários foram encontrados na configuração hospedada, sem leitura de valores. Isso comprova **presença da configuração**, não validade das credenciais, conectividade, cobertura ou autenticação do consumidor CRM.
- O inventário de conexões acessíveis não identificou uma conexão padrão ABC EVO Connect utilizável pelo gateway; o adaptador existente utiliza sua própria configuração server-side. Nenhuma conexão foi criada, ligada ou duplicada. O catálogo consultado tampouco comprovou o catálogo integral da API remota; não se presume ausência de outros endpoints fora do adaptador auditado.

**Autenticação e unidade implantadas:**

1. Bearer reconhecido pela autenticação do OS, validado com `auth.getUser()`; sem usuário válido: 401.
2. Perfil `status=ativo` e administrador, ou gerente ativo cujo vínculo de unidade tenha slug `setubal`; negação: 403. O endpoint é envolvido pela barreira compartilhada do Agente Instinct.
3. Integração explicitamente Setúbal, filial esperada **3**. Não recebe um `unit_id` operacional nem seleciona Boa Viagem/Madalena pelo seletor global. Um administrador com outra unidade selecionada pode continuar recebendo Setúbal.
4. Portanto, **não usar E0 como leitor multiunidade** nem atribuir sua resposta à unidade pedida pelo CRM. O DTO deve declarar o UUID OS de Setúbal pelo catálogo autorizado e exigir prova da filial retornada. A implementação atual não valida explicitamente a filial do payload remoto antes de devolvê-lo.
5. Não presumir que direitos comerciais do CRM, JWT do CRM ou chave de indicações satisfaçam essas condições; delegação e interseção de permissões permanecem bloqueios da seção 8.

**Resposta externa do adaptador existente:**

- Sucesso: `state=connected`, `checkedAt` (timestamp da consulta) e `data` (payload remoto sem DTO validado).
- Configuração ausente: HTTP 200, `state=awaiting_connection` e nomes faltantes.
- Falha remota: em geral HTTP 200, `state=error`, `httpStatus`, `remoteCode` truncado e/ou `reason`; 20 segundos de timeout; nenhuma repetição implementada.
- `connected` não garante integralidade dos recursos. `checkedAt` **não** é a data da última atualização ABC, nem garante que a agenda seja da data solicitada.
- Não encaminhar `data` irrestrito, mensagens de briefing, listas nominais sem escopo/identidade ou `remoteCode` textual ao CRM. O repasse deve usar whitelist e motivos sanitizados; CORS não substitui autorização.

**Campos reconhecidos pelo leitor atual — compatibilidade do parser, não schema remoto homologado:**

| Recurso | Campos conhecidos | Limite para o CRM |
|---|---|---|
| Agenda | `sessions` (aliases `schedule/slots`); `sessionId/id/idActivitySession`, `date`, `startTime/start/inicio`, fim, atividade, `capacity`, `occupation/occupied/booked`, `available`, `briefingTime` | Sessão somente com ID-fonte estável e unidade/data comprovadas; o índice de array utilizado como fallback visual **não** é identificador válido |
| Próxima prévia | `briefingPreview.sessionId,time,enrollmentCount,scheduleOccupation,statusGroups` | Lista nominal disponível apenas para a sessão da prévia, não para todas as sessões/alunos; não prova cobertura da base ativa |
| Pessoa nominal | Nome, status textual, flag de experimental e alerta | O DTO visual descarta IDs; não comprova `abc_member_id`, matrícula, nascimento ou telefone. Texto/heurística de status não substituem ativo oficial |
| Histórico de briefing | `briefingHistory[].status,total`; `messagesSent` | Não é histórico de presença, renovação ou contato anual de aniversário; excluído do repasse padrão |

Paginação, rate limit remoto, total de sessões, horário de coleta ABC e catálogo completo remoto **não foram comprovados**. O adaptador retorna uma resposta integral sem cursor ou filtro por intervalo; cache da tela: 60 segundos, sem polling configurado. Cada refetch chama o remoto, diferentemente dos leitores locais E1–E5. Os horários 02:00/02:20/02:40 do ABC local **não** são SLA de atualização do Connect.

**Regras de preparação do DTO E0:**

- `source=abc_evo_connect`, `unit_id` validado, `session_uid=unit_id+':'+session_id`; ID ausente torna o vínculo indisponível. Não criar aluno/matrícula/professor por nome ou índice.
- Uma resposta sem array comprovado de sessões não é uma agenda vazia coberta; zero exige cobertura confirmada. Não tratar lista nominal parcial como total de reservas; não inferir no-show por nomes ausentes.
- Reservas/ocupação por sessão são distintas de entradas físicas E3 e da capacidade simultânea da unidade; somar capacidades de horários não fornece capacidade da academia. Nenhuma fórmula vigente será alterada por este contrato.
- `source_updated_at=null` e freshness desconhecido enquanto o remoto não fornecer referência validada; `checked_at` pode ser separado. Divergência da data/filial ou falta de prova de integralidade impede indicador completo.
- Chamadas `send`, `auto_dispatch`, `nominal_send` e demais ações não previstas ficam fora do contrato. O código local envia apenas `preview`; **efeitos internos desse POST remoto não foram auditados**. Não o invocamos nesta revisão para garantir que a auditoria documental não altere o serviço remoto.

**Decisão:** reutilizar E0 primeiro para agenda/prévia de Setúbal depois de comprovar pureza de leitura, schema, escopo, IDs e cobertura. Não afirmar que E0 já abastece as nove abas. Confirmar documentação/OpenAPI ou inventário autenticado **somente leitura** da API remota, em etapa autorizada, antes de criar qualquer endpoint/conector adicional. Demais leitores abaixo já existem e permanecem alternativas de reutilização, não novas integrações.

### E1. Treinos e avaliações — existente, leitura local

`POST {OS_READ_BASE}/functions/v1/abcevo-sync`

Corpo: `acao` exatamente `acompanhamento`, `unit_ids` array de IDs OS autorizados, sem duplicatas.

- Autenticação: bearer aceito pela autenticação do OS. O handler confirma usuário, papel e perfil; `has_role` implantada também exige usuário ativo. Permite administrador ativo ou gerente ativo restrito à própria unidade. Há barreira específica que nega o Agente Instinct.
- Máximo implementado: **10 IDs**; entradas extras são truncadas no handler, portanto o adaptador deve rejeitar excesso antes da chamada, não depender dessa truncagem.
- Resposta: `unidades[]`, cada item com `unit_id`, `updated_at`, `ultima_tentativa_em`, `ultimo_erro`, `assessments` e `workouts`. Cada recurso inclui `status`, `reason`, `records`, `http`, `pages`, `fields` quando presentes na foto.
- Registro técnico: `unit_id`, `id_member`, `id`, `expires`, `trainer`.
- Não há paginação do consumidor nem filtro histórico no endpoint: devolve a foto atual completa disponível. Não invoca ABC nem sincronização nessa ação.
- A coleta original é limitada a 20 páginas: avaliações de 200 registros/página, treinos de 50. Atingir o limite sem comprovar término fica indisponível, não vira total parcial.
- Valores `id` ausentes/`"undefined"` não são IDs válidos; o adaptador deve sinalizar lacuna, não criar um ID de professor/registro por nome.
- `ultimo_erro` não deve ser encaminhado literalmente ao CRM; converter em código sanitizado de falha e preservar a data.
- **Nunca disponibilizar proxy genérico dessa função**: outras ações fazem sincronização, diagnósticos ou operações fora do contrato. Apenas `acompanhamento` pertence a E1.

### E2. Aniversariantes — RPC existente, somente leitura

`POST {OS_READ_BASE}/rest/v1/rpc/student_birthdays`

Corpo: `_unit` UUID OS de uma unidade autorizada.

- Retorna `{students: [], contacts: []}`. `students` contém somente alunos da base oficial ativa, com `unit_id,id_member,nome,birth_date,telefone,updated_at`. `contacts` contém `id_member,year,confirmed_at,confirmed_by`.
- Nascimento vem de `abc_evo_members.raw.birthDate`; telefone de `abc_evo_members.telefone`, cruzados com `abc_evo_active_members` por **unidade+ID ABC**, sem correspondência por nome.
- A RPC não fornece `is_active` como propriedade; no DTO normalizado, `is_active=true` decorre do filtro SQL da base oficial, com a referência/atualização dessa fonte. Não decorre de `abc_evo_members.ativo` isolado.
- Permissão implantada: usuário autenticado ativo, não Instinct, `page:abc-evo` e `can_edit_unit` para a unidade. RLS das tabelas também exige condições de usuário/termo de uso aplicáveis.
- Sem paginação servidor nessa RPC: devolve todos os ativos da unidade e confirmações armazenadas. Paginar no adaptador não diminui o volume lido do OS; escalabilidade futura depende de autorização específica para adaptar o leitor.
- Validar nascimento/telefone com os helpers atuais. Campos inválidos viram `null` com motivo; não escrever correções no OS.
- Contato é leitura do histórico anual existente. Não expor `confirmed_by` no DTO padrão do CRM; `confirmed_at`/ano/status bastam.
- **Excluir `student_birthday_confirm` do contrato**: é escrita. Abrir WhatsApp não pode confirmar contato, criar envio ou atualizar esse histórico.

### E3. Base, contratos, entradas e cobertura — REST/RLS existentes

Leitura `GET {OS_READ_BASE}/rest/v1/{recurso}` com autenticação do OS e configuração pública de acesso à plataforma. O cabeçalho `apikey`, quando exigido pelo transporte REST, é a chave **publicável de configuração**, não uma chave administrativa nem a chave de indicações; valor omitido.

| Recurso | Seleção mínima e filtros obrigatórios | Ordenação/paginação |
|---|---|---|
| `units` | `id,name,slug,show_in_selector`; somente unidades autorizadas | `id` |
| `abc_evo_active_members` | `unit_id,id_member,nome,contrato,tipo_contrato,inicio,fim,updated_at`; `unit_id` explícito e `ativo=eq.true` | `unit_id,id_member`; páginas de até 1.000 |
| `abc_evo_contracts` | `unit_id,id_member_membership,id_member,nome,plano,inicio,fim,status,updated_at`; unidade, `ativo=true`, status **1,4,5**, iguais ao leitor existente | `unit_id,id_member_membership`; até 1.000 |
| `abc_evo_entries` | `unit_id,id_member,data,entry_key,source_date:raw->>date`; unidade, `presenca_valida=true` | `unit_id,entry_key`; até 1.000 |
| `abc_evo_connections` | `unit_id,last_sync_at,last_status,blocked,enabled`; unidade | Sem dados de credenciais/diagnóstico bruto |
| `abc_evo_sync_logs` | `id,unit_id,recurso,status,iniciado_em,finalizado_em`; unidade e janela necessária à prova de cobertura | `iniciado_em desc,id`; até 1.000 |
| `unit_occupancy_config` | `unit_id,default_capacity,hours,overrides,updated_at`; unidade | Uma configuração por unidade; atual, não histórico |

RLS dos recursos ABC: administrador **ativo** ou gerente ativo da unidade; restrições adicionais de usuário ativo, conformidade do termo e bloqueio do agente operacional. A permissão `page:abc-evo` usada pela tela é verificada pelo adaptador, além das permissões de tabela; não presumir que um papel comercial do CRM autoriza esses dados.

Não selecionar `*`, CPF/documento, e-mail, payload `raw` inteiro, valores financeiros de contrato, dados bancários ou dados de conexão além da seleção acima. A projeção `raw->>date` extrai exclusivamente o horário de entrada para corrigir fuso, sem transportar o registro bruto.

Paginação existente: intervalos/`offset,limit` e ordenação estável em **todas** as páginas. Terminar quando a página tiver menos registros que o tamanho solicitado; erro intermediário invalida a leitura. Não calcular totais de uma única página. Uma consulta paginada não é snapshot transacional: se a sincronização mudar `last_run`/referência durante o fetch, reiniciar ou sinalizar inconsistência, sem juntar duas fotografias.

### E4. Experiência/Comercial agregados — existente, local

`POST {OS_READ_BASE}/functions/v1/comparison-local`

Corpo: `units` lista de UUIDs OS; `periods` lista de objetos `{inicio,fim}` ISO.

- Limites implementados: **3 unidades**, **16 períodos**; início não posterior ao fim. Não há paginação de alunos, pois a saída é agregada.
- Usuário ativo, `page:comparativo`, unidades visíveis e restrição do gerente. Esse direito é separado de `page:abc-evo`; não concedê-lo automaticamente.
- Retorna `rows[]` com `unitId,key,period,crm,chat,forms,stamps`. Consulta fotos locais do período exato; não consulta upstream nem cria pedidos de sincronização.
- CRM: `leads,agendadas,realizadas,matriculas,ticket,ticketCount,ticketSum,immediateNum,immediateDen,followups,followupsAt,origins`.
- Chat: `conversas,responseMean,responseMedian,responseP90,responseSample,sla,ai,human,aiCount,humanCount,queue,queue2,queue24`.
- Formulários: blocos `nps` e `cancelamentos`, cada um com `geral,por_unidade,por_mes`; whitelist de contagens, notas, proporções e distribuições. Sem respostas individuais/comentários/contatos.
- Não encaminhar `forms.geral` como resultado de uma unidade se não houver comprovação de escopo: preferir `por_unidade` correspondente e conferir período. Preservar amostra e denominadores; não somar NPS, médias ou percentis.
- `followups` é **estado atual**, datado por `followupsAt`, não resultado histórico do intervalo. Não fornece alunos/IDs de fila. O CRM continua dono desses dados; evitar consultar novamente o CRM via OS para reconstruir algo que o próprio CRM já conhece.
- O endpoint `marketing-api`, rota `/api/v1/marketing/funnel`, é alternativa **somente para funil agregado**, com autorização própria já existente e limite de 60/minuto por chave na instância. Não fornece alunos, nascimento, telefone, contratos ou dados técnicos; não autoriza as nove abas. Não utilizar automaticamente qualquer chave existente.

### E5. Região de ausentes — existente, uso limitado

`POST {OS_READ_BASE}/rest/v1/rpc/frequencia_ausentes_geo`, corpo `_unit,_dias`, com `_dias` em **7,14,21,30**.

- Recursos locais, sem geocodificação nova. Retorna agregados e também uma lista que pode conter endereço completo para usuário autorizado.
- **Não repassar essa resposta bruta ao CRM**. O contrato permite exclusivamente agregados de região/faixa, cobertura e motivos. Suprimir `lista`, endereço, CEP individual e coordenadas individuais.
- A lista atual dessa RPC não possui ID ABC do aluno; não é fonte admissível para vincular alunos por nome. Reusar E3 e as funções existentes para a lista operacional identificada.
- Regiões pequenas e contagens protegidas mantêm `null`; não transformar em zero. Distância ausente não é zero km. Proporção geográfica não comprova causalidade.

## 4. Matriz das nove abas

| Aba | Dados/cálculos reutilizados | Leitor prioritário | Cobertura/lacuna e adaptação |
|---|---|---|---|
| Central de ações | Resumo dos mesmos indicadores, aniversariantes hoje, renovação urgente | E1+E2+E3; `useFollowupIndicators` | É composição, não nova tabela de tarefas. Chaves de ação estáveis para não duplicar a mesma renovação/aniversário entre resumos e abas |
| Renovações | Contratos status 1, início já vigente; faixas exclusivas **0–7,8–15,16–30** | E3; `renewalBands` | Contratos vencidos status 3 ficam **Indisponível**: o leitor/coleta atuais excluem status 3. Não inferir vencido a partir de status 1 nem completar acumulados sem prova |
| Frequência e retenção | Base ativa, último check-in físico, ausência, faixas exclusivas e histórico observado | E3; `absenceList`, `frequencyFollowup`, `absenceBands`; E5 agregado opcional | Janela móvel de 30 dias; sem entrada observada fica separado. Estado atual não é histórico de frequência permanente. Retenção individual/contatos manuais sem IDs estáveis não entram por correspondência nominal |
| Treinos e avaliações | Última prescrição pertinente, validade e avaliação realizada | E1+base ativa E3; `technicalFollowup` | Treinos **nova versão somente**. Sem treino global/legado fica Indisponível; validade nula não é vencimento. Status de recurso incompleto impede contagem |
| Vencidos por professor | Vencidos calculados das duas séries | E1+E3; `expiredByTrainer` | Nome de professor existe nas fotos de treinos, mas **ID estável de professor não consta no DTO atual**. Não criar ID por nome; manter unidade e grupo Sem professor informado |
| Aniversariantes | Ativos, nascimento/telefone válidos, idade, ocorrência anual e contato lido | E2; `birthdayOccurrence`, `birthdayPhone`, `birthdayRows` | 705 nascimentos válidos/685 telefones válidos entre 706 ativos; inválidos sinalizados. Hoje, próximos 7 dias e mês; nenhum envio/confirmação pela integração |
| Experiência | NPS/cancelamentos/notas/distribuições agregadas | E4, permissão de Comparativo | A aba atual do OS é informativa, não lista individual. Respostas, comentários, consentimentos pessoais e tratativas individuais **não disponíveis** |
| Comercial | Total de follow-ups atrasados e estatísticas autorizadas | Primeiro o CRM local; E4 quando necessário | Estado atual com data. Fila individual de recuperação não disponível no contrato OS; não reexportar informações financeiras |
| Operação | Entradas físicas, médias/picos/mapa horário; agenda e ocupação por sessão são recursos distintos | **E0 prioritário para agenda de Setúbal, após homologação**; E3 para presença física e cálculos existentes | Connect reconhece agenda/prévia, mas cobertura, filial, atualização e IDs de reservas não foram homologados. No Acompanhamento atual `bookings=null`; E3 não coleta reservas e não tem configuração local de capacidade. Não apresentar reservas/no-show/ocupação como disponíveis nas três unidades |

**Aplicação de E0 às outras oito abas:** Central pode reutilizar um resumo de agenda somente se validado; Renovações, Frequência/Retenção, Treinos/Avaliações, Vencidos por professor e Aniversariantes não têm seus registros-fonte completos/IDs comprovados no preview atual. Experiência e Comercial não têm seus datasets comprovados nesse preview; reutilizam respectivamente E4/CRM local. Atividade de uma sessão não é prescrição de treino; status de participante não é status contratual; briefing não é acompanhamento individual. Não extrapolar campos de agenda para preencher lacunas.

## 5. Identidades estáveis e vínculo com o CRM

- `unit_id`: UUID da tabela `units` do OS; obtido do catálogo autorizado, nunca de um nome enviado pelo navegador.
- `abc_member_id`: ID ABC armazenado em `id_member`; emitir como **string decimal**, sem arredondamento em JavaScript. Chave canônica `student_uid = unit_id + ':' + abc_member_id`.
- `abc_membership_id`: `id_member_membership`, também string decimal; `membership_uid = unit_id + ':' + abc_membership_id`. É a identidade de matrícula/contrato, não o ID do aluno.
- A base ativa contém descrição textual `contrato`, não o ID de matrícula. Vincular via E3 por `unit_id+id_member`, mantendo **todas** as matrículas quando há mais de uma. Se não houver vínculo inequívoco, `membership_uid=null`; não inventar correspondência por plano/nome.
- `entry_uid`: `unit_id+entry_key`, preservando identidade original e deduplicação de entrada.
- `technical_uid`: unidade+tipo de recurso+ID ABC técnico comprovado. O indicador visual pode ser único por aluno/recurso, mas a identidade do registro-fonte deve permanecer disponível.
- `teacher_uid=null` enquanto o ID de responsável não estiver comprovado na fonte; nome não é identidade global.
- **Não foi encontrado um vínculo universal aluno OS ↔ contato/lead CRM nesta página.** O CRM precisa armazenar explicitamente `unit_id,abc_member_id` e, quando pertinente, `abc_membership_id`, após conferência. Não ligar por nome, telefone semelhante ou matrícula textual. Não reutilizar vínculos/chaves do Clube de Indicações como atalho.

Mapeamento de rótulos comerciais existente: `zona-sul → boa_viagem`, `zona-norte → madalena`, `setubal → setubal`. Os IDs OS são a autoridade; aliases servem apenas aos leitores agregados. Colisão ou unidade não mapeada resulta em Indisponível.

## 6. DTO normalizado a implementar no adaptador do CRM

**Proposta de formato, não resposta implantada nem endpoint novo.** Os nomes abaixo são do contrato lógico; converter explicitamente os campos existentes.

```ts
type Availability = 'available' | 'partial' | 'unavailable';
type ReadEnvelope<T> = {
  contract_version: '2.0';
  resource: string;
  status: Availability;
  reference_date: string;                 // YYYY-MM-DD, Recife
  period: { start: string; end: string } | null;
  updated_at: string | null;
  last_attempt_at: string | null;
  stale: boolean;
  reason_code: string | null;             // sanitizado, nunca corpo upstream
  coverage: {
    authorized_unit_ids: string[];
    covered_unit_ids: string[];
    missing_unit_ids: string[];
    complete: boolean;
  };
  data: T[];
  pagination: { limit: number; next_cursor: string | null; total: number | null };
};
type StudentDTO = {
  unit_id: string;
  student_uid: string;
  abc_member_id: string;
  display_name: string;
  membership_uids: string[];               // nunca nome/plano usado como ID
  is_active: boolean | null;              // oficial e datado; desconhecido não vira false
  active_reference_date: string | null;
  birth_date: string | null;              // somente recurso autorizado aniversários
  phone_e164: string | null;              // somente recurso autorizado de contato
  birth_date_valid: boolean;
  phone_valid: boolean;
  birthday_date: string | null;
  birthday_year: number | null;
  age_on_birthday: number | null;
  contact_status: 'pending' | 'congratulated' | null;
  contact_confirmed_at: string | null;
  updated_at: string | null;
};
type FollowupDTO = {
  action_uid: string;
  unit_id: string;
  student_uid: string;
  membership_uid: string | null;
  technical_uid: string | null;
  teacher_uid: string | null;
  teacher_label: string | null;
  kind: 'renewal' | 'absence' | 'workout' | 'assessment' | 'birthday';
  due_date: string | null;
  days: number | null;
  state: string;
  availability: Availability;
  source_updated_at: string | null;
};
```

Minimização: nascimento e telefone não devem acompanhar automaticamente os nove recursos. `StudentDTO` de listagens gerais pode omitir esses atributos ou devolvê-los `null`; o recurso de aniversários autorizado deve incluí-los, conforme esta solicitação. Não incluir CPF, e-mail, endereço completo, observações pessoais ou payload bruto. `contact_status=pending` só quando a leitura anual estiver coberta; falha de contatos resulta em `null`, nunca pendente presumido.

Chaves de ação: renovação usa contrato; aniversário usa aluno+ano da ocorrência; treino/avaliação usam aluno+recurso+ID técnico pertinente. Reutilizar a mesma chave na Central e na aba específica. Central não persiste tarefas, não cria mensagens nem transforma uma ausência de dado em uma demanda.

## 7. Períodos, cálculos e nulls

- Fuso **America/Recife**, semanas **domingo–sábado**. Datas ISO sem fuso permanecem datas locais; timestamps com offset são convertidos, não simplesmente truncados em UTC.
- Referência operacional: hoje em Recife; E1/E2 são **estado atual da fonte**, não permitem reconstruir aluno ativo ou validade em um mês antigo só mudando um filtro.
- Frequência: `7,14,30` nos cartões existentes; análise regional admite `7,14,21,30`; bandas exclusivas observadas `7–13,14–20,21–29,30+`. `30+` exige última presença observada; retenção móvel de entradas não demonstra ausência vitalícia.
- A RPC geográfica descreve ausente sem presença na janela e pode incluir quem não tem última entrada observada; não confundir sua contagem com o cartão que separa ausência observada/desconhecida. Reusar cada definição, com rótulo e população próprios.
- Renovação: vencimento hoje entra em 0–7; 7 não entra em 8–15; 15 não entra em 16–30. Contrato ainda não iniciado é excluído; status 4/5 não vira contrato vigente status 1. Cancelamento/troca de plano não são equivalentes.
- Aniversário: Hoje (`days=0`), próximos 7 dias (`0≤days<7`, inclui hoje), mês civil atual. 29/02 ocorre em 28/02 em ano não bissexto, conforme helper existente; idade na ocorrência, não idade calculada com 365 dias. Contato anual usa o ano da ocorrência.
- Operação: quatro semanas fechadas/última semana fechada/mês anterior, só dias completos comprovados. Hora local original do ABC é usada quando o timestamp bruto não contém offset. Entrada não representa ocupação simultânea/reserva.
- Zero somente com cobertura e contagem zero verificadas. Falta de foto, validade nula, unidade não mapeada, erro, fonte antiga para estado atual e divisão inválida resultam em `null` + motivo.
- Rede: deduplicar por identidades compostas; total completo somente se todas as unidades autorizadas estiverem cobertas na mesma janela. Caso contrário, `status=partial`, subtotal identificado, contagem de Rede completa `null`. Taxas por absolutos equivalentes; não somar tickets, percentuais, NPS ou percentis.

## 8. Autenticação e permissões — bloqueio de ativação

**O JWT da sessão do EVO CRM não é, por si só, uma identidade autorizada do OS.** Login semelhante/e-mail igual não substituem autenticação e vínculo verificados.

Para acesso externo em nome de pessoas, preparar autenticação **OAuth delegada do OS**, com consentimento e identidade OS preservada. Há infraestrutura MCP/OAuth no código, mas esta auditoria **não verificou ativação hospedada, registro do cliente CRM ou compatibilidade de um token delegado nos leitores**; não habilitou nada. A validação HTTP feita utilizou a sessão normal de auditoria do OS, não um mecanismo de integração baseado em copiar tokens.

Em etapa posterior autorizada:

1. Confirmar o provedor delegado já disponível; obter consentimento/token pelo fluxo suportado, sem copiar sessão de navegador. Não inventar emissor, endpoint OAuth ou chave.
2. Manter tokens de integração no servidor do CRM, criptografados e vinculados ao usuário/concessão; nenhum token em URL, documentação, logs, localStorage do consumidor ou repositório.
3. Em **cada requisição**, verificar identidade, usuário OS ativo, direitos atuais, unidade e restrição do gerente; cruzar com os direitos do usuário no CRM. Identidade nunca vem de `user_id` informado pelo navegador.
4. Aplicar allowlist de métodos, ações e campos. Não expor SDK/REST genérico, proxy de `abcevo-sync` ou RPC arbitrária; uma credencial de administrador OS não pode transformar a página CRM em acesso administrativo ao OS.
5. Chave de indicações não participa. Credencial servidor-servidor dedicada/revogável seria outro desenho, dependente de autorização específica futura; nenhuma chave foi criada ou reutilizada aqui. Não usar service-role como substituição de autorização.
6. CORS não é autorização. Ambiente de teste deve ter origem conhecida e callbacks autorizados na etapa de ativação; o domínio isolado do CRM não foi fornecido/verificado nesta auditoria.
7. Não conectar o Agente Instinct a leitores pessoais ABC/RPC de aniversários ou snapshots brutos: a barreira existente o nega. Não ampliar ferramentas MCP para contornar isso.

Camadas confirmadas: funções/RLS reais do banco, helper de permissões técnicas e verificação HTTP autorizada. Não foram desativadas contas, trocados papéis nem modificadas permissões reais para simular negativas.

## 9. Paginação, limites, atualização e erros

| Aspecto | Existente | Contrato recomendado do adaptador — não implantado |
|---|---|---|
| E0 Connect | Uma data; array sem paginação comprovada; timeout 20 s | Não prometer cursor/rate limit remoto nem histórico; homologar data/filial/IDs/completude e referência de coleta antes de consolidar |
| REST listas | Páginas até 1.000, ordenação composta estável | Página ao CRM padrão 50, máximo 200; cursor opaco vinculado a usuário/unidade/recurso/período/foto |
| E1 técnico | Até 10 unidades, foto inteira; sem paginação externa | Rejeitar excesso, não truncar; paginar apenas DTO depois de filtro/cálculo, expondo total conhecido |
| E2 aniversários | Unidade única, arrays completos | Filtro e paginação no servidor do CRM; não anunciar paginação nativa do OS |
| E4 agregado | 3 unidades × 16 períodos | Rejeitar excesso; não dividir unidades para produzir total incompleto silencioso |
| Rate limit | Marketing 60/minuto/instância; nenhum limite específico de CRM confirmado em E1/E2/E3/E4 | Limite inicial proposto 60 requisições/min por usuário+cliente; monitorar 429; decisão operacional futura |
| Atualização ABC | Rotina diária declarada 02:00/02:20/02:40 Recife; evidência de execução hoje | Ler local, não coletar novamente; marcar stale a partir da data/recurso, monitorar falha/última tentativa |
| Cache da tela OS | Técnico 10 minutos; aniversário 1 minuto; não significa frequência de coleta ABC | `Cache-Control: private, no-store`, sem cache compartilhado; não reutilizar dados após perda de autorização |
| CRM/Chat/Formulários | Fotos exatas locais e rotina própria; data do período distinta da coleta | Respeitar `stamps` e `followupsAt`; falta do período não dispara chamada externa |

O estado `enabled=false` observado exige conferência administrativa futura antes de prometer continuidade da rotina; não foi executada sincronização para testar. `blocked=true`, falta de log do recurso ou último fetch incompleto devem impedir total atual confirmado.

Tratamento do adaptador: 400 recorte inválido; 401 não autenticado/sessão inválida; 403 perfil/unidade/capacidade negados; 404 recurso/unidade não suportada; 405 método não autorizado; 429 limite; 503 indisponibilidade de fonte/leitura. **Normalização proposta:** leitores atuais podem devolver 200 com recurso `indisponivel` ou códigos distintos; o consumidor precisa verificar também o status do recurso, não só HTTP.

Não repetir 401/403 com outra chave ou conta. Falha mantém apenas último valor datado, explicitamente stale quando permitido, nunca como atual. Logs futuros devem registrar identidade institucional, cliente, unidade, recurso, intervalo, contagem, status e correlação — sem nomes, nascimento, telefone, endereços, tokens ou corpos upstream.

## 10. Lacunas/adaptações necessárias antes da leitura pelo CRM

1. Autenticação delegada e cliente/origem CRM ainda não homologados; não há permissão criada nesta etapa.
2. Adaptador de composição/whitelist/DTO no CRM isolado; **não** um novo conector ABC ou proxy irrestrito.
3. Vínculo explícito de IDs CRM↔ABC por unidade; ID de professor não fornecido atualmente.
4. Metadados uniformes de cobertura/freshness/paginação por recurso; a RPC aniversário e E1 ainda são arrays completos.
5. Contratos status 3, treinos legados e respostas/fila individuais continuam indisponíveis. Agenda/reservas têm oportunidade de reutilização em E0 de Setúbal, porém não estão homologadas no Acompanhamento nem comprovadas em Boa Viagem/Madalena. Auditar primeiro o catálogo Connect antes de propor coleta/conector adicional; adaptações exigem etapa autorizada.
6. `unit_occupancy_config` sem registros encontrados: campos de capacidade desconhecidos, nunca capacidade padrão presumida.
7. Fotos `forms` podem conter bloco geral/rede e unidades; revisar unidade exata e minimização antes de repasse de experiência.
8. Histórico anual de contato fica somente leitura; marcar Parabenizado no CRM não deve escrever no OS neste contrato nem criar um estado divergente apresentado como oficial.

9. E0 não seleciona unidade, não valida explicitamente filial do payload, não oferece DTO com whitelist, não comprova IDs de alunos nem freshness/paginação. A configuração existente não equivale a contrato seguro CRM→OS. A API remota completa e efeitos internos de `preview` não foram certificados. Nenhuma dessas limitações foi corrigida em produção nesta entrega.

## 11. Critérios de homologação da etapa futura

- E0: validar filial/data solicitadas, negar atribuição a outra unidade, IDs ausentes, lista nominal parcial, payload não reconhecido e `connected` sem cobertura. Comprovar que `preview` não envia nem escreve dados antes de testar leitura integrada; catálogo e campos remotos devem ter evidência, não inferência.
- Token delegado OS válido + usuário ativo/unidade permitida lê; token do CRM isolado sem delegação, revogação, usuário desativado e outra unidade são negados sem fallback.
- Todos os nove DTOs têm fonte/data/cobertura; unidade muda cache, período e aluno corretamente; Rede não duplica identidades.
- Faixas de renovação exclusivas e vencidos status 3 indisponíveis; janela física/desconhecida/treino legado respeitadas.
- Nascimento inválido e telefone inválido desabilitam aniversário/WhatsApp adequadamente; abertura não envia mensagem nem registra contato.
- Mais de 1.000 registros, erro na página intermediária e mudança de foto durante a paginação não geram total truncado.
- Métodos de escrita, `student_birthday_confirm`, sincronização, envio, diagnóstico financeiro e RPC arbitrária são bloqueados pelo adaptador.
- Nenhuma credencial/PII em logs ou documento; endereço e `raw` não são retornados; autorização é reavaliada sem cache compartilhado.

## 12. Evidências, bloqueios e escopo documental

- **Evidências herdadas da auditoria v1, não reexecutadas nesta revisão:** estrutura/campos/RLS/funções conferidos por consultas somente leitura; sem acesso a credenciais ABC.
- E1: HTTP 200 autenticado, três unidades, 217/296/388 registros de treino e 0/0/0 avaliações. E2: HTTP 200 por unidade, contagens e validade de nascimento/telefone processadas sem registrar linhas pessoais.
- **62 testes existentes aprovados em seis arquivos**: presença física, faixas exclusivas, aniversário/telefone, permissões do leitor e ocupação.
- Nenhum arquivo executável alterado; somente documentos e roteiro da auditoria. Sem endpoint publicado, credencial criada, migração executada, coleta ABC acionada ou alteração de produção.
- Não houve homologação de um consumidor no CRM, de OAuth CRM→OS ou de todas as negativas HTTP com usuários reais; permanecem critérios para a etapa futura. Os direitos reais não foram alterados para simulação.

- **Evidências novas desta revisão:** código do adaptador `evo-connect`, hook/cache, parser, testes e três consumidores auditados; nomes dos parâmetros remotos presentes confirmados sem valores; conexões/catálogo disponíveis conferidos sem criar conexão. Nenhum request remoto `preview` foi executado; validade da configuração, schema remoto completo e efeitos internos continuam não homologados.
- **4 testes existentes de normalização Connect aprovados nesta revisão**; os resultados verificam o código local, não a API remota ou autorização do CRM.
- Alterações restritas a este contrato e roteiro documental. Nenhum código executável, dado, regra, credencial, permissão, integração, migração ou endpoint alterado; nenhuma publicação.

**Entrega utilizável pelo CRM:** inventário E0–E5, matriz das nove abas, chaves estáveis, DTO tipado, critérios de autorização/cobertura e plano de adaptações. Implementar o consumidor isolado não autoriza ativar a leitura de produção. **Bloqueio de ativação:** delegação CRM→OS e E0 seguro ainda não homologados; catálogo Connect multiunidade desconhecido. Não preencher lacunas com zero ou com dados de Setúbal atribuídos a outra unidade.