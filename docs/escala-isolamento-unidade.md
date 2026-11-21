# Escala — correção pontual do escopo de unidade

## Diagnóstico

O filtro próprio da página iniciava em `all` e permitia selecionar “Todas” ou uma unidade diferente da seleção global. A primeira consulta podia ocorrer sem unidade; respostas fora de ordem não eram descartadas. O formulário e as importações também ofereciam outras unidades. A troca no seletor global redirecionava a página ao Dashboard.

## Correção na prévia

- Escopo único: unidade global autorizada, sem parâmetro de URL ou filtro local independente.
- Leituras sempre com `unidade_id`; ausência de seleção não dispara leitura. Defesa adicional filtra a resposta pelo mesmo ID.
- Troca de unidade/conta remonta o estado: limpa linhas, rascunho, edição/exclusão e prévias de importação; respostas antigas e continuação de importações perdem autoridade.
- Cadastro, duplicação, texto, imagem e PDF usam a unidade selecionada. A unidade do formulário não pode ser trocada; texto com cabeçalho conhecido de outra unidade é recusado, não remapeado silenciosamente.
- Atualização/exclusão usam ID do registro **e** unidade; zero registros retornados não anunciam sucesso. Importações também delimitam a atualização pela unidade e não inserem após erro na consulta de existência.
- Apenas em `/escala`, trocar a unidade mantém a página aberta; o destino das demais páginas permanece o mesmo.
- Falha de leitura limpa a lista e apresenta nova tentativa.

## Backend auditado, sem alteração de permissões

RLS está habilitada em `escala`. SELECT exige sessão e papel admin persistido ou unidade de `get_user_unidades(auth.uid())`. INSERT/UPDATE/DELETE exigem sessão e admin ou `user_has_unidade_access`. UPDATE valida o registro existente e o destino. Há ainda política restritiva do termo de propriedade intelectual.

A seleção global é um recorte da interface, não uma nova permissão armazenada no servidor: admin e pessoas com várias unidades continuam autorizados a consultar suas unidades por requisição direta. Requisições de usuários sem autorização para determinada unidade são limitadas pelas políticas existentes. Não foi criado um bloqueio artificial de admin ou alterada a lista de acessos.

O processamento de imagem existente só interpreta imagem fornecida pelo usuário: não lê nem grava escalas. A persistência continua pela tabela autenticada sob RLS; essa função não foi alterada ou implantada.

## Validação

**26 testes aprovados, zero falhas:** isolamento da unidade, rascunhos/retornos antigos, importação estrangeira, cabeçalhos, regressões de páginas/visual e reprodução local em PostgreSQL das políticas vigentes.

Na reprodução local, usuário vinculado a Boa Viagem não lê, cadastra, atualiza, apaga nem transfere registros de Madalena/Setúbal. Admin preserva acesso às três. Esses testes não criam usuários nem gravam no banco hospedado.

**Navegador com sessão admin já autorizada:**

- Alternância Boa Viagem → Madalena → Setúbal → Boa Viagem, com ano “Todos”: **31 / 66 / 0 / 31** linhas, exclusivamente da seleção. Conferido visualmente e comparado aos totais reais auditados.
- Cadastro aberto com unidade automática e bloqueada; rascunho da unidade anterior limpo.
- Prévia de texto correta; texto estrangeiro recusado; seletor de imagem fixado à unidade. Nenhuma importação gravada ou chamada de IA executada.
- URL com unidade diferente não substitui a seleção global.
- Retorno de Madalena atrasado localmente não reaparece após selecionar Setúbal.
- Zero consultas da página à Escala sem filtro de unidade; zero escritas hospedadas e zero erros JavaScript.
- Consulta hospedada sem sessão: **401**, sem registros.
- Compilação automática final: **build OK**.

## Limites e entrega

Não foram salvas/excluídas escalas reais. A validação hospedada com perfil limitado não foi feita: a sessão disponível era admin; a proteção desses perfis foi auditada no servidor e exercitada em PostgreSQL local, não apresentada como homologação com conta real.

Nenhuma publicação, migração, alteração de escalas/vínculos/históricos/permissões ou implantação de função. Interface das demais páginas preservada.