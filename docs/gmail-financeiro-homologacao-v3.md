# Gmail Financeiro — Homologação V3

## Resultado em 06/12/2026

**Não apta para produção.** Boleto e nota reais foram lidos e comparados após autorização dos dois domínios. Há divergências de classificação e pendências de resiliência/duplicidade real. Todos os controles continuam desligados. Nenhum lançamento, aviso Telegram, alteração de e-mail ou publicação foi realizado; a automação externa foi preservada.

## Investigação da caixa

- Conexão existente **Financeiro Evo**, conta financeiro.evoclub@gmail.com, reutilizada sem autenticação nova ou ampliação de escopos.
- Busca em toda a caixa, incluindo arquivados, spam e lixeira, sem limite de datas: os números de boleto 599093375 e 599091786 e os termos financeiros pesquisados não retornaram mensagens antes do encaminhamento.
- Busca geral retornou 53 mensagens, sem próxima página. Mensagens agrupadas são retornadas individualmente pela consulta usada na integração.
- Somente marcadores de sistema foram encontrados; nenhum marcador personalizado financeiro.
- Consulta de filtros retornou HTTP 204, sem conteúdo: **não comprova ausência de filtros**. Não foi solicitado escopo adicional de configurações.
- O encaminhamento informa que o original foi enviado para emanuel.paes@gmail.com por Mariana Izidro - EVO, via noreply@fiti.app, em 06/12/2026 às 00h32. O encaminhamento chegou à conta financeira às 09h06 Recife.
- O corpo HTML/texto contém cobrança EVO API PRO: 12/2026, valor R$ 75,47, vencimento 16/12/2026, com boleto no PJBank e nota no NotaGateway. **Esses dados vêm do e-mail, não de extração fiscal homologada.**
- Isso comprova uma diferença de caixa destinatária para essa cobrança, não a localização dos dois boletos numerados anteriormente.
- Nenhuma outra conta foi vinculada ou investigada sem necessidade/autorização.

## Documentos reais

Foi encontrada uma mensagem real com dois links de documentos, sem PDF/XML anexado:

| Documento | Resultado |
|---|---|
| Boleto EVO API PRO, 599091786 | PDF PJBank HTTP 200, 431.908 bytes na comparação; CNPJ, valor, número, linha e vencimento conferidos |
| Nota fiscal 479868 | PDF NotaGateway HTTP 200, 86.740 bytes; fornecedor, tomador, número, competência, emissão e valor conferidos |

O cabeçalho visual e um link para a página do EVO também foram contabilizados pela regra V2 de links autorizados: um retornou 404 e o outro HTML sem documento. **São dois falsos candidatos, não documentos financeiros homologados.** Não foram usados como evidência de extração.

O proprietário autorizou somente api.pjbank.com.br e api.notagateway.com.br. Não houve ampliação de escopos OAuth. A identificação de Setúbal foi confirmada pelo CNPJ do pagador, não pelo nome do e-mail.

| Campo | Boleto | Nota fiscal | Comparação |
|---|---|---|---|
| Fornecedor | EVO W12 Inovações Tecnológicas Ltda | Mesmo fornecedor | Confere |
| CNPJ fornecedor | 12.799.249/0001-98 | 12.799.249/0001-98 | Confere; não confundiu com PJBank intermediário |
| CNPJ pagador | 67.802.937/0001-51 | 67.802.937/0001-51 | Confere, Setúbal |
| Valor | R$ 75,47 | R$ 75,47 | Confere |
| Vencimento | 16/12/2026 | Não impresso, null | Confere, não inventado |
| Competência | Não impressa, null | 2026-12 | Confere; original indica 02/12/2026 |
| Linha digitável | 48190.00003 00005.150594 90917.860141 1 16620000007547 | Não há | Confere |
| Número | 599091786 | 479868 | Confere |
| Categoria extraída | Outros | Serviços terceirizados | Divergência para a mesma obrigação; exige revisão humana |
| Centro de custo | Não identificado | Não identificado | Sem fonte no extrator V2; não atribuído |
| Chave fiscal | Não há | Chave NFS-e nacional impressa, mas não extraída | Limitação: campo atual é chave NF-e de 44 dígitos, não chave NFS-e |

Os originais foram comparados visualmente e por texto. O leitor pypdf falhou no boleto; pdftotext/pdftoppm permitiram a comparação, sem modificar o documento.

Não existe conta de Setúbal correspondente à linha, aos números ou a fornecedor+valor consultados. Portanto o caso **não prova duplicidade com lançamento real existente**. O boleto e a nota na mesma mensagem foram sinalizados reciprocamente como possível mesma obrigação pelo fornecedor/valor; essa semelhança exige revisão, não prova identidade da obrigação. Não houve criação de duas contas.

O boleto 599091786 anteriormente não encontrado foi agora recuperado pelo link encaminhado. O 599093375 continua não localizado.

## Implementações incrementais

- Painel de conferência por documento com campos fiscais/financeiros, resultado da duplicidade, original sob acesso autorizado e prévias de lançamento pendente e Telegram.
- Reprocessamento manual com confirmação, limitado à auditoria; extrações válidas do mesmo arquivo são reaproveitadas.
- Correspondência entre documentos da auditoria Gmail para sinalizar duplicidade e possível nota/boleto da mesma obrigação, além da consulta V2 ao histórico do Contas a Pagar. A correspondência não cria nem vincula contas automaticamente.
- Controles separados de leitura automática, criação de contas pendentes e notificações Telegram. Todos falsos, sem habilitação disponível nesta homologação; o servidor recusa tentativas de ativação.
- Correção da decodificação de parâmetros HTML nos links.
- Manutenção de execuções interrompidas movida para depois da autenticação.
- Centro de custo e custo por documento ficam explicitamente não identificados quando não há fonte; não foram inventados.

## Testes efetivamente executados

### Automatizados

**28 testes Deno e 1 teste SQL local Bun/PGlite passaram, 0 falharam**, com Deno `--no-check` (não equivale a typecheck):

- 10 regras fiscais/classificação, exclusão de Folha, unidade, duplicidade e anexos/XML;
- 6 testes de links e parâmetros HTML;
- 4 testes de seleção/paginação/checkpoint;
- 8 testes V3, incluindo controles desligados, duplicado sem prévia, ausência de valores inventados e falhas **simuladas** Gmail 401, 429 e 503 com recuperação em chamada posterior, sem retry automático.
- 1 teste SQL local, 5 verificações: nota sem vencimento vinculada só com mesma mensagem/fornecedor/valor; outras mensagens, fornecedores e valores não passam; linha repetida é duplicada. Nenhuma conta real foi alterada pelo teste.

### Reais

- Perfil Gmail HTTP 200 usando as credenciais vinculadas diretamente no servidor, **sem sessão Gmail do navegador**. Isso comprova acesso do servidor, não renovação de token nem um novo ciclo cron V3.
- Sincronização manual autenticada no painel: HTTP 200, 1 e-mail novo, 4 candidatos de link, 4 pendências, 0 chamadas IA, sem checkpoint pendente.
- Reprocessamento manual pelo painel: HTTP 200, mesmos 4 registros/4 identidades distintas, 0 IA. **Sem duplicação de registros**, mas não prova ainda o bloqueio de uma conta financeira real.
- Navegador desktop: painel autenticado, sincronização e abertura da conferência; nenhum erro JavaScript registrado.
- Navegador celular 390 × 844: conferência sem transbordamento horizontal interno; três controles desligados e desabilitados; tentativa de carregar original recusada pelo domínio não autorizado.
- Prévia retornou impedimento, não lançamento/notificação fictícios.
- Após autorização: reprocessamento real leu 2 PDFs com 2 chamadas IA; após ajuste da correspondência, reprocessamento sinalizou os dois como possível mesma obrigação, mantendo quatro identidades de documento e sem criar contas.
- Um PDF de boleto recuperado novamente gerou novo hash e uma nova leitura IA (PDF gerado pelo fornecedor pode mudar entre acessos); a nota foi reaproveitada. Não foi alegado custo zero para essa revisão.
- Conferência autenticada carregou o original em iframe e disponibilizou download, exibindo CNPJ, valor, linha e vínculo; a renderização completa do PDF dentro do iframe não foi comprovada pelo screenshot (capturado durante carregamento). O documento foi validado separadamente pelas imagens renderizadas do PDF original.
- Compilação automática do preview: último registro `build OK`. Nenhum build manual ou typecheck foi executado nesta etapa.

## Resiliência: o que não foi comprovado

- Expiração e renovação OAuth reais não observadas/forçadas. O gerenciamento é da conexão existente; não houve revogação ou troca de credenciais.
- Falha externa Gmail real não ocorreu; somente 401/429/503 simulados no transporte isolado.
- Indisponibilidade real ou simulada da IA não foi exercitada nesta V3, pois os documentos continuam bloqueados antes da extração.
- Interrupção real durante paginação e retomada V3 não foram provocadas. Os testes puros passaram; a homologação real anterior V2 permanece como evidência separada.
- Falhas reais de link: HTML sem documento e HTTP 404 dos candidatos não financeiros. Os documentos financeiros ficaram bloqueados por autorização, não por indisponibilidade demonstrada.
- Correspondência nota/boleto real foi sinalizada e comparada; duplicidade com conta existente continua pendente por falta de documento já cadastrado.

## Consumo e custo mensal

- Janela V3 verificada: **3 solicitações IA bem-sucedidas, 0,601856 crédito**: boleto inicial 0,24677; nota 0,29917; segunda leitura do boleto 0,055916.
- Primeira extração do par: 0,54594 crédito. Média ilustrativa inicial: 0,27297 crédito/documento; não representa amostra ampla nem inclui reprocessamento/infraestrutura.
- Estimativa condicionada: 100 novos documentos/mês com custo semelhante custariam cerca de 27,297 créditos IA, mais reprocessamentos. O volume mensal não foi informado; não é previsão fechada de despesa.
- Nenhuma conversão para reais foi presumida. XML estruturado e conteúdo reaproveitado não requerem nova IA.

## Arquivos principais

- `supabase/functions/gmail-financeiro/index.ts`
- `supabase/functions/_shared/gmailFinanceiroHomologacao.ts` e testes
- `supabase/functions/_shared/gmailFinanceiroLinks.ts` e testes
- `src/pages/admin/GmailFinanceiro.tsx`
- `src/pages/admin/GmailDocumentoDialog.tsx`
- Migração aditiva `0089_gmail_financeiro_homologacao_v3.sql` e arquivos gerados pelo mecanismo de migração
- Migração `0090_gmail_auditoria_vinculo_nota_sem_vencimento.sql` e teste local `scripts/gmailFinanceiroSql.test.ts`
- `src/AGENTS.md`, `roadmap.md`, este relatório

A função de homologação foi implantada para testar o dry-run; isso não publica a interface nem ativa automações. A V2 foi preservada, com acréscimos específicos da V3. Nenhuma autorização de produção foi solicitada, pois a homologação real não terminou.