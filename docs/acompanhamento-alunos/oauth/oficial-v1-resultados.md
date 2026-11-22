# OAuth oficial v1.0 — resultado no CRM

## Implementado e hospedado

- Uma única função `acompanhamento-oauth` reutiliza o protocolo preparado. Ações status/iniciar/retorno/revogar/ler; scope **openid**, código com PKCE S256, issuer oficial e endpoint exclusivo. Sem credencial de workspace, integração paralela, escopos financeiros ou administrativos.
- Migração aditiva 0069 aplicada: configuração desligada por padrão, state cifrado/uso único, concessões cifradas, referências estáveis `crm_user_ref` e catálogo de unidades. Cinco tabelas somente serviço, RLS e grants verificados no banco real. RPC de state atômico e verificação da existência/validade da sessão CRM atual.
- Chave exclusiva de criptografia gerada e salva no canal seguro; nenhuma chave existente foi reutilizada. AES-GCM autentica contexto usuário/unidade; tokens OS não chegam ao navegador, logs ou respostas.
- Validação real de getUser/getClaims, sessão persistida, papel/página e unidade autorizados, termo vigente, vínculo manual ativo, assinatura/issuer/client_id/sub do token OS e `crm_user_ref` proveniente do servidor. A resposta do endpoint OS valida concessão por aba/unidade; recusas 401/403 invalidam apenas a concessão local correspondente. Permissões, referências, configuração e concessão são relidas antes de devolver dados.
- Consumidor POST do endpoint exclusivo, destino fechado, timeout/limite de corpo e sem retries/redirecionamento. Whitelist de aniversariantes ativos e agregados de frequência, sem endereços/listas individuais/valores financeiros. Demais abas permanecem indisponíveis; E0 fora do contrato executável.
- Expiração exige nova autorização (nenhum refresh/offline solicitado). Revogação local elimina a cifra; revogação no OS ou perda de direitos percebida em leitura elimina a concessão local. Não há polling/sincronização automática.

**Limite importante:** código e armazenamento estão hospedados, mas autorização e leitura não estão ativadas; não ocorreu concessão, cadastro OAuth ou leitura real de alunos. A afirmação “validação implementada” descreve verificadores conectados, não homologação positiva com token delegado OS.

## Implementado na prévia; depende de publicação autorizada

**https://ironclub-app.com/oauth/evo-os/callback**

A página encaminha somente `code/state` (ou recusa) para o servidor CRM usando a sessão CRM. Limpa a query sem persistir códigos, impede repetição no componente e mostra estados de ausência de autorização, negativa, processamento e expiração. No servidor a flag bloqueia qualquer troca até homologação. O código está na prévia, **não na página publicada**.

Inspeção real do domínio publicado: HTTP 200 entrega a aplicação, mas a rota renderizada mostra **404 / Page not found**. Portanto o callback publicado **não está homologado**. Nenhum cliente foi registrado ou solicitado. Não publicar automaticamente.

## Permanecem candidatos ou desligados

- Cadastro dinâmico automático preparado anteriormente continua **candidato local**, não implantado nem executado. Reserva/consulta administrativa de registro e aplicação da resposta no client_id exigem revisão após callback publicado homologado. O payload oficial agora usa somente `scope=openid`.
- O SQL anterior em `armazenamento-candidato.sql` é evidência histórica local, não a migração efetiva. A migração 0069 é o contrato persistente desta entrega. O export de protocolo na documentação aponta para a fonte única hospedada.
- Transporte de apresentação do Acompanhamento continua desconectado. O consumidor servidor está preparado, mas sua resposta v1.0 ainda não foi homologada com os envelopes/tabelas das nove abas. Nenhuma aba apresenta dados reais nesta etapa.
- Todas as cinco tabelas novas estão vazias: zero configurações/usuários/unidades/states/concessões. Ausência de configuração significa OAuth/leitura desligados; nenhum usuário/unidade recebeu vínculo ou permissão automaticamente.

## Bloqueios efetivos

1. **Publicação do callback:** exige aprovação específica de publicação frontend; depois verificar a rota renderizada e o relay ao servidor antes de registrar cliente.
2. **Administração CRM/OS:** registro do cliente oficial e aprovação explícita dos pares usuário CRM/usuario OS e unidade CRM/unidade OS com referência estável. Sem identificação por nome ou e-mail, sem inferir igualdade de UUIDs. Nenhum catálogo foi fornecido/preenchido.
3. **Sessão legítima com sessão persistida:** o token de auditoria obtido via fluxo autorizado `--self` valida getUser, mas não contém `session_id`; foi corretamente recusado HTTP 401, sem flexibilizar a regra. Esse token não homologa o fluxo positivo de callback/session binding.
4. **Concessão OS real:** testar aprovação/negação, assinatura/claims de client_id/sub/issuer/scope, unidade, revogação e perda de direitos com concessão legítima após itens anteriores. Os leitores E1/E3/E4 seguem não homologados.
5. **Frequência/retenção:** o snapshot do endpoint usa dados agregados E5, mas marca `fonte=E3`, omite período/disponivel/cobertura_inicio, retorna `cobertura` ausente no SQL e `bairros` onde o SQL oferece `regioes`. O CRM não remenda esses dados: preserva faixas/supressão e marca parcial; totais/alertas/taxas ficam null. Melhorar metadados exige ajuste no OS, não presumir cobertura.
6. **Revogação no provedor:** descoberta oficial publica autorização/token/registro/JWKS, mas não `revocation_endpoint`. Implementada revogação local; revogação global deve ocorrer no mecanismo oficial OS e ainda não foi ensaiada. Sem inventar destino de revogação/refresh.

## Testes e evidências

- **26 locais aprovados, zero falhas, 59 asserções:** dez novos testes do contrato oficial e dezesseis regressões do protocolo movido para hospedagem. Testam scope openid/callback exato, referência estável, E0, limites/cursores, cobertura restrita, páginas/papéis/unidade/termo, minimização, supressão de agregados e HTTP 401 sem vazamento/retry, além de PKCE/state/cifra anteriores. Os outros testes aprovados dos leitores não foram repetidos.
- Migração aplicada e consultas somente leitura: cinco tabelas vazias/RLS ativo, anon/authenticated sem SELECT e sem EXECUTE nos dois RPCs. Isso prova essas ACLs hospedadas, não permissões positivas no OS.
- Servidor Deno: imports/tipagem conferidos; lint direcionado aprovado. Compilação frontend automática OK.
- HTTP hospedado: sem autenticação → 401; token próprio legítimo sem session_id → 401 (status/iniciar/ler), sem criação de state/concessão. Não são testes de autorização OS positiva. O primeiro teste foi interrompido pela ausência do header público exigido pelo acesso ao CRM; corrigido, confirmou a recusa de sessão persistida. Nenhuma credencial foi enviada ao OS.
- Navegador: callback na prévia remove query, retorno ao CRM com usuário autenticado, celular sem overflow; rota pública real mostra 404. Nenhum cliente registrado, nenhuma concessão/consulta de alunos, nenhuma sincronização ou publicação frontend.