# Leitura de serviço — verificação de disponibilidade

Pedido de 22/11/2026, 23:23 UTC. Esta etapa não homologou consultas reais.

## Evidências

- Snapshot somente leitura EVO OS `ff6e0414`: o leitor existente encaminha a ação de emissão a `crmServiceProvision`. O segredo é gerado no servidor OS e devolvido apenas ao solicitante servidor, com `no-store`; chamadas com cabeçalhos de navegador são recusadas.
- O registro chama `crm_direct_admin_gate`, exigindo sessão administrativa legítima e MFA. A autorização do pedido não substitui essa autenticação.
- A lista de nomes de secrets CRM não contém `EVO_OS_SERVICE_API_KEY`. Nenhum valor de secret foi consultado.
- A conexão de workspace com nome EVO OS é do tipo Telegram: não fornece autenticação administrativa do leitor.
- O catálogo MCP do OS não anuncia emissão de credenciais. O snapshot de código não comprova implantação remota nem concede uma sessão OS.
- A sessão de navegador disponível pertence ao CRM e está desconectada; não existe nesta execução uma sessão administrativa OS com segundo fator disponibilizada para a emissão. Não mintar sessão CRM para tentar autenticar no OS.

## Bloqueio mínimo

Disponibilizar o procedimento autenticado no OS que permita autorizar a emissão com segundo fator e entregar o resultado diretamente a armazenamento protegido do CRM. A ferramenta de formulário de secrets exige entrada humana; não atende, sozinha, à exigência de entrega direta entre servidores sem exibição. Não gerar uma chave antes de haver um destinatário seguro e não reutilizar API Key pessoal, chave administrativa, ES256 ou credenciais de outro serviço.

O código de emissão existe no snapshot; sua execução protegida e a gravação direta no cofre CRM não estão disponíveis/comprovadas nesta sessão. Não afirmar que o OS não implementou a emissão.

## Resultado

- Credencial emitida/protegida nesta etapa: não.
- Conexão sem sessão: não homologada.
- Consultas homologadas: 0/12; correspondência/cobertura não verificadas.
- Integração atual: não modificada; não retestada com dados reais.
- Renovações, Treinos e Aniversariantes: preparações anteriores preservadas, não concluídas como automações conectadas.
- Ausentes +7: preparação não localizada; implementação depende da homologação, conforme ordem do pedido.

Após desbloqueio: testar somente leitura nas três unidades autorizadas, negar Aflitos/Santa Cruz, respeitar janelas e paginação independente de treinos, limites e metadados da fonte, e bloquear ações de aniversário sem contato ligado por identidade estável. Só então concluir as quatro preparações, desligadas.

Nenhuma alteração funcional, implantação, emissão de credencial, gravação operacional, alteração de agendamento, coleta OS, mensagem ou publicação foi realizada.

## Revalidação do pedido de emissão segura — 22/11/2026 23:25 UTC

Inspeção do mesmo snapshot, sem requisição ao emissor e sem leitura de valores de secrets.

### Procedimento administrativo localizado

Na tela **API direta EVO CRM** do OS, o administrador legítimo pode usar **Segundo fator (obrigatório)**, informar o código do aplicativo autenticador e clicar **Confirmar**. A tela chama a verificação MFA e mostra **Confirmado (aal2)** quando a sessão está elevada. Se ainda não houver fator, existe **Cadastrar aplicativo autenticador**. Esse procedimento foi localizado no código, não executado nem comprovado no domínio nesta sessão.

**Não clicar em Gerar chave de acesso nessa tela:** o botão usa a emissão pessoal legada, restrita a Setúbal, e mostra a chave no navegador. Não é a emissão de serviço solicitada.

### Emissor existente e limites

- O emissor de serviço rejeita chamadas de navegador, exige sessão administrativa válida e devolve o segredo somente ao servidor solicitante, sem cache.
- O registro valida administrador ativo, termo, MFA e sessão persistida; o escopo de serviço é limitado a Setúbal, Boa Viagem e Madalena, com operações de leitura. Essas regras não foram modificadas.
- A confirmação do segundo fator sozinha não implementa o transporte da autorização ao solicitante servidor nem a gravação do resultado no cofre CRM.
- O snapshot é somente leitura: este chat não pode implantar a ponte no OS. A implantação remota do emissor não foi verificada.

### Recurso exatamente faltante

Uma **ponte de provisionamento autenticada, implantada e autorizada**, que receba a autorização da sessão administrativa OS com MFA, invoque o emissor existente do lado servidor e entregue sua resposta diretamente a uma operação de escrita no armazenamento protegido CRM sob o nome `EVO_OS_SERVICE_API_KEY`. Essa operação precisa confirmar armazenamento sem devolver o segredo, sem registrar corpo de resposta e sem usar credenciais administrativas nas leituras seguintes.

As ferramentas disponíveis não fornecem essa ponte nem uma operação documentada de gravação entre servidores no cofre: o formulário de secrets exige entrada humana, e a ferramenta de gravação por valor exigiria transportar a chave nos argumentos do agente. Ambas são incompatíveis com a exigência deste pedido. A CLI consultada não anuncia escrita de secrets. Não substituir por chave pessoal, secret de outro serviço, gravação em tabela ou cópia manual.

**Interrupção antes da emissão:** nenhum pedido de geração foi enviado. A lista protegida de nomes continua sem `EVO_OS_SERVICE_API_KEY`.

### Resultado desta etapa

- Autorização administrativa realizada: NÃO.
- Credencial emitida: NÃO.
- Segredo armazenado no CRM: NÃO.
- Primeira leitura sem sessão: NÃO.
- Impedimento: ponte de autorização/provisionamento e permissão de escrita direta no cofre ainda não disponíveis/comprovadas.

Somente documentação foi alterada. Integração, 18 agendamentos, cinco abas e FU não foram modificados; sem ativação, mensagens ou publicação.

## Receptor servidor CRM — pedido de 22/11/2026 23:28 UTC

### Limitação confirmada na documentação oficial

A documentação do Lovable Cloud descreve secrets como valores protegidos injetados nas funções para uso em execução. Não documenta uma API de escrita de secrets acessível pelo servidor da aplicação, nem uma operação de provisionamento de secrets entre servidores na API Lovable. Portanto, não há suporte documentado disponível para implementar o receptor com gravação direta em `EVO_OS_SERVICE_API_KEY`.

Referências oficiais consultadas:
- https://docs.lovable.dev/features/secrets
- https://docs.lovable.dev/features/edge-functions
- https://docs.lovable.dev/integrations/lovable-api
- https://docs.lovable.dev/api-reference/introduction

Não é uma falha do emissor OS nem se resolve concedendo MFA: o bloqueio está na operação de gravação no destino exigido. Não usar token pessoal de gerenciamento, interfaces não documentadas, gravação em tabela, arquivo de ambiente ou variável temporária para simular o cofre.

### Procedimento administrativo oficialmente suportado

1. O administrador acessa o projeto CRM em **Settings → Secrets**. A inclusão usa **Add secret**; também existe o formulário protegido de inclusão pelo chat, no qual o valor não passa pelo agente ou pela conversa.
2. Para uma futura inclusão autorizada, o nome é `EVO_OS_SERVICE_API_KEY`. O valor precisaria ser fornecido pelo administrador no formulário protegido; nenhum valor deve ser colado no chat, registrado em relatório ou adicionado ao código. Nenhum formulário foi aberto nesta etapa.
3. Para rotação futura, o administrador substitui o valor pela operação de atualização protegida. A revogação da credencial deve ocorrer no emissor OS; apagar o secret do CRM não revoga a chave na origem. Não alterar credenciais existentes.

**Limite importante:** esse mecanismo administrativo envolve entrada humana em um formulário no navegador. Ele não atende à exigência anterior de que a chave nunca passe pelo navegador e não constitui transferência direta entre servidores. Não solicitar emissão pelo OS nem usar sua tela de geração pessoal para contornar esse limite. O atual emissor de serviço OS só entrega a chave ao servidor solicitante; também falta um meio aprovado para entregar esse valor ao administrador se o fluxo manual vier a ser autorizado.

### Procedimento OS após resolução do bloqueio

Antes de qualquer emissão, deve existir uma operação oficialmente suportada de gravação direta no cofre, ou autorização explícita para um procedimento administrativo compatível com entrada humana e entrega segura ao administrador. Depois disso:

1. O administrador OS confirma o segundo fator na sessão legítima; códigos MFA permanecem exclusivamente no OS.
2. Um solicitante servidor autenticado usa o emissor administrativo já existente, sem alterar suas regras, para o escopo de leitura Setúbal/Boa Viagem/Madalena.
3. A emissão só prossegue com o destino de armazenamento pronto. O mecanismo deve comprovar identidade do emissor e autorização administrativa, consumir autorização de uso único e rejeitar repetição antes de aceitar a chave; isso ainda não está implementado no CRM.
4. A chave é guardada pelo mecanismo aprovado sem respostas contendo o valor ou logs do corpo. Somente após confirmação do armazenamento é realizada a primeira leitura independente de sessão pessoal, verificando o modo service.

### Validação e resultado

- Receptor seguro implementado: NÃO.
- Autenticação entre servidores validada: NÃO.
- Gravação protegida disponível: SIM pelo procedimento administrativo oficial; NÃO pelo receptor servidor solicitado.
- Pronto para emissão real: NÃO.
- Teste isolado com credencial fictícia: não executado, pois não existe receptor funcional; um mock de armazenamento não comprovaria escrita no cofre real.
- Bloqueio restante: ausência de API oficial disponível para escrita de secrets pelo servidor e de fluxo de entrega compatível com a exigência de não passar pelo navegador.

Nenhum endpoint receptor foi criado, nenhum secret foi criado/alterado e nenhuma chave operacional foi emitida. Somente documentação; integração, 18 agendamentos, cinco abas, FU e publicação preservados.