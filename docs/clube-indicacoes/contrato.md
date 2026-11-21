# Clube de Indicações — leitura oficial CRM → EVO OS

## Integração oficial — pedido 14:57 UTC (substitui os bloqueios de contrato anteriores)

Contrato fornecido pelo usuário: GET no endpoint oficial de indicações do OS, cabeçalho `x-api-key`, secret **EVO_OS_INDICACOES_KEY** exclusivo de indicações. O endereço é fixo apenas no servidor. Mapeamento explícito dos UUIDs CRM para `setubal`, `boa_viagem`, `madalena`; Aflitos/Santa Cruz não têm correspondência contratada e são recusadas sem rede externa.

Implementado e implantado somente `clube-indicacoes-consulta`: autenticação real do usuário, papel persistido, unidade ativa visível pelas políticas existentes, restrição opcional da página e bloqueio do termo/sessão. Falha de qualquer leitura de autorização fecha o acesso. Sem token de Marketing, formulário ou financeiro, sem redirects, sem destino fornecido pelo navegador, prazo de 12s e corpo limitado a 2 MB. Resposta validada e campos desconhecidos descartados; `sync_abc` não repassa objetos livres ao navegador. Auditoria reutiliza `integracao_requisicoes` com resultado categorizado, sem chave, resposta pessoal ou texto do provedor.

Interface existente adaptada sem duplicação: consulta por usuário/unidade, atualização manual, cartões por identidade OS (sem associação por nome), percentuais oficiais vigente/futuro, carência individual sem somar ou subtrair, lista de indicados/situação/motivo, data e qualidade ABC, alerta >48h/desatualizado/ABC não verificado. Nenhuma conferência retorna nenhum percentual, mesmo que a origem envie valores. Registro comercial, vínculos e proteções preservados; consulta real confirmou 150 pendentes.

Estados: chave ausente → “Integração aguardando chave”; OS 401 → “Chave inválida ou revogada”; OS 403 → “Unidade não autorizada para esta chave”; falha/503 → “EVO OS indisponível”; `sem_conferencia` → “Sem conferência”, sem falso 0%. Nenhuma tela calcula descontos, altera regras/cobranças ou conecta ABC EVO.

Validação: 10 testes Deno (sem chave, 401/403/503, sem conferência, falha, destino/SSRF, escopo e payload inválido) + 20 testes Bun (origens, proteção, páginas e stale) aprovados. Transporte substituído **somente em testes isolados**, nunca na aplicação. Hospedado: sem autorização e JWT inválido recusados com 401; sessão admin real chegou ao OS e recebeu 401 da chave. Browser confirmou estado de chave rejeitada, atualização manual, recusa de Aflitos, cinco unidades autorizadas, busca real 43→1, celular sem overflow e zero erros de execução. Políticas reais revisadas; perfil não-admin hospedado não impersonado, escopo testado isoladamente. Build automático OK.

**Bloqueios atuais:** a chave passou a constar na listagem durante esta execução, mas o OS a rejeitou com 401. Reentrar a chave exclusiva válida no campo seguro de Secrets; não enviar seu valor no chat. Não alterar outras credenciais. Depois disso falta importar a planilha e “Registrar conferência e publicar no CRM” **no EVO OS**, conforme informado pelo usuário. Sem publicação oficial não se pode homologar cartões preenchidos ou percentuais reais. O contrato escrito foi usado; snapshot do OS ainda não está acessível. Divergências de tipos do retorno real falham fechado e exigirão confirmação do OS, nunca coerção ou inventar valores.

Nenhum banco financeiro ou dado comercial modificado, nem frontend publicado; só o novo leitor server-side foi implantado para validação. A proposta push anterior continua aposentada.

## Revalidação do pedido de 21/11/2026 às 14:51 UTC

- Reaproveitada a interface existente; único ajuste visual pendente: ausência de data e estado sem resultado usam “Sem conferência”. Nenhum percentual calculado, conexão duplicada ou chamada remota adicionada.
- Nova tentativa de inspecionar o projeto OS informado recusada por falta de acesso. Busca no código continua sem leitor CRM→OS de Marketing/Clube. Listagem atual de 40 nomes de secrets não contém chave exclusiva reconhecível de leitura do Clube no CRM; a configuração relatada na origem não comprova armazenamento neste projeto.
- Consulta somente leitura confirmou **150 registros comerciais, todos os 150 ainda pendentes de vínculo**. Políticas existentes de alunos, interações e unidades conferidas: papel admin no servidor ou unidade vinculada, com bloqueio adicional do termo em alunos/interações. Nenhuma escrita ou mudança de permissão.
- 19 testes existentes aprovados. Navegador sem interceptação: acesso sem sessão cai no login; sessão admin real exibe cinco unidades, Boa Viagem contém 43 registros, busca por aluno indicado real reduz 43 para 1. “Sem conferência” na data, campos indisponíveis sem falso 0%, consulta desabilitada, nenhuma requisição ao candidato de benefícios, zero erros de execução e celular sem rolagem horizontal. Build automático OK.
- Não foi feito novo ensaio com sessão de não-admin nem teste autenticado do endpoint OS, que segue indisponível; não alegar homologação dessa integração.
- Pendências continuam: contrato real (endereço/método/cabeçalho/payload/identidades/escopos), chave exclusiva emitida pelo OS salva no CRM pelo campo seguro e homologação oficial por unidade. Solicitado ao usuário contrato e **nome**, nunca valor, da chave já configurada. Nenhum secret criado, função implantada, dado financeiro alterado ou publicação.

## Auditoria de 21/11/2026

O usuário informa que o EVO OS já implementou endpoint próprio, separado de Marketing, autenticado com chave exclusiva read-only por unidade. Consulta do projeto informado pelas ferramentas deste workspace foi recusada por falta de acesso. Não foi possível inspecionar código, endpoint, método, cabeçalho, schema do payload, paginação, identidades ou autorização da origem.

A busca no CRM em `supabase/functions`, `src` e documentação encontrou apenas investimentos de marketing locais e integrações de formulários/transações/comercial: nenhuma conexão server-side CRM→OS de Marketing foi localizada. A listagem de 40 nomes de secrets não contém configuração de Marketing nem configuração reconhecível de leitura do Clube. Nenhum valor foi lido ou exposto. Portanto, não se afirma que a conexão Marketing foi reaproveitada ou que o contrato oficial foi confirmado.

## Implementado na interface

- Título/menu Clube de Indicações; busca por indicador/indicado e filtro de unidade na página, reutilizando a lista autorizada do contexto. Trocar unidade nesse filtro mantém `/indicacoes` (o seletor global conserva seu comportamento anterior).
- Registro comercial preservado. Consulta real confirmou 150 registros com nome de indicador e 150 sem vínculo fixo; nenhum registro alterado. Boa Viagem exibe 43 pendentes; indicadores não são unificados automaticamente por nome.
- Lista por identidade fixa do indicador, com detalhes expansíveis de seus indicados. Como todos os registros atuais estão pendentes, nenhuma identidade ou lista de benefícios é inventada.
- Campos somente leitura para vigente, futuro, em carência, situação individual, percentual e data de conferência. Valores ausentes aparecem como “Não disponível”, nunca como 0% estimado; carência não é obtida por subtração de totais.
- Estados preparados: sem chave, contrato pendente, sem conferência publicada, desatualizado, erro, atualizado e sem acesso. Estado real nesta entrega: sem chave/consulta não habilitada. Não simular os demais estados no app.
- Regra de apresentação stale: conferência com mais de 48h (exatamente 48h não vence), flag stale da origem, ou ABC EVO não confirmado. ABC desconhecido não significa confirmado. Datas inválidas/futuras são erro.
- Modelos em `src/lib/clubeIndicacoes.ts` são **internos de apresentação**, não declaração do schema remoto. Não existe adaptador remoto até confirmar o contrato.
- Chamada bloqueada: nenhuma URL, token, `fetch`, invocação de função, mock de resposta ou leitura da tabela candidata. Botão de consulta desabilitado. Não acrescentado segredo nem novo endpoint nesta entrega.

## Arquitetura preparada, mas não habilitada

Fluxo pretendido: navegador autenticado → função do CRM que valida usuário/papel/unidade no servidor → endpoint oficial read-only do OS → validação e adaptação de resposta → apenas dados comerciais permitidos no navegador.

Somente após acesso ao OS, reutilizar a arquitetura real de Marketing se disponível (não seu token). A futura função do CRM deverá verificar JWT, papel persistido e unidade via permissões existentes, inclusive aceite/sessão revogada; não aceitar autorização baseada apenas no filtro ou em metadados locais. Credencial read-only da unidade fica só no servidor. Falhar fechado antes da rede se endpoint, contrato ou chave estiverem ausentes. Um erro de acesso nunca vira lista vazia “confirmada” ou desconto 0%.

Transporte futuro com prazo limitado e espera progressiva, sem loops automáticos de envio. Auditoria na tabela central existente, sem credenciais, payload pessoal ou mensagem livre do provedor. Não alterar finanças, cron, cobrança ou conceder permissões administrativas do OS. Consulta futura não deve invocar operação de cálculo ou publicação no OS.

## Bloqueios exatos

1. **Acesso ao projeto EVO OS:** indisponível às ferramentas deste workspace. Disponibilizar o projeto para inspeção ou trazer daqui do OS os arquivos de contrato e da conexão de Marketing, sem secrets.
2. **Contrato real:** faltam endpoint HTTPS real, método, formato da autenticação, parâmetros de unidade, resposta publicada, esquema de carência, situações, stale/ABC, datas, paginação e erros. Não inventar esses campos como contrato.
3. **Identidade/autorização:** confirmar mapeamento de unidade e indicador/indicado no OS para os UUIDs locais; nenhuma conciliação por nome. Confirmar acesso read-only para cada unidade autorizada.
4. **Chave necessária:** a chave exclusiva de leitura do Clube de Indicações emitida/configurada no EVO OS, com escopo de unidade; não token Marketing, formulários ou financeiro. Ainda não criada/salva no CRM. Nome de armazenamento sugerido, NÃO confirmado pela origem: `EVO_OS_INDICACOES_READ_TOKEN`. Se o OS emitir uma por unidade, guardar separadamente conforme o contrato real. Não criar segredo aleatório substituto ou solicitar chave no chat; após confirmar contrato/escopo, salvar pelo campo seguro em Project Settings → Secrets.
5. **Homologação real:** retorno oficial positivo, sem chave, chave recusada, sem conferência, stale >48h/ABC, erro, dois perfis e duas unidades. Ainda bloqueada; não alegar validação ponta a ponta ou permissões de endpoint inexistente no CRM.

## Candidato anterior

`candidato-push-aposentado.md`, `recebimento.sql` e os arquivos de recebimento da função `evo-os-formularios` pertencem à proposta anterior nunca implantada. Não aplicar esse SQL ou implantar a ação de benefícios com a chave de formulários. O frontend deixou de consultar esse espelho. Arquivos preservados para histórico, sem alterar a função hospedada ou os consumidores legados. O presente documento substitui a proposta anterior para ativação.

## Testes desta revisão

- 19 testes Bun aprovados: 48h, ABC não confirmado, stale explícito, ausências/zero oficial, erro de datas, isolamento, role confirmado, páginas restritas e proteções de indicação já existentes.
- Políticas reais de `interacoes`, `leads`, `user_unidades`, `unidades` consultadas: admin pelo papel do servidor, demais usuários pelas unidades vinculadas, restrição adicional de aceite/sessão nas tabelas de alunos/atendimentos. Nenhuma política alterada.
- Navegador com sessão admin real, sem mock/interceptação: cinco unidades autorizadas; seleção de Boa Viagem sem sair da página, 43 registros reais, busca por nome retorna duas indicações, busca sem resultado e campos indisponíveis. Sem consultas ao espelho candidato ou benefícios OS, sem falso 0%, botão bloqueado.
- Computador e celular sem overflow; zero erros de execução observados. Logo preexistente não resolve no ambiente; não alterado nesta solicitação.
- Usuário não-admin real não foi impersonado; bloqueios da interface testados em funções puras e políticas revisadas, sem alegar ensaio autenticado desse perfil.
- Nenhum mock inserido na tela, chave criada, banco modificado, cobrança alterada, função implantada ou app publicado.
