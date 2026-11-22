# Consumidor CRM → EVO OS (API direta v2)

Status: consumidor atualizado, sem implantação/publicação/ativação nesta etapa; E0 intocado. Secrets de chave/kid/iss/aud/flag existem (somente nomes conferidos; valores e cadastro OS não homologados).

## Contrato do consumidor
Chamada do navegador (sessão CRM): função `acompanhamento-oauth`, `acao: "ler_direto"`.
Entrada: `unidade_id` (CRM), `aba` (`aniversariantes` | `frequencia`), `cursor`, `limite` 1–200, `dias` 7/14/21/30 **só** em frequência.

Ordem no servidor: sessão persistida válida → papel/páginas/unidade/termo PI (`acessoCRM`) → flag + chave → limite local (20/min/usuário) → catálogo oficial por UUID aplicado apenas às unidades autorizadas → sujeito estável SHA-256 do UUID CRM → corpo → declaração → POST fixo `/functions/v1/crm-acompanhamento` (sem redirecionamento, 15s, 1 MB) → validação exclusiva `respostaDiretaV2` → nova verificação de sessão/escopo antes de devolver.

Declaração ES256 (`Authorization: Bearer`): header `{alg:ES256,typ:evo-crm-request+jwt,kid}`; claims `iss`/`aud` de homologação, `purpose=acompanhamento_alunos`, `method=POST`, `path=/functions/v1/crm-acompanhamento`, `sub=crm_user_ref`, `sid`=SHA-256 da sessão, `unit_id`, `unit_ids` autorizadas, `aba`, `body_sha256` do corpo exato, `jti` aleatório, `iat/nbf`, `exp ≤ iat+60`.

Erros (sem repassar corpo do OS): 401/403 → `sem_acesso` (revogada); 409/422 → sem cobertura; 429 → `limite`; demais/timeout → `indisponivel`. Outras sete abas: indisponíveis (recusadas antes de qualquer chamada).

## Armazenamento da chave (não criado)
Secrets previstos: `EVO_OS_CRM_ES256_PRIVATE_JWK` (JWK EC P-256 privado), `EVO_OS_CRM_ES256_KID`, `EVO_OS_DIRETO_HABILITADO=true`. Ausente qualquer um → `integracao_desligada`. A pública vai ao OS.

## Testes (sintéticos)
`_shared/acompanhamentoDireto.bun.test.ts` + contrato existente: 17 aprovados, 53 asserções — assinatura verificada com chave gerada no teste, hash do corpo, nonce único, validade >60s recusada, `dias` restrito, sete abas/E0 fora, mapeamento de erros, limitador. Nenhuma chamada ao OS, nenhum aluno real. **Não é integração real.**

## Dependências restantes
1. Implantação autorizada da correção CRM (não executada), separada de publicação visual.
2. Comprovar correspondência entre privada/kid armazenados no CRM e pública aprovada no OS, com iss/aud de homologação. Nomes de Secrets existentes não comprovam valores ou aprovação.
3. Aprovação de teste autenticado controlado/ativação restrita com sessão legítima; conexão continua sem ativação nesta etapa. Não houve leitura autorizada entre servidores.
4. Limite local permanece por instância; o OS segue autoritativo (Retry-After ainda não lido).

## Escopo coletivo oficial — 22/11/2026
- Contrato confirmado no snapshot OS `b43627c1`: `crmDirectAuth.ts` exige claim assinado `unit_ids`; `crmDirectHandler.ts` e RPCs coletivos restringem a unidade pedida às assinadas. Não exige vínculo/concessão OAuth individual.
- Catálogo estático explícito dos três pares CRM↔OS, após conferir IDs CRM em leitura administrativa; nomes nunca resolvem vínculos em execução. Aflitos/Santa Cruz sem par aprovado continuam sem cobertura.
- O catálogo não concede permissão: intersecta apenas a lista reconstruída no servidor a cada consulta, por papéis persistidos, páginas, vínculos, unidades ativas/visíveis e termo PI. Lista vazia/falha concede nada; acesso de admin continua dependendo de papel confirmado, não de padrão geral.
- Corpo do navegador continua estrito e não aceita `unit_ids`, `crm_user_ref` ou permissões. Corpo OS mantém somente os campos contratados; permissões existem apenas no JWT assinado.
- `sub`/`crm_user_ref` são SHA-256 com domínio do UUID autenticado, sem associação por nome/e-mail nem criação de registros. OAuth v1 e suas tabelas/fluxos permanecem intactos.
- Escopo é relido após a resposta; redução de qualquer unidade assinada descarta a leitura.

### Evidências direcionadas
- 25 testes aprovados, 0 falhas, 97 asserções, em 3 arquivos existentes; assinatura ES256, catálogo oficial, ausência/duplicação/escopo inválido, E2/E5 e regressões de autorização/transporte.
- Verificador oficial OS (`verifyAssertion` do snapshot acima), com verificação JOSE real e par exclusivamente sintético em memória: aceita E2 e E5 com `unit_ids`; recusa adulteração do corpo em ambas. Offline, **não é comunicação autenticada hospedada**.
- `deno check --no-config --node-modules-dir=none` aprovado para o entrypoint completo. Primeira tentativa dependia da resolução local npm; verificação corrigida sem instalar/mudar configuração do projeto.
- POST inválido `{}` sem token ao destino autorizado retornou HTTP 400: prova apenas alcance do endpoint, não chave aprovada, acesso, nonce persistido ou leitura real. Nenhum aluno foi consultado.
- Compilação automática da prévia OK. Sem geração de chaves, Secret alterada, migração, concessão, implantação, ativação ou publicação.

## Correção de compatibilidade (22/11/2026)
- Cabeçalho `typ: evo-crm-request+jwt`; claims assinados `method: POST`, `path: /functions/v1/crm-acompanhamento`.
- `kid` restrito a `[A-Za-z0-9_-]{8,64}`.
- Emissor vem de `EVO_OS_CRM_ISSUER` (8–200, sem espaços, nunca `evo-crm`); sem ele a leitura fica desligada.
- Frequência sem `dias` usa 30.
- Normalizador exclusivo `respostaDiretaV2` (`versao: 2.0`, `respondido_em`); `respostaOS` v1/OAuth intacto.
- Aniversariantes preserva `contatos[]`, `ano`, `confirmado_em`, `atualizado_em`; Frequência preserva `dias`, `periodo`, `cobertura`, `regioes`, `faixas`, `agregados` com null, sem taxas derivadas.
- Formato E2/E5 ajustado ao contrato oficial v2 (contatos[] {ano, confirmado_em}; Frequência com periodo_inicio/fim, cobertura_inicio, atualizado_em e agregados com regioes/faixas). Pendente: emissor aprovado, chaves, vínculos, implantação e ativação.
