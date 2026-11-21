# Gestão Operacional — ambiente hospedado de homologação

21/11/2026. **Resultado: isolamento completo ainda não comprovado; comandos originais não executados.** Nenhuma expansão do laboratório, publicação, criação de ambiente, alteração de produção, cópia de pessoas ou credenciais realizada.

**Atualização de escopo — 21/11/2026:** manter o CRM 2.0 no projeto atual. A proposta anterior de criar Remix foi retirada por orientação do usuário; nenhum ambiente adicional será criado. A homologação que exige isolamento independente fica registrada como pendência específica, sem bloquear correções seguras ou o restante do desenvolvimento. Ver [continuidade no projeto atual](continuidade-projeto-atual.md).

## Resultado verificado

- Inventário da plataforma: existem três rascunhos anteriores com banco próprio de teste, mas estão desatualizados. Não foram atualizados, abertos para operações nem reutilizados como homologação segura.
- Documentação oficial de rascunhos: banco próprio parte da estrutura sem registros vivos; contas de produção e arquivos de storage não são copiados. Porém **rascunhos utilizam os valores reais de secrets e serviços conectados e não permitem valores de teste separados**. Banco próprio não satisfaz o isolamento solicitado de credenciais/integrações. Não criado um novo rascunho.
- Alternativa documentada: **Remix como projeto independente**, inicialmente não publicado, copia estrutura e funções, sem registros do banco, valores dos secrets, conexões de serviços ou agendamentos. Gera suas próprias chaves gerenciadas. Configurações de storage e parte das configurações de autenticação são copiadas. Isso descreve o comportamento esperado, não comprova o estado de uma cópia que ainda não foi criada.
- Remix preserva código, funções de banco, triggers e funções hospedadas. Endereços ou credenciais eventualmente fixados no código não são removidos automaticamente; funções copiadas podem ser implantadas durante a criação. Inicialização e controles de acesso devem ser inspecionados antes de usar comandos originais.
- Triagem estática por contagem, sem revelar valores: destinos HTTP aparecem em 19 arquivos de frontend, 106 de funções e 13 de migrações; 13 migrações contêm agendamento/chamada HTTP SQL e cinco contêm inserções de configuração. Essas ocorrências incluem referências normais e não provam que todas sejam conexões de produção ou secrets; impedem considerar a cópia automaticamente segura e desaconselham reaplicar a história de migrações sem revisão.
- Ferramentas disponíveis permitem listar/criar rascunhos, mas não criar Remix independente. A criação documentada ocorre na interface do projeto, por ação do usuário.

## Verificação dos cinco limites

| Limite | Estado nesta etapa |
|---|---|
| Banco | Bancos próprios dos rascunhos confirmados pelo inventário; cópia independente adequada ainda não criada nem inspecionada |
| Autenticação | Sem sessões por perfil em projeto independente; settings/providers/chaves e contas novas ainda não inspecionados |
| Storage | Documentação prevê configurações sem arquivos; buckets, policies, objetos e acesso cruzado da nova cópia ainda não verificados |
| Funções | Rascunhos usam serviços/credenciais reais; cópia independente precisa de revisão dos destinos e bloqueio de saídas antes de executar |
| Automações | Remix documentado sem jobs copiados; triggers, webhooks, seeds e eventuais destinos persistidos no código ainda precisam de inspeção na cópia |

## Bloqueios

1. Rascunhos existentes não satisfazem a separação de secrets/serviços, apesar de terem banco próprio.
2. Não há projeto independente recém-criado disponível neste atendimento para verificar efetivamente banco, auth, storage, funções e automações.
3. Sem esse limite seguro, não se pode criar fixtures, sessões operacionais, executar uploads, comandos originais ou chamadas reais de integração.
4. Paridade de formulários dinâmicos, campos completos, equipe, arquivos privados, permissões e integrações permanece pendente; resultados locais anteriores não são reapresentados como autorização real.

## Proposta anterior — retirada, não executar

Os passos abaixo documentam a alternativa estudada antes da decisão de manter somente o projeto atual; não são tarefas autorizadas nem próximos passos vigentes.

1. Criar **Remix project** em **Project settings → Project actions**, nome sugerido **Gestão Operacional — Homologação**, sem histórico do chat e sem copiar arquivos de Files, mantendo-o não publicado. Não abrir telas operacionais ou acionar integrações antes da revisão. Não usar export do banco nem preencher chaves reais.
2. Abrir o chat da cópia e solicitar primeiro inspeção somente leitura: confirmar que o destino é outro backend; conferir ausência de registros pessoais, contas vivas, arquivos, valores dos secrets, conexões e jobs; identificar triggers/webhooks/destinos fixos sem imprimir valores. Se houver credencial real em código/objetos, interromper antes dos testes.
3. Somente na cópia, preparar bloqueio de transportes externos e desativação de agendas/webhooks com evidência, sem reconfigurar bot Nina ou qualquer provedor de produção. Verificar todos os cinco limites; usar apenas dados sintéticos e contas de teste autorizadas. Configurações de privilégios especiais por UUID devem usar somente contas novas, nunca identidades copiadas.
4. Com isolamento comprovado, executar comandos originais com sessões legítimas de cada perfil necessário, ler de volta resultados e testar recusas entre unidades/perfis, arquivos e formulários pendentes. Não aceitar rascunhos, substituir rotas ou publicar.

Fontes: documentação oficial Lovable [Drafts](https://docs.lovable.dev/features/drafts#which-backend-a-draft-uses), [Remix](https://docs.lovable.dev/features/projects/remix), [Cloud](https://docs.lovable.dev/features/cloud), [Project settings](https://docs.lovable.dev/features/projects/settings#project-actions). Consultadas neste atendimento.