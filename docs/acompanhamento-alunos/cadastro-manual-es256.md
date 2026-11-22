# Cadastro manual ES256 — homologação

## Preparação no seu Mac, fora do Lovable
1. Use um Mac confiável com Bun instalado. Não execute o gerador no Lovable ou em máquina compartilhada.
2. Desative gerenciadores/histórico da área de transferência, Universal Clipboard/Handoff, gravação de tela, depuradores e coleta de dumps. A área de transferência é transitória, mas outros aplicativos podem lê-la; se não conseguir controlar isso, interrompa.
3. Copie somente os dois arquivos de código `scripts/acompanhamento/gerar-par-es256.ts` e `cadastro-es256.ts` para uma pasta local, mantendo-os juntos. Eles não contêm credenciais. Não use o gerador antigo que imprimia `private_jwk` e não redirecione sua saída para um arquivo de chave.
4. Na pasta local, execute uma única vez:

```sh
bun gerar-par-es256.ts --local-fora-lovable
```

A privada é gerada localmente em memória pelo Web Crypto EC P-256 e enviada ao `pbcopy` por entrada padrão; nunca como argumento, saída, resposta ou arquivo. O terminal mostra somente os dados públicos. Essa geração local não é uma chave não exportável de KMS; a proteção depende da máquina e do formulário seguro. A limpeza de memória pelo runtime não oferece garantia contra análise forense.

## Cadastro no Lovable
5. Abra **Project Settings → Secrets**. Adicione `EVO_OS_CRM_ES256_PRIVATE_JWK` e cole diretamente o conteúdo da área de transferência somente nesse campo seguro. Salve; não cole em chat, console, editor, formulário público ou repositório.
6. Limpe imediatamente a área de transferência:

```sh
pbcopy < /dev/null
```

7. Adicione `EVO_OS_CRM_ES256_KID` com o `kid` exibido no resultado público. Não gere outro par para recuperar um kid: pública, privada e kid devem pertencer à mesma geração.
8. Preserve as configurações já cadastradas:

| Secret | Valor de configuração |
|---|---|
| EVO_OS_CRM_ISSUER | urn:evo-crm:homologacao |
| EVO_OS_CRM_AUDIENCE | urn:evo-os:crm-acompanhamento:homologacao |
| EVO_OS_DIRETO_HABILITADO | false |

Secrets ficam no armazenamento criptografado do servidor, não em `.env` versionado ou no frontend. Não use prefixo `VITE_` para chave privada. Se o nome já existir, edite pelo formulário seguro em vez de adicionar outro segredo. Se o cadastro falhar, limpe a área de transferência e interrompa; não use arquivos intermediários.

## Cadastro público e homologação posterior
9. Envie ao administrador EVO OS somente `public_jwk`, `kid` e `thumbprint_sha256` (SHA-256 RFC 7638 em base64url). A pública contém `kty`, `crv`, `x`, `y`, `alg`, `use`, `kid`, nunca `d`.
10. Aguarde confirmação do cadastro público no OS, vínculos oficiais de usuário/unidade e aprovação separada de implantação e ativação controlada. Sem isso, continue com a API desligada e E0 bloqueado; não consulte alunos reais.

## Validação nesta etapa
Testes exclusivamente sintéticos em memória verificam importação pelo assinante existente, assinatura e validação ES256, rejeição de adulteração, derivação RFC 7638 e retorno apenas público. Nenhuma chave operacional foi criada, Secret privada cadastrada, função implantada ou chamada ao OS realizada. A cópia real pelo `pbcopy` e o cadastro manual serão executados apenas no Mac do responsável; não estão homologados pelo teste local.