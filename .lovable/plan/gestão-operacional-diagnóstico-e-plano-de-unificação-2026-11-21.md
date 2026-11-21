# Gestão Operacional — diagnóstico e plano de unificação

## Objetivo e limites

Criar uma única experiência de **Gestão Operacional** com Hoje, Tarefas, Cronograma, Rotinas e Relatórios, seguindo o EVO CRM 2.0, **somente em ambiente de teste**. Preservar `/tarefas`, `/operacional`, as telas EVO OPS e todos os dados, históricos, integrações e regras atuais.

Esta entrega apresenta o diagnóstico e o plano. A implementação começa depois da aprovação. Não inclui publicação, migração de dados, novas tabelas, alteração de permissões, exclusão de registros ou implantação de funções.

## Diagnóstico resumido

Auditoria da branch e dos metadados do banco ativo, somente leitura. Detalhamento e referências em `docs/gestao-operacional/diagnostico-unificacao.md`.

- `/tarefas` usa `tasks`, com Kanban, lista, calendário, recorrência e histórico; inclui também FUs protegidos de matrícula, técnico e gerência.
- `/operacional` já reúne cronograma, rotinas, Gestão do dia, indicadores e formulários. Gestão do dia e EVO OPS reutilizam atividades/rotinas, mas não incorporam `tasks`.
- A unificação é de navegação/apresentação: não fundir tabelas nem reativar a antiga `/gestao-operacional`, hoje redirecionada ao Dashboard.
- Cronograma/execuções usam vínculos de funcionário e escopo de setor; tarefas/rotinas usam responsáveis textuais e regras de unidade diferentes. Não transformar nome em identidade nem filtros em novas permissões.
- Execução OPS é única por atividade/data; checklist, envio, resposta e pendência não são tarefas adicionais. Rotinas não têm unicidade de ocorrência comprovada no esquema consultado.
- Preservar histórico e notificações EVO OPS de tarefas, WhatsApp de rotinas, formulários, callbacks Telegram, gatilhos de FU e agendas existentes; nenhuma rotina automática foi executada.

## Riscos e condições

1. Contar uma única vez cada origem/ocorrência; alertas vinculados não duplicam o item. Não somar totais de telas com universos distintos.
2. Colaboradores sem vínculo explícito ficam sem atribuição individual comprovada; não conciliar por nome/telefone.
3. Preservar as regras de recorrência; concluir checklist não confirma automaticamente a rotina. Envio não conclui FU.
4. Respeitar papel persistido, páginas autorizadas e unidades permitidas em cada aba. Políticas de setor e itens de rotina têm assimetrias documentadas; não alterar RLS nesta etapa.
5. Cache por usuário/unidades/período, descarte de respostas antigas e unidade explícita da ação; erro ou leitura parcial nunca aparece como zero completo.
6. Tema CRM 2.0 isola apresentação por sessão, **não o banco**: prévia compartilha produção. Dados reais ficam somente leitura; testes de gravação/anexos/notificações usam transporte inerte ou banco de teste comprovadamente isolado.
7. Lacunas preexistentes ficam visíveis no relatório: ação de respostas com callback vazio; evidência exigida no hook sem homologação equivalente no servidor; permissões de todas as fontes dos relatórios ainda não certificadas ponta a ponta.

## Versão proposta

Entrada dedicada: `/design-system-teste/gestao-operacional?visual=crm2`, autenticada e fora do menu normal. A página original de teste e o visual padrão permanecem disponíveis.

- **Hoje:** tarefas com prazo de hoje e atrasadas, ocorrências de atividades/rotinas e pendências acessíveis; total sem duplicidade e detalhe com origem preservada.
- **Tarefas:** reutilizar Kanban, lista, calendário, responsáveis, prioridades, arquivamento e histórico. Não remover estados como “Aguardando”.
- **Cronograma:** reutilizar programação semanal, turnos, setores, responsáveis e formulários associados; separar a apresentação das rotinas sem duplicar sua origem ou seu cálculo.
- **Rotinas:** reutilizar lista/visões e detalhes de recorrências, checklists, confirmações e evidências. Diferenciar rotina de item do checklist.
- **Relatórios:** reaproveitar os indicadores existentes e acrescentar resumos dos itens normalizados quando a cobertura estiver comprovada; não misturar índice de formulários com percentual de tarefas concluídas. Seções restritas mantêm as permissões anteriores.
- **Formulários e equipe:** manter acesso às funcionalidades já existentes por ação secundária/contextual, respeitando os gates atuais; não perder o construtor nem a consulta de respostas durante a reorganização.
- **Filtros:** unidade/rede limitada às unidades permitidas; setor, colaborador e período com indicação clara da cobertura. Rede significa conjunto autorizado, nunca acesso extra.

## Etapas após aprovação

1. Preparar a rota isolada e componentes de conteúdo reutilizáveis, evitando `Layout` duplicado; preservar comportamento padrão das páginas originais.
2. Criar um adaptador de apresentação, sem tabela nova, com identidade `origem + id + ocorrência` quando aplicável; manter status original e campos de cobertura. Reutilizar as consultas existentes, compartilhar resultados e carregar detalhes sob demanda.
3. Montar as cinco abas e filtros no tema CRM 2.0, mantendo indicadores, históricos e evidências rastreáveis até a origem.
4. Demonstrar leituras reais autorizadas sem mutações; usar dados/transporte exclusivamente de teste para exercitar salvar, concluir, recorrências, anexos e falhas. Não invocar notificações reais.
5. Entregar relatório de testes, paridade, limitações de identidade/permissões e comparação com as páginas originais. Publicação e substituição continuam dependentes de homologação e autorização separada.

## Critérios de homologação

- Uma atividade vista em múltiplas abas conta uma vez por ocorrência; pendência vinculada não duplica o item e checklist não infla total de rotinas.
- Todas as visões originais e históricos seguem acessíveis; nenhum envio, confirmação FU ou geração recorrente ocorre no carregamento.
- Trocas de usuário/unidade/rede/período não reaproveitam resultado fora do escopo; acesso direto à rota não contorna restrições individuais.
- Testar cinco papéis persistidos e os perfis operacionais derivados sem conceder privilégios; homologação real fica marcada como pendente quando não houver sessão autorizada.
- Verificar desktop, tablet e celular: abas, filtros, Kanban, tabelas, calendário e modais, sem sobreposição/rolagem horizontal da página; rolagem interna de quadros/tabelas permanece possível.
- Estados carregando, vazio, erro parcial, retry e confirmação exercitados; nenhum indicador inventado, registro excluído ou notificação enviada.

## Estado desta entrega

Diagnóstico e plano apenas: nenhuma interface construída, teste funcional executado, dado alterado, função implantada ou frontend publicado. Implementação isolada aguarda aprovação deste plano; homologação real depende de sessões autorizadas e de isolamento comprovado para mutações.
