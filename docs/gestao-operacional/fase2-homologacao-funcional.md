# Gestão Operacional — Fase 2 de homologação funcional

## Resultado — 21/11/2026

**Fase 2 parcial: laboratório local operacional validado; publicação e substituição de páginas ainda impedidas.**

A versão de consulta aprovada permanece funcional. A nova entrada **Laboratório · Fase 2**, nessa página de teste, abre um ambiente descartável com dados exclusivamente fictícios. Não habilita gravações nos registros reais nem representa homologação das permissões de usuários operacionais.

Não houve publicação, alteração de RLS, migração hospedada, criação de conta, impersonação, mudança de vínculos, envio, execução de agenda ou alteração de dados reais. As páginas originais permanecem nos seus endereços, sem edição nesta fase.

## 1. Isolamento comprovado e limites

### Implementação

- Banco PostgreSQL local em memória, usando PGlite, já disponível no projeto. Não recebe endereço de banco, credenciais, cliente de produção, dados copiados ou conexão de sincronização.
- Duas tabelas próprias locais, distintas das tabelas da aplicação: itens e histórico. Os comandos gravam somente nelas.
- Identificadores de unidades fictícias separados dos identificadores oficiais. Os cinco nomes servem somente para cenários de isolamento; **não criam vínculos oficiais ou mapeamentos de formulários**.
- Nenhum scheduler, chamada de notificação, envio a WhatsApp/Telegram, storage remoto ou integração de fornecedor no adaptador de comandos.
- Sem persistência em localStorage/IndexedDB: sair da página encerra o banco; recarregar cria um banco vazio. A consulta real continua no seu adaptador somente leitura, separado.
- Instâncias independentes não compartilham registros; teste de duas instâncias confirmou o isolamento.
- A nova rota é de desenvolvimento, com as mesmas restrições de entrada das páginas-fonte. O laboratório não usa Layout, evitando carregar suas rotinas de notificação. Autenticação e restrições da aplicação continuam existentes; não foram reimplementadas.
- Arquivamento/restauração não excluem registros. Histórico local é append-only, protegido contra UPDATE/DELETE por trigger local. Eventos registram antes/depois, instante e autoria explicitamente **TESTADOR LOCAL**, nunca fingindo autoria de um usuário autenticado.
- Recorrência é um comando manual de teste, separado da conclusão, com transação e unicidade por predecessor local. Isso não corrige nem certifica a implementação original.

### Comprovação realizada

No navegador, os comandos locais foram executados com sessão legítima disponível. Foi instalada uma barreira de transporte de teste para abortar escritas REST, uploads e funções de envio/automação caso tentados. **Nenhuma chamada proibida foi tentada, nenhum bloqueio ocorreu e não houve erro JavaScript na rodada final.** A consulta do papel existente é leitura; não houve alteração de usuário ou armazenamento de papel inventado.

Limite importante: este banco **não é uma cópia do esquema de produção**, não contém as políticas reais de autorização, funções de serviço, triggers de negócio ou storage da aplicação. Seu sucesso comprova o comportamento do protótipo local e a separação dos dados, **não o funcionamento hospedado dos comandos originais**. Um ambiente hospedado independente, com configuração verificada de dados, funções, storage e agendas sem envios, continua necessário antes de habilitar esses comandos reais.

## 2. Funcionalidades validadas no laboratório

| Fluxo | Resultado | Limite |
|---|---|---|
| Criar item | Persistência local com origem/unidade e evento de criação | Modelo sintético, não INSERT nas tabelas reais |
| Editar título/prazo | Valor lido de volta; data inválida rejeitada sem alteração parcial | Não cobre todos os campos do formulário original |
| Reatribuir | Responsável fictício atualizado, antes/depois preservados | Não prova vínculo de usuário/destinatário ou entrega |
| Concluir | Exige confirmação; cancelar não altera; repetir é idempotente | Não executa hooks reais ou formulários FU especializados |
| Arquivar/restaurar | Registro e histórico preservados | Exclusão definitiva não foi implementada nem executada |
| Checklist | Adicionar/marcar; completo não conclui item global | Modelo local; exclusão/reordenação original não homologadas |
| Evidência | Anexação textual fictícia auditada sem dar baixa | Upload, arquivo/foto e políticas de storage não homologados |
| Histórico | Sequência, antes/depois e autoria local; alteração de retorno não reescreve registro | Não certifica auditoria/autoria server-side real |
| Próxima ocorrência | Comando manual; repetição/concorrência gera uma única próxima tarefa | Mecanismo candidato, independente do legado |
| Calendário | Diária, quinzenal (15 dias), mensal, semanal por dias; fim e último dia válido do mês | Frequências sem calendário comprovado continuam desconhecidas |
| Isolamento | Cinco unidades locais; ID de outra unidade não altera nem retorna histórico; reload esvazia | Não equivale a teste de RLS/autorização hospedada |

Testes automatizados cobrem o ciclo completo local para as três origens: tarefa, atividade e rotina. O fluxo de navegador com criação, edição, reatribuição, checklist, evidência, confirmação, recorrência, arquivamento e restauração foi exercitado com **tarefa fictícia**, sem afirmar que os formulários reais de atividade/rotina foram homologados.

## 3. Sessões e permissões

- Sessão disponível: **administrador**, confirmada por leitura do papel persistido do próprio usuário.
- Não havia sessão legítima disponível de recepção, comercial, coordenador ou gerente nesta execução.
- Não foi criada conta, elevado privilégio, mintada sessão de terceiro, inferido papel de metadados ou simulada autenticação como prova de autorização.
- As políticas instaladas das tabelas operacionais foram consultadas somente leitura: tarefas/checklists/histórico/comentários usam escopo da tarefa/unidade; atividades e execuções usam também funções de acesso/setor; anexos e comentários operacionais seguem a atividade; existem restrições adicionais do termo por unidade. **Nenhuma política foi modificada.**
- O laboratório não reproduz essas políticas. Permissões de escrita reais, acesso direto a IDs estrangeiros, autoria real e storage precisam ser homologados com sessões legítimas num ambiente hospedado isolado.

## 4. Cobertura real das unidades — auditoria somente leitura

Contagens abaixo são registros armazenados no momento da auditoria, não produtividade, ocorrências do dia ou totais de formulários. Atividades/rotinas incluem registros independentemente de ativo/arquivado. Funcionários são somente ativos.

| Unidade oficial | Tarefas | Atividades | Rotinas | Funcionários ativos | Vínculos de usuários | Execuções operacionais | Registros de execução de rotina |
|---|---:|---:|---:|---:|---:|---:|---:|
| Aflitos | 14 | 0 | 0 | 0 | 0 | 0 | 0 |
| Boa Viagem | 79 | 211 | 18 | 29 | 8 | 1 | 3 |
| Madalena | 127 | 216 | 29 | 14 | 8 | 0 | 0 |
| Santa Cruz do Capibaribe | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Setúbal | 227 | 45 | 0 | 21 | 7 | 0 | 0 |

As cinco unidades estão ativas. A consulta real no navegador leu 79/127/227/14 tarefas em Boa Viagem/Madalena/Setúbal/Aflitos. Em Santa Cruz, a tabela mostra **uma linha de estado vazio, não uma tarefa**; a auditoria do banco confirma zero tarefas.

Aflitos e Santa Cruz não têm mapeamento oficial no catálogo textual de formulários/pendências da implementação. A versão de consulta mostrou corretamente **leitura parcial e totais consolidados indisponíveis** em ambas, em vez de assumir cobertura completa ou inventar zero. A ausência de vínculos/equipe também impede afirmar cobertura dos perfis operacionais nessas unidades. Não foi criado qualquer mapeamento por semelhança de nome ou alias presumido. A consulta de pendências agrupadas não retornou registros, mas isso não preenche o contrato ausente.

## 5. Comparação funcional com as páginas originais

Auditoria de todos os grupos de funcionalidades identificados nas páginas-fonte e seus componentes; não equivale a execução de todos os comandos reais.

| Grupo original | Experiência de consulta aprovada | Fase 2 / lacuna |
|---|---|---|
| Tarefas: Kanban, lista, calendário, exportação e arquivadas | Componentes originais reaproveitados; comandos inertes | Protótipo local de comandos; drag real não habilitado |
| Busca, setor, responsável, situação, prioridade e período | Filtros presentes; rotinas também aplicam filtro compatível | Responsável individual exige identidade explícita; nomes de tarefa/rotina não viram vínculo |
| Prazos e universo dos indicadores | Tarefas em todos os prazos; relatórios por período | Diferença explícita, não comparar universos como equivalentes |
| Criar/editar/reatribuir/concluir tarefa | Links para origem, sem comandos reais | Fluxo local validado; persistência/notificação original pendente |
| Arquivar/restaurar/excluir | Consulta de arquivadas | Local arquiva/restaura; auditoria observou que o botão de excluir da página original arquiva, enquanto o hook mantém método de DELETE; sem execução |
| Subtarefas/progresso | Checklist e progresso lidos | Add/marcar local; delete/ordem original pendentes |
| Comentários e histórico de tarefas | Leitura sob políticas existentes | Escrita, exclusão permitida, autoria e formatação completa originais pendentes |
| FU técnico/gerencial dentro da tarefa | Detalhe geral, não substitui formulários especializados | Não homologado; envio confirmado e conclusão não podem ser fundidos |
| Cronograma semanal | Visão de atividade/data/horário/turno/responsável | Local com itens sintéticos; validação funcional do formulário real pendente |
| Atividade: criação/edição/reatribuição, lote, desativação/cancelamento com motivo | Comandos continuam somente na origem | Não duplicados no protótipo; não homologados |
| Replicação do cronograma, equipe e vínculo de formulário/mensagem | Links à origem | Ausentes da consolidada como comandos; não declarar paridade |
| Execução: iniciar/concluir/reabrir, observação, comentários e arquivos | Consulta parcial de histórico/evidências | Apenas conclusão/evidência textual local; execução e storage reais pendentes |
| Rotinas: criação/edição/duplicação/exclusão/substituição de checklist | Leitura de modelo, frequência, responsável/checklist | Protótipo genérico local; fluxos reais e rollback de checklist pendentes |
| Rotina: marcar item, confirmar globalmente, observação/foto | Item separado da confirmação global | Independência validada localmente; foto real não testada |
| Gestão do dia e navegação de período | Hoje, atrasadas e itens sem prazo; calendário atual explicitado | Histórico sem execução não prova atraso; não reconstruído automaticamente |
| Relatórios/dashboard de origem | Resumos de itens separados dos formulários; dashboard original restrito | Não substituir fórmulas, nem somar universos diferentes |
| Formulários/construtor/respostas/equipe | Páginas originais preservadas | Sem duplicação; callback de respostas vazio preexistente em Operacional permanece pendente |
| Atualização e notificações | Consulta paginada/refetch, erro parcial, retry | Frescor difere do realtime original; nenhuma notificação real executada |

### Inconsistências que impedem habilitar comandos reais

1. **Conclusão de tarefa recorrente por caminhos diferentes:** o modal salva usando atualização genérica; o Kanban usa atualização de status que também cria próxima ocorrência. Não são comportamentos equivalentes.
2. **Recorrência original client-side:** não há reserva atômica nesse caminho; repetição/concorrência pode duplicar a próxima tarefa. O helper captura erro e o chamador mostra aviso de próxima ocorrência, sem read-back garantido. A proteção local não altera esse risco real.
3. **Datas legadas de recorrência:** o hook original usa parsing de data com `new Date(string)`; o candidato local usa construtor local existente. Comparação por timezone ainda precisa ser homologada antes de substituição.
4. **Evidências de atividade:** detalhe atual consulta por atividade, não por data de execução; pode mostrar histórico/anexos de outras ocorrências. Deve ser explicitamente apresentado como histórico integral ou ganhar contrato por execução numa etapa aprovada.
5. **Rotinas antigas:** frequências não comprovadas, confirmações globais duplicadas e responsáveis textuais não devem virar calendário/identidade definitiva. Continuam a verificar.
6. **Paridade incompleta:** equipe, formulários, operações em lote, cancelamento com motivo, reabertura, arquivos e formulários FU especializados não têm comandos equivalentes na consolidada.

Nenhuma dessas inconsistências foi corrigida alterando páginas originais, dados ou fluxos produtivos nesta entrega.

## 6. Experiência e verificações

- Desktop **1280×1800**, tablet **768×1024**, celular **390×844**: laboratório, detalhes e formulários revisados; zero overflow horizontal da página.
- Ajustado somente o espaço superior do laboratório para não ocultar o cabeçalho sob a faixa de teste CRM 2.0.
- Tema CRM 2.0 confirmado; tokens existentes, Inter, raio zero e controles compactos preservados. Nenhuma alteração global de paleta ou visual original.
- Criar/editar, selecionar responsável, confirmar/cancelar, campos acessíveis, Tab/Shift+Tab e Escape exercitados. Escape fecha formulário. Foco de retorno e leitor de tela real não foram certificados exaustivamente.
- Axe WCAG 2 A/AA e 2.1 AA: zero apontamentos no estado inicial do laboratório e nos formulários de edição tablet/celular examinados. Não é certificação de acessibilidade de todas as páginas.
- Vazio, carregamento local, confirmação, arquivadas, histórico e troca de unidade observados. Erro de entrada inválida/rollback testado automaticamente; indisponibilidade real do engine/fechamento concorrente não foram exaustivamente exercitados.
- O carregamento inicial do engine local apresentou falha na primeira reprodução; corrigido com assets WASM/data explicitamente servidos pelo Vite. Repetição do mesmo fluxo final: zero erros JavaScript.
- Consulta real das cinco unidades e retorno à consulta aprovados na rodada final. `/tarefas?visual=original` abriu com tema original; `/operacional?visual=original` abriu com as quatro abas existentes.

## 7. Regressões e critérios de publicação

Execução seletiva com Bun em nove arquivos: laboratório, composição/escopo consolidado, unidades dos relatórios, restrições de páginas, visual isolado, paginação, janelas operacionais e regras FU técnica/gerencial.

Resultado final: **87 testes aprovados, zero falhas, 177 asserções em nove arquivos**. Compilação automática: **build OK**. Navegador final: zero erros JavaScript e zero chamadas proibidas tentadas. A execução de testes usa somente bancos locais descartáveis.

**Bloqueios de publicação:**

1. Sessões legítimas dos perfis operacionais ainda indisponíveis; autorização real não homologada.
2. Ambiente hospedado com esquema/políticas/funções/storage reais e agendas isoladas ainda não preparado nesta etapa; o laboratório local não o substitui.
3. Mapeamentos oficiais de Aflitos/Santa Cruz para formulários/pendências e cobertura de equipe/vínculos não disponíveis.
4. Definir contrato único de conclusão/recorrência com confirmação de persistência e idempotência, sem efeitos reais durante testes.
5. Homologar os comandos e grupos de paridade ainda ausentes; tratar evidências por atividade/ocorrência explicitamente.
6. Aprovação funcional final e autorização de publicação separadas.

**Conclusão:** consulta preservada e preparação local segura concluída; fluxos locais descritos validados, mas Gestão Operacional **não está apta para publicação ou substituição das páginas originais**.

## Referências técnicas

- Entrada de consulta: `/design-system-teste/gestao-operacional?visual=crm2`.
- Laboratório: `/design-system-teste/gestao-operacional/homologacao?visual=crm2`.
- Adaptador local: `src/lib/gestaoOperacionalLaboratorio.ts`; carregador de engine: `gestaoOperacionalLaboratorioBrowser.ts`; tela: `src/pages/GestaoOperacionalLaboratorio.tsx`.
- Persistência/notificação/recorrência original: `src/hooks/useTarefasData.ts:128–319`; dois caminhos de conclusão: `src/pages/GestaoTarefas.tsx:66–84`.
- Histórico/evidências da consulta: `src/components/operacional/OperacionalDetalheConsulta.tsx:33–49`.
- Documento anterior: `docs/gestao-operacional/validacao-versao-isolada.md`.
- Decisão de arquitetura: laboratório de comandos usa banco local descartável e adaptador independente da consulta; não é réplica de produção nem mecanismo de autorização, para impedir que homologação visual permita mutações reais.