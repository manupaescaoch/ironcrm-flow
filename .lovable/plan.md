# Homologação da unificação de Tarefas e Gestão Operacional

## Objetivo e limites

Validar uma experiência única reaproveitando as páginas, comandos e fontes existentes, sem fundir tabelas nem perder funcionalidades. Manter `/tarefas` e `/operacional` acessíveis até homologação integral e aprovação explícita da substituição.

Este plano **não autoriza execução, criação de Remix/rascunhos/ambientes adicionais, ampliação do laboratório, alterações de produção ou publicação**. A homologação hospedada fica condicionada a revisão explícita de escopo e isolamento comprovado; sua indisponibilidade não bloqueia correções seguras no projeto atual.

## Situação de partida

- Consulta unificada e composição dos comandos originais já existem em teste, com gravação bloqueada.
- Resultados anteriores do laboratório comprovam apenas os cenários locais descritos nos relatórios; não comprovam persistência, autorização ou integrações hospedadas.
- Isolamento completo e sessões legítimas dos perfis operacionais ainda não estão comprovados. Formulários completos, arquivos privados, equipe e alguns comandos permanecem pendentes.
- Não repetir testes aprovados sem alteração relevante: reaproveitar evidências e executar apenas lacunas e regressões necessárias do candidato.

## 1. Pré-requisitos obrigatórios — barreira de entrada

Antes de qualquer comando com efeitos, registrar evidências dos cinco limites abaixo em contexto hospedado independente **previamente autorizado e disponibilizado**, sem criar ambiente por este plano.

| Limite | Evidência exigida para liberar testes |
|---|---|
| Banco | Destino separado da produção; estrutura e regras equivalentes à versão candidata; somente registros sintéticos; nenhuma sincronização, fallback ou escrita em produção. |
| Autenticação | Contas próprias de teste, sessões legítimas e válidas por perfil; papéis persistidos e validados no servidor; nenhuma cópia de sessões ou contas de produção. |
| Arquivos | Armazenamento, objetos e controles de acesso separados; nenhum arquivo pessoal; acesso privado e recusas entre usuários/unidades verificáveis. |
| Funções e integrações | Destinos revisados, credenciais exclusivas de teste e saídas bloqueadas por padrão; nenhum acesso a provedores, alunos, grupos ou bot de produção. |
| Automações | Inventário de agendas, gatilhos, filas e webhooks; nenhuma execução espontânea ou destino real; controle de relógio/acionamento apenas no contexto de teste. |

Também exigir: versão candidata identificada, matriz de permissões por origem/operação, vínculos explícitos de equipe/unidade, responsáveis pela validação e procedimento de restauração ensaiável com dados sintéticos. Não incluir secrets ou dados pessoais nas evidências.

**Se qualquer limite não for comprovado: não executar comandos hospedados.** Banco local ou prévia visual não substituem essa prova.

## 2. Matriz funcional e critérios de aprovação

Comparar páginas originais e experiência unificada usando a mesma versão, contas e registros sintéticos. Cada caso deve registrar ação, resultado esperado, resultado relido e evidência.

| Área | Casos indispensáveis | Aprovação |
|---|---|---|
| Persistência | Criar, editar, atribuir/reatribuir, iniciar, concluir, reabrir, arquivar/restaurar e cancelar com motivo, conforme cada origem. Recarregar e abrir em segunda sessão autorizada; testar falha, concorrência e envio duplicado. | Dados relidos correspondem à ação; falhas não exibem sucesso; nenhuma gravação na unidade errada, duplicação ou perda. Modal, lista e Kanban produzem resultados equivalentes. |
| Checklist, histórico e evidências | Incluir, reordenar, substituir e excluir itens onde permitido; conferir conclusão global, comentários e múltiplas execuções. | Histórico conserva ator, ação e ocorrência; evidência não vaza para sucessora; contexto antigo sem vínculo permanece separado; marcar item não conclui rotina automaticamente. |
| Arquivos | Upload, visualização, download e exclusão autorizada; imagem e documento dos tipos efetivamente aceitos no original; limite real de tamanho, expiração, interrupção e nova tentativa. | Conteúdo baixado corresponde ao enviado; acesso privado; outra unidade/perfil não autorizado é recusado; falha não deixa anexo apresentado como salvo; exclusão não afeta outra ocorrência. |
| Recorrência | Diária, semanal por dias, quinzenal e mensal nas origens aplicáveis; final de mês, limite da série e fuso Recife. Concluir por modal/Kanban/lote, repetir, reabrir e concorrer. | Uma sucessora por ocorrência elegível; conclusão e sucessora sem estado parcial; nenhuma data após o limite; regras originais preservadas; confirmações, arquivos e respostas não herdados. |
| Formulários | Construtor e campos originais, obrigatoriedade, respostas/fotos, vínculo por cargo/equipe; formulários FU técnico/gerencial e elegibilidade por matrícula/lead/unidade. | Mesmos campos e validações; respostas vinculadas à ocorrência correta; preenchimento, confirmação de envio e conclusão permanecem independentes. |
| Operações em lote | Seleção/revisão, concluir, reatribuir, arquivar/restaurar e cancelar; alvos repetidos, não autorizados ou inválidos; falha intermediária. | Contrato de atomicidade aprovado antes do ensaio; resultado por alvo verificável, sem falha silenciosa ou sucessoras duplicadas; histórico individual preservado. |
| Integrações | EVO OPS, notificações, formulários públicos e callbacks aplicáveis; timeout, erro e duplicidade, usando destinos exclusivos de teste. | Identidade e unidade preservadas; canais originais mantidos; nenhum envio real, baixa por simples aviso ou duplicação. Simulação não conta como entrega hospedada comprovada. |
| Consulta e relatórios | Hoje, tarefas, cronograma, rotinas, filtros, calendário, equipe, exportações e relatórios com múltiplas execuções. | Mesmas fontes e cálculos; sem dupla contagem de tarefa/envio/resposta/alerta; erro parcial não vira zero; troca de unidade/sessão descarta dados antigos. |

## 3. Permissões e separação por unidade

- Testar sessões legítimas de admin, gerente, coordenador e perfis operacionais existentes, incluindo recepção/comercial quando aplicáveis; não atribuir novos direitos para facilitar testes.
- Para cada origem e operação, testar **permitido e negado**, pela tela e por chamada direta ao serviço de homologação. Botão escondido não comprova bloqueio no servidor.
- Cobrir responsável, criador, setor, vínculo ativo/inativo, ausência de papel, sessão expirada/revogada e restrição de aceite do termo quando aplicável.
- Repetir negativas entre unidades para leituras, comandos, lotes, arquivos e histórico; conferir também limpeza do cache na troca de usuário/unidade.
- Cobrir Setúbal, Boa Viagem e Madalena com vínculos sintéticos equivalentes aos oficiais. Aflitos/Santa Cruz permanecem fora da certificação até mapeamento oficial comprovado, sem inventar identidade.
- Acesso a Tarefas não libera Cronograma, Formulários ou Relatórios. Excluir tarefas continua restrito ao papel previsto no servidor; permissões distintas das origens não são uniformizadas pela nova tela.

## 4. Sequência e entregáveis

1. **Preparação documental:** consolidar inventário de comandos, campos, permissões, dependências e evidências anteriores; identificar lacunas sem expandir laboratório.
2. **Liberação do contexto seguro:** obter autorização específica e comprovar todos os pré-requisitos. Sem isso, etapas seguintes ficam bloqueadas.
3. **Homologação hospedada:** permissões primeiro; depois persistência, ocorrências/checklists, arquivos/formulários, lote e integrações. Executar somente casos pendentes e regressões afetadas.
4. **Validação da experiência:** comparar com originais em computador, tablet e celular; teclado/foco, confirmação/cancelamento e estados carregando, vazio, parcial, erro e recuperação; preservar EVO CRM 2.0.
5. **Parecer:** entregar matriz por caso com versão, perfil, unidade, esperado/observado, evidência sanitizada e estado **aprovado, reprovado, bloqueado ou não executado**. Separar resultados locais de hospedados.

## 5. Critério final, interrupção e reversão

**Apta para proposta de unificação:** todos os casos obrigatórios do escopo passam, permissões positivas/negativas comprovadas, paridade dos comandos originais completa, sem falhas críticas de segurança/persistência, sem efeitos em produção e restauração ensaiada no contexto isolado. Pendência obrigatória bloqueada não é aprovação parcial da substituição.

**Interromper imediatamente** em acesso cruzado, destino/credencial real, escrita em produção, duplicação de recorrência/envio, perda de arquivo/histórico ou sucesso falso. Registrar evidência mínima e suspender o cenário; não tentar reparar produção como parte do teste.

Preservar referência de código das páginas originais e caminho de retorno, sem apagar dados ou históricos. Substituir navegação, transferir comandos para produção e publicar são decisões separadas, posteriores à homologação e dependentes de aprovação explícita.

## Bloqueios atuais

1. Contexto hospedado completamente isolado não comprovado; criação de ambientes continua não autorizada.
2. Sessões próprias e autorizadas dos perfis operacionais nesse contexto indisponíveis.
3. Destinos/credenciais de integração de teste e armazenamento privado isolado não comprovados.
4. Mapeamentos oficiais de equipe/formulários de Aflitos e Santa Cruz pendentes.

Base: relatórios de diagnóstico, Fase 3, paridade complementar, isolamento hospedado e continuidade no projeto atual. Este documento é um plano, não um resultado de novos testes.