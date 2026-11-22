# Consumidor CRM → EVO OS (API direta v2)

Status: preparado, **desligado**. Sem chave operacional, sem publicação, sem implantação, E0 intocado.

## Contrato do consumidor
Chamada do navegador (sessão CRM): função `acompanhamento-oauth`, `acao: "ler_direto"`.
Entrada: `unidade_id` (CRM), `aba` (`aniversariantes` | `frequencia`), `cursor`, `limite` 1–200, `dias` 7/14/21/30 **só** em frequência.

Ordem no servidor: sessão persistida válida → papel/páginas/unidade/termo PI (`acessoCRM`) → flag + chave → limite local (20/min/usuário) → vínculo usuário (`crm_user_ref`) e unidade OS → corpo → declaração → POST fixo `/functions/v1/crm-acompanhamento` (sem redirecionamento, 15s, 1 MB) → validação de resposta (`respostaOS`) → nova verificação da sessão/unidade antes de devolver.

Declaração ES256 (`Authorization: Bearer`): header `{alg:ES256,typ:JWT,kid}`; claims `iss=evo-crm`, `aud`=endpoint, `purpose=acompanhamento_alunos`, `sub=crm_user_ref`, `sid`=SHA-256 da sessão, `unit_id`, `aba`, `body_sha256` do corpo exato, `jti` aleatório, `iat/nbf`, `exp ≤ iat+60`.

Erros (sem repassar corpo do OS): 401/403 → `sem_acesso` (revogada); 409/422 → sem cobertura; 429 → `limite`; demais/timeout → `indisponivel`. Outras sete abas: indisponíveis (recusadas antes de qualquer chamada).

## Armazenamento da chave (não criado)
Secrets previstos: `EVO_OS_CRM_ES256_PRIVATE_JWK` (JWK EC P-256 privado), `EVO_OS_CRM_ES256_KID`, `EVO_OS_DIRETO_HABILITADO=true`. Ausente qualquer um → `integracao_desligada`. A pública vai ao OS.

## Testes (sintéticos)
`_shared/acompanhamentoDireto.bun.test.ts` + contrato existente: 17 aprovados, 53 asserções — assinatura verificada com chave gerada no teste, hash do corpo, nonce único, validade >60s recusada, `dias` restrito, sete abas/E0 fora, mapeamento de erros, limitador. Nenhuma chamada ao OS, nenhum aluno real. **Não é integração real.**

## Dependências restantes
1. OS confirmar header da declaração (`Authorization: Bearer` assumido), nomes de claims, formato de `sid` e se exige `apikey` do gateway.
2. Aprovação para gerar o par de chaves e cadastrar a pública no OS.
3. Vínculos `acompanhamento_oauth_usuarios`/`_unidades` (CRM↔OS) aprovados.
4. Shape final da resposta v2 de frequência (hoje parcial, sem taxas).
5. Implantação da função e ativação da flag — só com aprovação. Limite local é por instância; o OS segue autoritativo (Retry-After ainda não lido).

## Correção de compatibilidade (22/11/2026)
- Cabeçalho `typ: evo-crm-request+jwt`; claims assinados `method: POST`, `path: /functions/v1/crm-acompanhamento`.
- `kid` restrito a `[A-Za-z0-9_-]{8,64}`.
- Emissor vem de `EVO_OS_CRM_ISSUER` (8–200, sem espaços, nunca `evo-crm`); sem ele a leitura fica desligada.
- Frequência sem `dias` usa 30.
- Normalizador exclusivo `respostaDiretaV2` (`versao: 2.0`, `respondido_em`); `respostaOS` v1/OAuth intacto.
- Aniversariantes preserva `contatos[]`, `ano`, `confirmado_em`, `atualizado_em`; Frequência preserva `dias`, `periodo`, `cobertura`, `regioes`, `faixas`, `agregados` com null, sem taxas derivadas.
- Formato E2/E5 ajustado ao contrato oficial v2 (contatos[] {ano, confirmado_em}; Frequência com periodo_inicio/fim, cobertura_inicio, atualizado_em e agregados com regioes/faixas). Pendente: emissor aprovado, chaves, vínculos, implantação e ativação.
