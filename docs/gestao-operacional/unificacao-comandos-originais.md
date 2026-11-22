# Gestão Operacional — composição dos comandos originais

22/11/2026. **Parcial: composição de interface concluída em desenvolvimento; comandos hospedados permanecem bloqueados. Sem publicação.**

## Concluído

- Aba Comandos na página de teste existente, reutilizando `GestaoTarefas` e `Operacional` com apresentação incorporada, sem segundo menu lateral ou novos modelos de dados.
- Os próprios formulários/callbacks de criar, editar, atribuir e concluir estão conectados aos hooks originais. Isso é composição dos comandos existentes, não prova de persistência real: o cliente herdado da rota de teste recusa insert/update/upsert/delete, RPCs, funções externas e storage.
- Kanban, lista, calendário, exportação, recorrência, comentários, checklist, histórico, cronograma, rotinas, execução, arquivos, formulários FU e construtor continuam sendo os componentes originais. Nenhuma reimplementação do laboratório, tabela, migração, integração ou automação.
- Ver respostas deixa de ser callback vazio: lista paginada, conteúdo por pergunta, carregamento, vazio, falha/retry e navegação. Consulta exige sessão/papel confirmado, acesso admin já exigido pela aba original, permissão de `/operacional`, formulário e unidade autorizada; filtros por formulário e unidade e chave de consulta por usuário/unidade/página.
- Troca de usuário/unidade remonta a composição; Comandos fica indisponível para rede ou unidade diferente da seleção global. Gestão do dia incorporada usa a unidade global, sem seletor independente. As políticas hospedadas continuam decidindo acesso, sem modificações.
- Recusa de salvamento mantém entradas e modal abertos. Resolvido o erro JavaScript reproduzido na primeira tentativa de salvar com cliente bloqueado.
- Cadastro de equipe no modo de teste lê campos sem telefone diretamente da tabela já protegida; não executa a RPC original. A consulta de grupos externos no construtor fica desabilitada. Os caminhos originais fora do contexto de teste mantêm seu cliente e comportamento.

## Validações novas realizadas

- 11 testes direcionados, 21 asserções, zero falhas: bloqueio de criar/editar/atribuir/concluir/excluir, arquivos, funções/RPC, preservação das leituras e do cliente original; recusa de unidade não autorizada/sem sessão/sem permissão e paginação sem sobreposição.
- Chromium 1280×1800, sessão legítima admin; apenas respostas das tabelas operacionais interceptadas com dados fictícios, sem copiar registros reais. Catálogo/autorização da sessão não foram simulados.
- Formulário original Nova Tarefa: preenchido; Salvar recusado; modal permanece e nada persistido.
- Editar Tarefa: título e status Concluída alterados no formulário; Salvar recusado, tarefa não recebe baixa.
- Formulários → Ver respostas: conteúdo sintético aparece na tela; a requisição contém simultaneamente formulário e unidade. Construtor original abre sem chamar lista externa de grupos.
- Rodada final: zero erros JavaScript, zero tentativas de escrita/storage/funções operacionais alcançando a barreira independente do navegador. Leituras de sessão/autorização explicitamente permitidas; não são gravações.
- Compilação automática OK; `git diff --check` sem apontamentos.

Esses testes demonstram composição e recusa segura, **não** criação/edição/conclusão persistidas, integração real ou permissões reais de outros perfis. Testes antigos aprovados não foram repetidos. Primeira rodada encontrou recusa sem tratamento e RPC de equipe retida pela barreira; ambos corrigidos antes da rodada final.

## Bloqueios restantes

1. Homologação de gravações, recorrência hospedada, arquivos privados e notificações não pode ocorrer na prévia compartilhada sem alterar produção. Nenhum ambiente com esses limites comprovados está disponível; nenhum novo ambiente foi criado ou solicitado.
2. Permissões por perfil e recusas reais entre unidades ainda precisam de sessões legítimas e contexto autorizado sem efeitos em produção; testes puros e admin não comprovam RLS ponta a ponta.
3. Modal e Kanban originais continuam com caminhos diferentes de conclusão/recorrência. O comando atômico do laboratório não foi transferido ao servidor; reutilizar interfaces não corrige essa divergência. Sua correção hospedada precisa de contrato e autorização próprios.
4. Persistência de atribuição, lote, séries, fotos, expiração/exclusão, FU/elegibilidade e histórico por ocorrência ainda não homologados. Não foram executados para suprir a lacuna.
5. Cobertura de formulários/equipe de Aflitos e Santa Cruz permanece sem comprovação oficial. Nada foi vinculado automaticamente.
6. Remoção dos menus/rotas antigos aguarda homologação: `/tarefas` e `/operacional` permanecem funcionais; `/gestao-operacional` mantém seu redirecionamento anterior. A aba Comandos existe somente na rota DEV; não foi disponibilizada em produção.

**Não declarar unificação operacional concluída nem apta à substituição.** Os bloqueios são específicos das validações/mutações reais, não do restante do desenvolvimento seguro.