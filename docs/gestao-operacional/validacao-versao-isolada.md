# Gestão Operacional — versão de consulta isolada

## Resultado — 21/11/2026

Implementada na prévia a entrada `/design-system-teste/gestao-operacional?visual=crm2`, acessível pela página de teste CRM 2.0. A rota adicional existe apenas em desenvolvimento; o menu normal e `/tarefas`, `/operacional`, `/gestao-operacional` e EVO OPS permanecem com seus destinos atuais. Nenhuma publicação, migração, função implantada, registro excluído ou automação executada.

**Estado: pronta para revisão da experiência de consulta, não homologada para substituir as páginas ou habilitar gravações.**

O tema é isolado por sessão; o banco continua sendo o mesmo da produção. A nova experiência não tem comandos de salvar, concluir, excluir, criar, reatribuir ou enviar, nem geração no carregamento. As ações originais continuam nas páginas originais, sem serem modificadas.

## Implementado

- **Hoje:** reúne tarefas de hoje/atrasadas/sem prazo ainda abertas, ocorrências de atividades e rotinas e pendências acessíveis, com indicação da origem.
- **Tarefas:** reutiliza Kanban, lista, calendário e exportação; inclui consulta de responsáveis, prioridades, situação original, prazo, arquivadas, checklist, histórico e comentários. Arrastar e alterações ficam desabilitados na versão de consulta.
- **Cronograma:** programação semanal por atividade, data, horário, setor, turno e responsável, com navegação entre semanas do período e consulta aos detalhes. Rotinas não são duplicadas nesse quadro.
- **Rotinas:** consulta dos modelos ativos, frequência, responsável, checklist e confirmação global, com observações/evidências existentes. Itens de checklist não concluem automaticamente a rotina. Modelos sem ocorrência no período continuam consultáveis.
- **Relatórios:** resumos por unidade, setor e colaborador com identidade explícita; indicadores originais de formulários reutilizados apenas para admin com acesso à página operacional, em modo de consulta, com unidades delimitadas. As fórmulas existentes permanecem as mesmas; os universos de formulários e itens operacionais são separados.
- Filtros de busca, unidade/rede autorizada, setor, identidade de colaborador, situação, prioridade e período; última leitura, carregamento, vazio, erro parcial e retry.
- Links às páginas originais preservam o acesso aos comandos, equipe e formulários. O construtor não foi duplicado; a lacuna antiga do callback de respostas não foi reescrita nesta fase.

## Identidade, cobertura e segurança

- Chave de apresentação por origem/UUID e data de ocorrência quando aplicável; uma atividade em mais de uma aba conta uma vez por ocorrência.
- Pendência vinculada à origem não acrescenta um segundo item ao total. Pendências resolvidas são excluídas dos alertas abertos.
- Tarefas e rotinas com responsável textual **não são vinculadas por nome ou telefone** ao funcionário. Relatórios individuais incluem apenas o vínculo explícito da atividade; itens sem identidade são separados.
- Recorrências usam o predicado existente da Gestão do dia, extraído sem mudança de comportamento. Frequências cujo calendário não está comprovado (como mensal/quinzenal) e confirmações globais duplicadas ficam “a verificar”, fora do total confirmado.
- Programação passada sem execução persistida não é tratada como atraso histórico comprovado. A programação atual pode ser exibida no período, mas sua cobertura passada fica em revisão; nenhuma reconstrução fictícia do histórico.
- Fonte de execução que falha não transforma atividades ou rotinas em pendentes/atrasadas falsos; totais consolidados são indisponíveis quando há falha parcial.
- Consultas da nova composição usam usuário, escopo e período na chave; não persistem registros em armazenamento do navegador, não reaproveitam resultados de outra unidade/conta e não ampliam RLS. Paginação existente impede publicar resultados truncados como totais completos.
- Restrição individual de `/tarefas` libera apenas fontes de tarefas; `/operacional` libera suas fontes. A rota adicional não equivale a nova concessão de acesso.
- `operacional_pendencias` **não possui `unidade_id` no esquema ativo**: utiliza `unidade` textual. A implementação utiliza o catálogo de unidades dos formulários e os aliases legados comprovados (`ZONA NORTE`/`ZONA SUL`), sem inferir nomes de pessoas. Unidades sem mapeamento de formulário mantêm alerta de cobertura incompleta, não um total fictício.
- Histórico e evidências são lidos sob as políticas atuais, a partir dos IDs efetivamente carregados. Detalhes de formulários no modo de teste têm catálogo fechado de tabelas e filtro explícito de unidade.

## Testes executados

**46 testes Bun aprovados, zero falhas**, em seis arquivos selecionados:

- identidade/ocorrência, ausência de dupla contagem e ligação de pendências;
- checklist independente da confirmação global;
- duplicidade de confirmação, frequência não comprovada e histórico sem execução;
- preservação do estado original e exclusão apenas visual de arquivadas;
- isolamento de unidades, rede autorizada e restrições de páginas;
- cinco perfis de apresentação em testes puros (admin, coordenador, gerente, comercial, recepção);
- datas, aliases de unidades, paginação completa e regressões do visual/permissões anteriores.

Execução seletiva:

```text
bun test ./src/lib/gestaoOperacionalTeste.bun.test.ts ./src/lib/operacionalEscopoRelatorios.bun.test.ts ./src/lib/paginasPermitidas.bun.test.ts ./src/lib/visualTeste.bun.test.ts ./src/lib/fetchAllRows.bun.test.ts ./src/hooks/gestaoOperacionalJanelas.bun.test.ts
```

**Navegador com sessão já autorizada**, papel persistido consultado: `admin`. Nenhuma conta criada, privilégio elevado ou sessão de outro usuário obtida.

- Cinco abas abertas em desktop 1280×1800, tablet 768×1024 e celular 390×844; nenhuma rolagem horizontal da página. Quadros/tabelas mantêm rolagem interna.
- Consulta real, busca sem resultados, alternância Kanban/lista/calendário, detalhe/histórico desktop e celular, relatórios de formulários carregados, troca de unidade e retorno ao visual original.
- Linhas reais de tarefas visíveis no recorte sem arquivadas e sem filtros: **Setúbal 227, Madalena 127, Boa Viagem 79**. Esses números são registros lidos nesse estado da interface, não tarefas de hoje nem métricas de produtividade.
- Falha 503 de tarefas induzida exclusivamente no transporte local do navegador: alerta parcial visível, fonte não apresentada como zero, recuperação após retirar a interceptação e clicar novamente. Nenhum mock inserido no aplicativo ou produção.
- Zero escritas de tabelas observadas; zero cartões arrastáveis e zero botão Salvar na nova consulta. Zero erros JavaScript; a única falha HTTP observada no fluxo consolidado foi o 503 local intencional.
- `/tarefas?visual=original` abriu normalmente (unidade original selecionada Aflitos, 14 linhas na lista) e `/operacional?visual=original` preservou as quatro abas. Isso verifica navegação/preservação, **não uma paridade exaustiva entre todos os filtros das páginas originais**.
- Compilação automática final: **build OK**; inconsistências de tipagem encontradas durante a implementação foram corrigidas antes da entrega.

## Limites e pendências para homologação

1. **Perfis limitados reais:** apenas sessão admin estava disponível. Testes puros de cinco perfis não certificam permissões reais de recepção/comercial/coordenador/gerente; requer sessões legítimas autorizadas.
2. **Fluxos de gravação:** a composição entregue é somente consulta. Criar/editar/concluir, recorrências concorrentes, upload de evidências, confirmações e notificações não foram exercitados nela, nem habilitados. Exigem um ambiente de dados de teste comprovadamente isolado e homologação posterior; não foram simulados como se estivessem validados em produção.
3. **Cobertura das identidades e frequências:** textos de responsáveis não equivalem a cadastro autenticado; modelos antigos e frequências sem regra de ocorrência comprovada continuam sem atribuição/total definitivo. Não corrigir esses registros automaticamente.
4. **Unidades sem catálogo de formulários:** Aflitos e Santa Cruz não têm mapeamento oficial nesse catálogo; relatórios/pendências de formulários não são presumidos vazios. Necessário confirmar contrato de unidade antes de ampliar essa leitura.
5. **Paridade e experiência completa:** foi verificado o fluxo central de consulta e estados citados, mas não todos os filtros combinados, controles de formulários originais ou dispositivos reais. Históricos, evidências e restrições preexistentes de todos os perfis ainda exigem homologação completa.
6. **Publicação/substituição:** bloqueadas nesta entrega; nenhuma rota removida ou redirecionada. Aprovação separada é necessária após os pontos acima.

Não alterados: dados de origem, relações, RLS, papéis, triggers, agendas, integrações, credenciais, mensagens, formulários públicos, cálculos comerciais/financeiros, cobranças ou EVO OPS.