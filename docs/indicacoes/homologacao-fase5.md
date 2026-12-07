# Clube de Indicações — Fase 5: homologação parcial de Setúbal

Data: 07/12/2026. Sem publicação, desconto real, mensagem ou alteração de contrato.

## Resultado

Central de benefícios disponível no preview, agrupada por indicador e com filtros de nome, situação e competência. Cada indicação informa as pendências. Nomes históricos permanecem textos, nunca confirmação de identidade. Recepção utiliza o mesmo registro da Fase 4, com código ABC dos dois alunos.

A homologação inicial analisou 39 indicações: 0 elegíveis comprovadas, 39 pendentes. Todas dependem de confirmação humana do vínculo e dados financeiros oficiais. Mensalidade real, desconto, mensalidade após desconto, receita oficial contratada, receita recebida, custo potencial e impacto líquido permanecem indisponíveis, não estimados e não representados como zero financeiro.

Consulta oficial existente: HTTP 200, estado `sem_conferencia`, publicação nula. Credencial de teste inválida: HTTP 401 sem acesso. Não houve implementação de novo endpoint financeiro.

O espelho de Setúbal tinha 343 cadastros Active e 3 NaoAtivo; última sincronização dos ativos em 07/12/2026 às 04h00 Recife. Status cadastral não prova situação contratual.

Na verificação posterior a base viva passou a 40 indicações textuais. Este relatório e a lista individual registram o recorte de 39 efetivamente analisado no navegador, não afirmam congelamento da base nem origem da alteração concorrente. Contagem final de registros confirmados e histórico de simulação: ambos 0. Nenhum teste desta execução gravou indicações reais.

## Fontes existentes EVO OS / EVO Connect

Inspeção somente leitura de snapshots de código dos dois projetos, sem consulta ao banco externo. Encontrados cadastro de alunos e contratos, importações de pagamentos e registros de sincronização. O valor de contrato mapeado de saleValue não comprova mensalidade. Pagamentos importados não possuem vínculo normalizado inequívoco aluno/contrato/cobrança/competência; inadimplência agregada manual não comprova situação individual.

Não foi possível consultar linhas financeiras reais do EVO OS neste projeto: não há conexão de leitura desse banco disponível. As tabelas existem no código, mas seu preenchimento/cobertura real não foi certificado. Documento separado especifica o contrato necessário para reaproveitar as estruturas existentes.

Evidências de código:
- EVO OS: `supabase/functions/abcevo-sync/index.ts`, mapeamento alunos/contratos, valor saleValue e logs de coleta.
- EVO OS: `supabase/migrations/20260927090000_receivables_evo_payments.sql`, pagamentos sem identidade ABC/contrato/competência normalizada.
- EVO OS: `src/lib/evoPaymentParser.ts`, `src/lib/evoPaymentImport.ts`, `src/hooks/useEvoReceivablesRows.ts`, classificação/importação e período pela efetivação, não competência.
- EVO OS: `supabase/functions/abcevo-sync/diag_recebiveis.ts`, diagnósticos não persistidos e vínculos potencialmente ambíguos.
- EVO OS: `src/hooks/useStatusFinanceiro.ts`, foto agregada manual.
- EVO Connect MCP: `src/lib/mcp/tools/consultar-aluno.ts`, `listar-contratos.ts` e `src/lib/evo/client.ts`; contrato atual de alunos/contratos, sem recebíveis/pagamentos.

## Permissões e persistência

Busca da recepção reutiliza o espelho existente por uma projeção controlada: código, nome, situação e sincronização. Sem telefones, documentos ou informações clínicas. Exige sessão, papel persistido, vínculo/unidade ativa, acesso à página e liberação do termo. RLS do espelho completo permanece igual.

Histórico mensal preparado em tabela aditiva, somente simulação, com revisões imutáveis. Mesma unidade/competência/indicador/evidência retorna o registro existente; mudança mantém revisão anterior e motivo. Gravação exclusiva do serviço. Não há chamada UI/cron a esse gravador e não foi criado agendamento. Não é uma revalidação financeira operacional já homologada: aguarda contrato/dados oficiais.

## Experiência da recepção

Login real autorizado da Danúbia e login real do administrador: desktop 1280×1800 e celular 390×844.

Executado: seleção explícita de Setúbal, consulta do cadastro real, pesquisa por nome, seleção dos dois códigos ABC, botão de registro habilitado sem clicar, lista de 39 históricos, filtros da Central, pendência individual, competência atual Recife, mudança de competência e histórico vazio.

Administrador: saída de Setúbal remove Central e seleções pendentes. Danúbia: seletor mostrou apenas Setúbal ativa; não foram concedidas permissões extras.

Não executado em produção: clique para gravar, confirmação/rejeição de indicação, concessão ou histórico financeiro. A gravação e proteções foram testadas somente no banco descartável. Capturas mostram o fluxo, não prova de gravação real. Avisos de referências React do visual anterior persistem; nenhum erro de página foi observado nos testes concluídos.

## Campo na matrícula

`LeadDetail.tsx` já possui Quem Indicou, atualmente texto livre. O registro de lead não tem identidade ABC estável. Incorporar a busca oficial é possível, mas trocar somente o campo não garantiria o vínculo entre matrícula CRM e aluno ABC e criaria risco de atribuir identidade por nome. Mantido sem alteração nesta fase; integração transacional ao fluxo exige identidade oficial e validação específica. O registro dedicado existente continua sendo o fluxo único do Clube, sem página pública.

## Testes efetivamente executados

- Fase 4 própria: 6 testes de persistência + 8 do motor = 14.
- Regularização Fase 3: 17.
- Apresentação oficial: 11.
- Regras legadas de indicações: 10.
- Total anterior de indicações reexecutado: 52 aprovados, 0 falhas. Não foi localizada uma suíte específica de 42: a contagem anterior informada não coincide com os arquivos verificados.
- Fase 5 nova: 11 regras de evidência/competência/finanças + 7 testes em banco descartável = 18 aprovados, 0 falhas.
- Contrato da função oficial: 10 Deno aprovados, sem chamadas externas de teste.
- Suíte ampla Bun antes: 566 aprovados, 22 falhas, 2 erros de módulos; depois: 584 aprovados, mesmas 22 falhas e 2 erros. Nomes de falhas e arquivos correspondem à execução anterior.
- Execução por lista explícita dos testes ativos: 562 aprovados, 0 falhas, 69 arquivos. Alguns testes importam fixtures do pacote histórico; isto não é validação de todas as funções Deno.
- Suíte ampla Deno: primeiro bloqueada por resolução de dependência; execução com cache isolado encontrou mistura de testes Bun/Deno e tipagens antigas; lista nativa tipada bloqueada por 2 comparações antigas em `_shared/zapi.ts`.
- Suíte nativa de comportamento Deno com checagem de tipos desligada: 487 aprovados e 11 falhas em segurança FU, janelas/digest gerencial, pausa, handler de indicadores e resumo gerencial. Não constitui suíte verde nem resolve os erros de tipagem. Arquivos não foram alterados pela Fase 5.
- Build de produção Vite aprovado. Compilação automática após último ajuste: build OK. Sem reinstalação de pacotes ou alteração de lockfile nesta fase.
- Playwright: dois perfis reais autorizados, desktop/mobile, sem gravações; capturas inspecionadas.

## Falhas gerais e limites

As 22 falhas Bun pertencem a cópias históricas: edição de lead com parseCep não definido (2); gates por perfil com usePaginaBloqueada não definido (20). Dois erros de carregamento por módulos ausentes do pacote histórico. Não foram refatorados módulos fora do Clube.

As 11 falhas Deno foram identificadas na suíte atual; não foi executada uma cópia completa do commit anterior para comprovar temporalmente cada uma. A Fase 5 não modificou seus arquivos. Portanto, a suíte geral não pode ser declarada integralmente aprovada e nenhuma publicação é autorizada por este relatório.

## Pendências para aprovação final

1. Consulta financeira oficial e amostras de Setúbal, com identificação e competência integral verificáveis.
2. Conferência humana das indicações antigas pelos códigos de ambos os alunos.
3. Decisões da direção sobre teto, inadimplência, trancamento, cancelamento, reativação e data de corte.
4. Homologação ponta a ponta financeira e rotina mensal, sem efeitos reais, após disponibilidade do contrato.
5. Tratamento das falhas da suíte geral em escopo autorizado separado.

## Reversão

Ocultar a Central e restaurar a leitura anterior do módulo desabilita a nova experiência, sem alterar indicações, matrículas ou contratos. Manter estruturas aditivas e histórico intactos; não apagar tabelas ou evidências. A busca anterior pelo espelho continua restrita à gestão e não atende recepção. Não ativar rotina durante reversão.
