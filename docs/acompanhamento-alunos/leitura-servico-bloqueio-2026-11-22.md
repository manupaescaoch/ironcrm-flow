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