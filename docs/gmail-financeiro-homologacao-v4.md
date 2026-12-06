# Gmail Financeiro — Homologação final V4

## Parecer em 06/12/2026

**Não apta para produção financeira assistida neste estado.** A leitura e a conferência manual estão homologadas para o par real de Setúbal. A criação de contas e as notificações continuam intencionalmente não implementadas na função de homologação: os controles existentes não representam um caminho de produção já validado. Não é seguro declarar a integração apta apenas porque a simulação passou.

Nenhuma conta, fornecedor ou categoria foi criado; nenhum Telegram foi enviado; nenhuma credencial foi revogada, caixa pessoal conectada, automação externa desativada ou interface publicada. Somente a função de homologação recebeu os ajustes necessários às prévias e aos testes. Não houve nova chamada de IA na V4.

## 1. Classificação real

- Fornecedor existente e ativo: **EVO W12 INOVACOES TECNOLOGICAS LTDA**, CNPJ 12.799.249/0001-98. Não foi criado outro cadastro.
- Histórico de Setúbal: quatro despesas do fornecedor, valores R$ 75,00, R$ 550,00, R$ 75,00 e R$ 75,00, todas classificadas como **Outros**. Uma tem conferência explicitamente aprovada.
- Categoria sugerida na prévia: **Outros**, com referência ao histórico aprovado do mesmo CNPJ. A despesa aprovada de R$ 550,00 não comprova sozinha a natureza do serviço API PRO de R$ 75,47; permanece revisão humana obrigatória.
- Centro de custo: definido pelo proprietário em 06/12 como **SISTEMAS** para o CNPJ fornecedor 12.799.249/0001-98, guardado na configuração do Gmail Financeiro e exibido como sugestão na conferência. O histórico de Setúbal não tinha centro de custo preenchido em nenhum dos quatro registros; a definição não é aprovação automática.
- Descrições antigas variam entre EVO NFE, NOTA FISCAL, nome do fornecedor e NFE - SERVIÇO: 10/2026. **Não existe descrição padronizada segura no histórico.** A prévia usa a descrição impressa na nota: EVO API PRO: 12/2026.
- Competência proposta: **2026-12**, comprovada pela nota real, não copiada de uma conta antiga.

Não foi alterada a extração original da categoria de nenhum documento: boleto = Outros; nota = Serviços terceirizados. A sugestão histórica aparece separadamente, sem transformar a divergência em aprovação automática.

## 2. Documentos e duplicidade

Documentos reais homologados anteriormente e conferidos novamente na V4 por seus dados persistidos: boleto **599091786** e nota **479868**, ambos R$ 75,47, mesmo fornecedor e pagador de Setúbal. A V4 não baixou novamente os PDFs nem realizou outra extração.

Consulta integral, sem paginação/limite de linhas no banco: **86 contas de Setúbal**. Nenhuma corresponde à linha digitável, aos números dos documentos ou ao mesmo fornecedor + R$ 75,47. **Não foi encontrada obrigação existente para esse par; não há identificador de conta a apresentar.** As despesas antigas de R$ 75,00 não são evidência de duplicidade da cobrança de R$ 75,47.

O par gera uma **proposta revisável de uma obrigação de R$ 75,47 com dois documentos**, não duas obrigações somadas. Ainda não há vinculação efetiva desses documentos a uma conta: isso depende do caminho de gravação assistida, aprovação e identidade transacional.

Validação real independente: a ação de teste do servidor consultou uma cobrança histórica com linha digitável e confirmou o mesmo registro como duplicado, HTTP 200, bloqueada=true. A chamada SQL direta a essa função foi recusada pela permissão service-only; a validação foi feita pelo endpoint autorizado, sem ampliar permissões.

Reprocessamento sem duplicação de auditoria já foi exercitado na V3. Nesta V4, concorrência e upsert foram testados em PostgreSQL local isolado com o índice único real da integração. Isso comprova a trava de execução e unicidade de auditoria, **não a unicidade de criação futura de contas entre Gmail e a automação externa**, pois não existe escritor Gmail em produção para testar.

## 3. Testes executados

**39 testes automatizados aprovados, 0 reprovados:** 37 Deno (com `--no-check`, não equivale a typecheck) e 2 Bun/PostgreSQL local. Incluem as regressões V2/V3 e nove testes novos V4.

| Tema | Evidência V4 | Limitação |
|---|---|---|
| Credencial expirada | Transporte simulado retorna 401; erro preservado, chamada posterior recupera | Nenhum token real expirado/revogado |
| Renovação OAuth | Resposta autenticada simulada do gateway e conexão real previamente validada | **Não testa o algoritmo de refresh do provedor nem comprova renovação real** |
| Gmail temporariamente indisponível | 429/503 simulados e próxima leitura bem-sucedida | Sem incidente Gmail real provocado |
| IA indisponível | Extrator simulado falha 503; não retorna dados válidos e próxima execução recupera | Não houve indisponibilidade real de IA |
| Link indisponível | HTTP 503 simulado, retorno seguro, posterior PDF aceito | Sem interromper links reais; 404/HTML reais pertencem à V3 |
| Interrupção | AbortError simulado preservado; trava local libera após marcar execução interrompida | Não foi interrompida uma execução hospedada |
| Checkpoint | Quatro testes existentes de seleção, limite, duplicidade e conclusão passaram | Retomada real anterior V2; sem novo ciclo real interrompido V4 |
| Reprocessamento | Upsert local mantém um registro; regressões da correspondência passaram | V3 é a evidência de reprocessamento real; V4 não repetiu extração |
| Execuções simultâneas | Duas tentativas locais: uma aceita, outra recusada pelo índice único | Não testa escritor financeiro inexistente nem concorrência com integração externa |

Verificação real no navegador com sessão do administrador geral:
- Desktop e celular 390 × 844: abriram a conferência do boleto, HTTP 200, sem erros JavaScript.
- Prévia retornou R$ 75,47, Outros, competência 2026-12, dois documentos e revisão obrigatória, sem elegibilidade automática.
- Três controles falsos e indisponíveis para ativação, nos dois tamanhos.
- Capturas conferidas: prévias visíveis no desktop; campos legíveis e quebrados em linhas no celular. A captura móvel mostra a parte inicial do painel; não certifica todas as interações possíveis.
- Teste real independente de duplicidade histórica pelo servidor: HTTP 200, aprovado.
- Compilação automática do preview: último registro `build OK`. Nenhum build manual executado.

Leitura final: **264 contas totais e 28 documentos de auditoria**, iguais às contagens iniciais da V4; controles leitura/contas/Telegram continuam false.

## 4. Duas caixas Gmail

- financeiro.evoclub@gmail.com: conexão existente vinculada, preservada.
- emanuel.paes@gmail.com: **não conectada ao projeto nem lida nesta etapa**. A existência de uma conexão acessível no workspace não constitui autorização para processar mensagens pessoais.
- Foi preparado e testado um contrato puro candidato: autorização obrigatória, marcador financeiro obrigatório na caixa pessoal, filtro por marcador e identidade de mensagem prefixada pela caixa.
- Não foi instalada uma segunda fonte em execução. O runtime atual ainda usa uma credencial, configuração e checkpoint únicos; a chave persistida de mensagem atual não inclui caixa.
- Para operação multicaixa será necessária alteração aditiva autorizada para checkpoints/identidades por conexão e reserva comum da obrigação. Duplicidade fiscal deve ser por unidade/obrigação, não por caixa ou nome do arquivo.

Sem autorização do proprietário e nome do marcador, a caixa pessoal permanece bloqueada. Não foi criada outra integração.

## 5. Prévia completa — NÃO GRAVADA

| Campo | Proposta |
|---|---|
| Unidade | Setúbal |
| Pagador | 67.802.937/0001-51 |
| Fornecedor existente | EVO W12 INOVACOES TECNOLOGICAS LTDA |
| CNPJ fornecedor | 12.799.249/0001-98 |
| Descrição | EVO API PRO: 12/2026. |
| Categoria sugerida | Outros — histórico aprovado; confirmar aplicação ao serviço |
| Centro de custo | SISTEMAS — definição do proprietário para o CNPJ do fornecedor; conferência humana mantém a palavra final |
| Competência | 2026-12, fonte nota fiscal |
| Valor único | R$ 75,47 |
| Vencimento | 16/12/2026, fonte boleto |
| Forma proposta | Boleto, sujeita à revisão |
| Boleto / nota | 599091786 / 479868 |
| Linha | 48190.00003 00005.150594 90917.860141 1 16620000007547 |
| Situação proposta | Pendente; pendente_conferencia |
| Conta existente | Não localizada |
| Quantidade proposta | Uma obrigação com dois documentos, a confirmar |

### Prévia Telegram — NÃO ENVIADA

Segue os campos do resumo DOCUMENTO RECEBIDO usado pelo Financeiro, sem botões acionáveis ou envio:

```text
PRÉVIA — NÃO ENVIADA
DOCUMENTO RECEBIDO

Unidade: EVO SETÚBAL
Fornecedor: EVO W12 INOVACOES TECNOLOGICAS LTDA
CNPJ do fornecedor: 12.799.249/0001-98
Descrição: EVO API PRO: 12/2026.
Categoria: Outros
Centro de custo: SISTEMAS
Valor: R$ 75,47
Vencimento: 16/12/2026
Competência: 2026-12
Linha digitável: 48190.00003 00005.150594 90917.860141 1 16620000007547
Status: Pendente de conferência
```

## 6. Consumo e estimativa

Logs consultados em 06/12: **9 chamadas IA, 1,475906 crédito acumulado** nas leituras V2/V3; V4 = zero chamada nova. Soma V2 0,87405 + V3 0,601856.

Primeira leitura do par boleto/nota custou 0,54594 crédito, média ilustrativa 0,27297 por documento. Exemplos condicionais: 50 documentos novos/mês ≈ 13,6485 créditos; 100 ≈ 27,297; 200 ≈ 54,594. Não inclui reprocessamento, infraestrutura ou tarifação de outros serviços; não é orçamento em reais. O volume mensal real não foi informado. PDFs regenerados pelo fornecedor podem mudar o hash e exigir nova IA.

## 7. Pendências e plano de ativação

1. Resolvido em 06/12/2026: proprietário autorizou criar **Sistemas e softwares** para EVO API PRO de Setúbal; centro de custo **SISTEMAS**. A sugestão exige fornecedor EVO W12, pagador fiscal de Setúbal e descrição explícita EVO API PRO, permanece revisável e não reclassifica contas históricas. Os resultados anteriores deste relatório registram o estado antes dessa autorização.
2. Aprovar implementação do escritor assistido: reserva transacional por obrigação, um lançamento `pendente_conferencia`, dois documentos vinculados, reprocessamento seguro e teste de concorrência incluindo a origem externa. Não basta consultar duplicidade antes de inserir.
3. Confirmar autorização e marcador da caixa pessoal, se ela entrar no piloto; adaptar identidades/checkpoints de modo aditivo antes de conectá-la.
4. Validar o aviso idempotente para o grupo financeiro configurado de Setúbal, separado da criação da conta. Sem envio real nesta homologação.
5. Renovação OAuth real segue não observada, administrada pelo serviço de conexão; acompanhar primeiro refresh natural sem revogar tokens.
6. Depois dos itens acima, solicitar autorização expressa para um piloto de Setúbal: primeiro leitura automática, depois criação pendente e somente depois notificações, com liberação independente e revisão humana de cada obrigação.

**Autorização solicitada para preparar a etapa assistida após resolver esses pontos; não é autorização presumida para ligar os controles agora.** A automação externa existente permanece intacta; sua coexistência exige proteção comum contra a mesma obrigação antes do piloto financeiro.

## 8. Reversão

- Desligar os três controles imediatamente diante de falha; interromper novos claims, sem revogar a conexão.
- Preservar auditoria, checkpoints, documentos, contas e históricos; não apagar registros financeiros para desfazer um piloto.
- Corrigir/cancelar eventual lançamento errado pelo fluxo financeiro auditado e autorizado, sem baixar pagamento.
- Notificação já entregue não pode ser desfeita por um switch; registrar o ocorrido e corrigir pelo fluxo existente.
- Não desligar a automação externa nem publicar como parte da reversão.

## Arquivos

`supabase/functions/gmail-financeiro/index.ts`; `_shared/gmailFinanceiroHomologacao.ts`; `_shared/gmailFinanceiroLinks.ts`; novo `_shared/gmailFinanceiroV4.ts` e testes; `scripts/gmailFinanceiroSql.test.ts`; `src/pages/admin/GmailDocumentoDialog.tsx`; `roadmap.md`; este relatório. Migração aditiva posterior `0091_gmail_financeiro_centro_custo_sistemas.sql` (só uma coluna nova na configuração, sem alteração de permissões).

## Complemento — categoria autorizada em 06/12/2026

Categoria **Sistemas e softwares** acrescentada ao catálogo de Contas a Pagar e ao catálogo de extração. Sugestão do Gmail restrita ao serviço EVO API PRO com fornecedor e pagador fiscal de Setúbal comprovados; sem descrição do serviço, preserva-se a regra anterior. Nenhuma conta histórica foi modificada. A extração original continua separada da sugestão revisável.

Validação desta alteração: 33 testes Deno (`--no-check`) e 3 testes Bun/PGlite aprovados; conferência autenticada real no preview mostrou a categoria, centro de custo SISTEMAS e prévias não gravada/não enviada. Os três controles permaneceram falsos. Somente a função Gmail de homologação foi implantada, sem publicação do app.