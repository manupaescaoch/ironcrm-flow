# Consumidor API Key — candidato preparado

O consumidor existente `acompanhamento-oauth`, ação `ler_direto`, passa a ter autenticação API Key candidata. Endpoint HTTPS `LEITOR_OS`, contrato v2, filtros, paginação, normalização e cinco seletores são reutilizados. Nenhuma chamada de alunos ou implantação foi executada nesta preparação.

## Configuração exclusivamente servidor
- `EVO_OS_API_KEY`: credencial fornecida pelo responsável, somente pelo formulário seguro de Secrets. Não é solicitada nem criada automaticamente nesta etapa.
- `EVO_OS_CRM_AUTH_MODO`: ausente ou `api_key` seleciona o novo fluxo; `es256` seleciona o anterior para reversão explícita. Não há fallback automático.
- `EVO_OS_API_KEY_HABILITADO`: precisa ser exatamente `true`, além do controle existente `EVO_OS_DIRETO_HABILITADO=true`. Ausência do novo controle bloqueia leituras, mesmo se o anterior já estiver ligado. Nenhum controle foi alterado.

Somente Setúbal entra no escopo do piloto, intersectada com as permissões atuais obtidas no servidor. Outras unidades são recusadas, inclusive para administradores.

## Cabeçalhos e validações
`Authorization: Bearer` usa exclusivamente a credencial do servidor. `Content-Type: application/json`. `x-crm-user-ref` conserva a referência pseudonimizada do usuário autenticado e coincide com `crm_user_ref` no corpo. `x-crm-session-ref` conserva a referência SHA-256 da sessão persistida validada, sem enviar seu token nem seu UUID bruto. `x-crm-unit-ids` usa UUIDs OS autorizados separados por vírgula; neste piloto há apenas Setúbal.

Antes do envio: usuário verificado, sessão existente/não expirada, conta existente/não excluída/não bloqueada, papéis persistidos, acesso à página, unidade ativa, vínculos e bloqueios PI. Depois de receber dados, conta/sessão/escopo e controles são revalidados antes da entrega ao navegador. Nenhum valor da credencial entra em respostas ou diagnósticos. Transporte sem repetição, sem redirecionamento, com limites de tempo e tamanho já existentes.

## Limites
Testes são locais com identidades, credencial pública de teste e transporte fictícios; não comprovam aceitação remota da API Key. Implantação, gravação segura da credencial, autorização de ativação e uma consulta real posterior continuam pendentes. A função hospedada anterior não foi alterada. Código ES256 e OAuth legado permanecem disponíveis.

## Verificação realizada
17 testes/97 asserções aprovados: contrato e permissões existentes, novo bloqueio independente, escopo exclusivo de Setúbal, conta inativa, sessão ausente, cabeçalhos/corpo, cinco seletores e transporte fictício. O consumidor completo retornou 409 desligado, bloqueou conta/sessão inválidas antes de qualquer envio, respondeu 200 com uma resposta fictícia e recusou entregar dados após revogação da sessão. Não havia configuração ES256 no runtime fictício. Compilação automática OK; nenhuma consulta real ou credencial operacional foi usada.