# Retorno OAuth CRM → EVO OS

> Registro histórico da preparação inicial, substituído na etapa oficial v1.0: scope confirmado `openid`, armazenamento e função servidor implantados desligados. Estado vigente, bloqueios e testes em [oficial-v1-resultados.md](oficial-v1-resultados.md). As descrições abaixo de candidatos/ausência de infraestrutura referem-se à etapa anterior, não ao estado atual.

## Entrega e limite

Retorno exato definido e reservado na aplicação:

**https://ironclub-app.com/oauth/evo-os/callback**

Sem query, fragmento, barra final ou domínio alternativo no cadastro. A rota está implementada na prévia, mas **não foi publicada nem registrada no provedor OS**. A versão publicada não foi modificada; a URL não está certificada como callback operacional. Não iniciar concessões para esse endereço antes da homologação hospedada.

A página atual remove os parâmetros e informa indisponibilidade, sem trocar código ou guardar autorização. Isso é uma barreira deliberada, não um fluxo OAuth concluído. O protocolo servidor, a fronteira HTTP, o cadastro automático e o SQL são **candidatos executáveis fora dos diretórios de implantação**; nenhuma tabela, função hospedada, secret, provedor ou permissão foi alterado. O adaptador e E0 continuam desligados.

## Contrato para o EVO OS

Reutilizar o emissor e registro dinâmico OAuth existentes; não configurar o CRM como outro emissor nem usar OIDC como substituto da delegação de alunos.

```json
{
  "client_name": "EVO CRM — Acompanhamento de Alunos",
  "redirect_uris": ["https://ironclub-app.com/oauth/evo-os/callback"],
  "grant_types": ["authorization_code"],
  "response_types": ["code"],
  "token_endpoint_auth_method": "none"
}
```

`scope` deve ser acrescentado **somente após o OS informar e homologar os identificadores mínimos de leitura**. Não foram inventados nomes de escopos de produção. Sem wildcard, administração, escrita ou Financeiro. O candidato não solicita refresh/offline nesta entrega. O uso de cliente público PKCE depende de aceitação no provedor existente; tokens continuam exclusivamente no servidor CRM. Se o OS exigir cliente confidencial, adaptar ao mecanismo oficial após confirmação, nunca expor segredo no navegador.

- Consentimento: “EVO CRM — Acompanhamento de Alunos”, finalidade de consulta de alunos/treinos/frequência/aniversários e agregados necessários, direitos atuais e unidades autorizadas. O texto FINANCEIRO existente no snapshot OS é incompatível; precisa ser corrigido **no OS**.
- Resposta de autorização: `code` + `state` ou `error=access_denied` + `state`. Não enviar access/refresh tokens na URL.
- Troca exclusivamente no servidor: `grant_type=authorization_code`, `client_id`, `code`, `redirect_uri` exatamente igual e `code_verifier`; desafio `S256`.
- OS deve comprovar validação do cliente/audience nos leitores E1–E5, usuário ativo, bloqueio Instinct e direitos atuais `page:abc-evo`/`page:comparativo` conforme contrato, sem ampliar os direitos do usuário.
- Vínculos: pares oficiais de UUID CRM/OS para **usuários e unidades**, origem verificável, direitos atuais e revogação. Não conciliar por e-mail, nome ou UUID presumido igual.
- Registro existente deve ser consultado antes de cadastrar. O candidato exige reserva durável exclusiva, sem repetição cega após resposta ambígua. A API administrativa de listagem/consulta e a reserva ainda precisam ser conectadas ao host.

## Proteções implementadas no candidato

`protocolo.ts`: state aleatório de 256 bits, armazenamento somente do hash, validade de dez minutos, PKCE S256 e verifier cifrado; state vinculado ao usuário, sessão e unidade CRM. Consumo de uso único precede troca, inclusive em recusa. Valida unidade/sessão novamente antes de salvar. AES-GCM com contexto autenticado por usuário/unidade para tokens/verifier. Resposta ao navegador contém apenas estado e `leitoresAtivos=false`.

`armazenamento-candidato.sql`: três tabelas exclusivas do serviço, RLS e grants explícitos; sem acesso anon/authenticated. RPC de consumo atômico usa hora do banco. Não aplicado à produção.

`handler.ts`: POST autenticado, origem exata, entrada limitada e erros sem corpo remoto ou credenciais. O adaptador hospedado ainda deve limitar consumo do corpo antes da leitura integral e executar transporte com timeout, redirects proibidos e sem retries de troca/cadastro.

`cadastro.ts`: payload fixo, callback e escopos homologados obrigatórios, verificação da resposta e registro cifrado; não retorna credenciais. Nenhuma chamada de cadastro real foi efetuada.

## Configurações e conexão ao host pendentes

1. **OS:** identificadores de escopos mínimos, consentimento adequado, resposta DCR homologada, identidade/direitos verificáveis e catálogo oficial usuário/unidade; acesso de escrita ao projeto OS não está disponível neste chat (snapshot somente leitura).
2. **CRM servidor:** conectar o candidato à infraestrutura hospedada existente com validação real de JWT, sessão atual, páginas/papéis persistidos, unidades e concessão OS. Os métodos injetáveis não são verificações reais enquanto esses adaptadores não existirem.
3. **Persistência e criptografia:** aplicar SQL candidato após autorização específica; configurar chave de criptografia exclusiva de Acompanhamento via canal seguro, sem reutilizar chave bancária/comercial; implementar reserva de cadastro e adapters de banco. Nenhuma chave foi criada ou solicitada prematuramente.
4. **Callback:** liberar o relay autenticado de código/state ao servidor somente depois de hospedagem/configuração comprovadas. Nenhum token OS deverá passar pela página ou storage do navegador. Sessão expirada exige reinício do fluxo, sem preservar código para login tardio.
5. **Homologação:** cadastro/concessão, negativa, revogação, mudança de direitos/unidade e aceitação E1–E5 com sessões legítimas autorizadas. A revogação/refresh hospedados ainda não estão implementados nesta entrega. Depois validar as nove abas e atualização; manter leitura desligada até essa prova.

## Testes

16 testes novos do protocolo/HTTP/cadastro: aprovados, 34 asserções. Testam retorno exato, PKCE, state único/expirado, outra sessão/usuário/unidade, recusa, escopo financeiro/extra, ausência de vínculo, default-off, cifra por contexto e ausência de sessão HTTP. Valores sintéticos não são concessões reais.

Teste navegador na prévia: retorno reservado reconhecido, query removida, código/state não persistidos, voltar ao login, celular sem overflow e zero erros JS. Duas chamadas externas de inicialização foram bloqueadas; nenhuma chamada OAuth real foi feita. Não comprova a URL publicada, sessão delegada, armazenamento hospedado, permissões OS ou leitura E1–E5.

Três testes SQL locais em PGlite descartável aprovados, dez asserções: ACLs anon/authenticated negadas, consumo atômico único e recusa de sessão divergente/state expirado. **Total: 19 testes novos aprovados, zero falhas, 44 asserções; lint direcionado e compilação automática OK.** Não comprovam ACL/RLS hospedadas. Os testes anteriores dos leitores não foram repetidos.