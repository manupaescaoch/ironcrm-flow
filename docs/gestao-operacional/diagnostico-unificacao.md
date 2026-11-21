# Auditoria de unificação da Gestão Operacional — 21/11/2026

## Diagnóstico comprovado

Auditoria de código da branch e consultas somente leitura aos metadados do banco ativo em 21/11/2026; nenhuma automação executada. A leitura de políticas e funções comprova a configuração instalada, mas **não substitui homologação com sessões reais de cada perfil**.

### Sobreposições e diferenças

| Área atual | Conteúdo e origem | O que reaproveitar |
|---|---|---|
| `/tarefas` | Tarefas em `tasks`, com responsável por texto, setor, prioridade, prazo, recorrência, arquivamento e campos de FU | Kanban, lista, calendário, filtros, exportação e detalhes/histórico |
| `/operacional` — Cronograma | Programação em `cronograma_atividades`; a mesma tela já incorpora rotinas | Programação semanal, responsáveis, turnos, setores, replicação e detalhes |
| `/operacional` — Gestão do dia | `useOpsGestao` reúne atividades e rotinas; **não inclui `tasks`** | Situações do dia, resumo por unidade e execução |
| `/operacional` — Dashboard | Indicadores de formulários operacionais e cronograma; apresentação atualmente destinada ao admin | Relatórios existentes, mantendo fontes e gates |
| EVO OPS | Execução diária das atividades, comentários, anexos e notificações | Mesmos IDs, históricos e regras de execução, sem segundo fluxo |

O menu já chama `/operacional` de **Gestão Operacional**, enquanto a página se apresenta como “Operacional” e mantém “Tarefas” em outra entrada. A unificação deve começar pela navegação e composição, não pela fusão de tabelas.

Existe um arquivo antigo `GestaoOperacional.tsx` de indicadores gerenciais/comerciais, mas `/gestao-operacional` hoje redireciona ao Dashboard: **não reativar essa tela nem ocupar sua rota**.

### Dados, vínculos e contagem

- `tasks` tem `task_comments` e `task_history`; também guarda FUs ligados a leads/matrículas, com proteção específica. Uma tarefa de FU não pode virar uma execução genérica que confirme envio ou conclusão por outra via.
- `cronograma_atividades` referencia unidade, funcionário e formulário. `cronograma_funcionarios.user_id` é um vínculo explícito de identidade.
- `ops_execucoes` possui unicidade por **atividade + data de execução**. `ops_comentarios` e `ops_anexos` preservam o contexto da atividade/execução.
- `rotinas` tem checklist em `rotina_atividades`; `rotina_execucoes` distingue confirmação da rotina e de cada item. A auditoria não encontrou uma restrição única de ocorrência nesse conjunto: não presumir unicidade física nem contar todas as linhas como rotinas distintas.
- `cronograma_envios` referencia atividade, funcionário, formulário e resposta. **Envio, resposta e execução não são três tarefas diferentes.**
- `operacional_pendencias` possui identidade de origem (`source_tabela`, `source_id`, `categoria`) e unicidade desse trio: mostrar alertas vinculados sem somar novamente o item operacional correspondente.

### Permissões instaladas

- Tarefas e rotinas são lidas por admin ou vínculo de unidade; não possuem a mesma regra de setor do cronograma.
- Cronograma e execuções aplicam regras próprias de setor, responsável e criador; `ops_is_gestao` consulta os papéis persistidos. Usuário sem vínculo/setor ativo mantém a visibilidade de unidade prevista hoje.
- A função de setores lê vínculos ativos sem filtrar unidade, e políticas de itens de rotina têm ramos mais amplos para gestão. Essas assimetrias não autorizam expandir a nova tela: filtrar as origens pelas unidades permitidas e registrar a lacuna sem alterar políticas nesta etapa.
- Excluir tarefas é restrito a admin no banco; alterações de rotinas e cronograma têm regras diferentes. Reutilizar um botão não autoriza ampliar a operação.
- `operacional_pendencias` permite leitura para admin/coordenador, sem um predicado direto de unidade na política consultada: o consolidado precisa selecionar explicitamente apenas unidades autorizadas, sem ampliar acesso por apresentar “rede”.
- O bloqueio do termo por unidade continua aplicado nas tabelas operacionais relevantes.
- A rota de teste deve respeitar as restrições individuais de páginas originais: permissão para `/tarefas` não libera automaticamente Cronograma, Formulários ou Relatórios, nem o inverso.

### Automações e integrações que permanecem intactas

- Tarefas criadas/reatribuídas chamam `ops-notify-task`; conclusão de tarefa recorrente pode gerar a próxima ocorrência pelo fluxo existente.
- Criação de rotina chama `send-task-whatsapp`; confirmações/checklists e rotina diária possuem seus próprios fluxos. Não converter avisos de tarefas para WhatsApp nem substituir o canal de rotinas.
- Agendas consultadas estão ativas: `notify-task-deadlines` a cada 15 minutos, `send-cronograma-messages-every-3min` a cada 3 minutos e resumo operacional diário às 08h Recife. A consulta por nome não pretende listar todos os consumidores externos.
- Gatilhos instalados registram histórico de tarefas, alterações/criação de cronograma, execução e proteções de FU. Não copiar essas gravações para a nova tela.
- Formulários públicos, mensagens, callbacks Telegram, evidências e consumidores EVO OPS continuam usando a origem atual.

## Riscos e tratamento

1. **Dupla contagem:** atividade exibida no cronograma, Hoje, envio e relatório deve manter uma identidade de origem. Consolidar itens, não somar os totais dessas telas.
2. **Responsável ambíguo:** tarefas/rotinas têm nomes; cronograma usa identidade de funcionário. Não ligar pessoas automaticamente por nome/telefone. Filtros por colaborador usam vínculos explícitos onde existem; registros sem identidade ficam identificados como tal, sem atribuição fictícia.
3. **Recorrências diferentes:** não unificar os geradores nem reinterpretar frequências antigas. Preservar ocorrências calculadas pelas regras existentes; validar frequências diária, semanal, quinzenal e mensal antes de consolidar indicadores.
4. **Escopo divergente entre abas:** uma seleção local de unidade não pode gravar usando outra unidade do cabeçalho. Na prévia com dados reais, ações mutáveis permanecem bloqueadas; na homologação isolada, a unidade da ação será explícita.
5. **Cache e troca de sessão/unidade:** o `useOpsGestao` atual não inclui usuário na chave; vários loaders usam estado próprio e repetem leituras. O adaptador de teste deve ser identificado por usuário/unidades/período, descartar respostas antigas e compartilhar leituras sem modificar os loaders de produção nesta fase.
6. **Falso zero em falha:** rotina hoje pode ignorar erros retornados em consultas. A tela consolidada deve distinguir carregamento, falha parcial, desatualização e vazio confirmado; não chamar uma leitura parcial de total completo.
7. **Isolamento:** o tema CRM 2.0 é isolado por sessão, **não por banco**. A prévia atual compartilha o banco de produção; testes de salvar, concluir, anexar, excluir ou notificar exigem transporte inerte ou banco de teste comprovadamente isolado.
8. **Lacunas preexistentes:** a ação de respostas de formulários em `Operacional.tsx` usa callback vazio; a conclusão de itens não equivale à confirmação global da rotina; a exigência de evidência no hook não comprova validação equivalente no servidor. Não anunciar essas funções como homologadas nem corrigi-las silenciosamente fora do escopo.

## Referências técnicas auditadas

`src/pages/GestaoTarefas.tsx`; `src/pages/Operacional.tsx`; `src/App.tsx:463–515`; `src/components/Layout.tsx:83–84`; `src/components/cronograma/CronogramaTab.tsx`; `src/components/operacional/GestaoDiaTab.tsx`; `src/components/operacional/OperacionalDashboard.tsx`; `src/hooks/useTarefasData.ts`; `src/hooks/useRotinasData.ts`; `src/hooks/useOpsGestao.ts`; `src/hooks/useOpsExecucao.ts`; `src/contexts/VisualTesteContext.tsx`.

Metadados ativos consultados: colunas, chaves/relacionamentos, políticas das tabelas operacionais, funções `ops_is_gestao`/`ops_setores_do_usuario`/`ops_can_access_atividade`/`ops_can_execute_atividade`, nomes de gatilhos e agendas pertinentes. Não consultados secrets, comandos de agenda com credenciais nem registros pessoais.

**Limites desta etapa:** sem testes funcionais, mutações ou disparos; entrega de notificações, versões implantadas dos serviços e permissões ponta a ponta de todas as fontes dos relatórios não foram homologadas. A nova interface ainda não foi construída.