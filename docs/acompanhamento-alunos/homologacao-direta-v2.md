# Homologação controlada — API direta CRM → OS v2 (preparação, nada ativado)

## Configuração do servidor CRM
Em 22/11/2026 foram salvos `EVO_OS_CRM_ISSUER`, `EVO_OS_CRM_AUDIENCE` com os identificadores de homologação aprovados e `EVO_OS_DIRETO_HABILITADO=false`. Chave e kid ainda dependem do cadastro manual.
| Secret | Conteúdo | Origem |
|---|---|---|
| EVO_OS_CRM_ISSUER | iss exclusivo do ambiente (8–200, sem espaços, ≠ `evo-crm`) | acordado com o OS |
| EVO_OS_CRM_AUDIENCE | aud exclusivo do ambiente (8–200) | definido pelo OS |
| EVO_OS_CRM_ES256_KID | `crm-acomp-<22 chars>` ([A-Za-z0-9_-]{8,64}) | gerador |
| EVO_OS_CRM_ES256_PRIVATE_JWK | JWK privada P-256 | gerador → formulário seguro |
| EVO_OS_DIRETO_HABILITADO | `true` somente após aprovação | manual |
Faltando qualquer um: resposta `integracao_desligada`.

## Chaves
`scripts/acompanhamento/gerar-par-es256.ts` não foi executado operacionalmente. O procedimento manual foi adaptado para geração fora do Lovable, no Mac do responsável, com privada em memória → área de transferência → formulário seguro de Secrets; sem arquivo ou saída privada. Ao OS vão apenas `public_jwk`, `kid`, `thumbprint_sha256` (RFC 7638). Consulte `cadastro-manual-es256.md`; o assinante servidor permanece inalterado.

## Vínculos oficiais
`acompanhamento_oauth_usuarios` e `acompanhamento_oauth_unidades`: 0 registros (consulta somente leitura, 22/11/2026). Preenchimento apenas a partir de lista oficial do OS (crm_user_ref ↔ usuário CRM por UUID; unidade CRM UUID ↔ unit_id OS). Nunca por nome ou e-mail.

## Compilação
`deno check` da função `acompanhamento-oauth` aprovado (cópia temporária com imports npm já declarados). Implantação exige apenas aprovação; sem migração nova.

## Plano de homologação
1. OS confirma iss/aud, cadastra JWK pública/kid/thumbprint e concessão para 1 usuário de teste + 1 unidade.
2. Gerar par, gravar privada e configs; implantar função com flag desligada; conferir `integracao_desligada`.
3. Inserir 1 vínculo de usuário e 1 de unidade aprovados.
4. Ligar flag; ler Aniversariantes (limite 10) e Frequência (dias 30 e 7) uma vez cada; conferir unidade, versão 2.0, nulls e ausência de taxas.
5. Recusas: outra unidade, usuário sem vínculo, sessão expirada, abas bloqueadas, E0, kid revogado no OS (deve virar `sem_acesso`).
6. Desligar flag e registrar evidências; ampliação depende de nova aprovação.
