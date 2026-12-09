# Backup comercial e desativação reversível — Boa Viagem e Madalena

- [x] Diagnosticar unidades, base comercial, históricos, vínculos, automações e mecanismo reversível de status.
- [x] Exportar todos os leads e históricos das duas unidades, sem paginação, com identificadores preservados.
- [x] Validar contagens, relacionamentos, integridade, abas e possibilidade de importação antes de desativar.
- [x] Restringir o backup ao proprietário/administradores autorizados e disponibilizá-lo em Arquivos.
- [x] Desativar somente Boa Viagem e Madalena após validação integral, sem excluir dados nem afetar Setúbal.
- [x] Executar regressões de Setúbal e registrar status, automações, permissões, economia e pendências.

# Plano de categorias financeiras — diagnóstico e simulação

- [x] Inventariar categorias, vínculos financeiros, fornecedores, regras e dependências.
- [x] Exportar backup do cadastro e dos relacionamentos atuais, sem alterar dados.
- [x] Simular estrutura gerencial, aliases e consolidações sem reclassificar históricos.
- [x] Apresentar impactos, decisões humanas, plano de migração e reversão.
- [ ] GD Rental confirmada como financiamento de ativos: separar ativo, principal e juros somente com contrato e cronograma de amortização; dry-run permanece sem alocação de valores.
- [ ] Sicoob PA confirmado como empréstimo: separar principal e juros somente com contrato e amortização; nenhum valor foi dividido por estimativa.
- [x] Preservar a operação assistida do Gmail Financeiro e todas as integrações; nenhuma publicação estrutural.

# Gmail Financeiro — operação assistida

- [x] Preservar categoria **Sistemas e softwares** e centro de custo **SISTEMAS** para EVO API PRO de Setúbal.
- [x] Validar duplicidades com obrigações reais por linha, código de barras e fornecedor/número, com isolamento por unidade.
- [x] Confirmar conexão OAuth real gerenciada após mais de uma hora, sem nova autenticação ou sessão Gmail no navegador.
- [x] Recuperar uma falha controlada por retentativa real e manter testes de falhas externas.
- [x] Validar idempotência, checkpoint, retomada e trava de concorrência sem duplicar auditoria ou consumir IA novamente.
- [x] Executar 49 regressões aprovadas e compilação automática do preview.
- [x] Conferir desktop e celular com leitura ativa, contas/Telegram desligados e categoria/centro de custo corretos.
- [x] Iniciar janela de 72 horas em 06/12/2026 às 10:17:52 Recife, com término em 09/12/2026 às 10:17:52.
- [x] Manter somente financeiro.evoclub@gmail.com, Setúbal, sincronizações às 06h/12h/18h e automação externa de contingência.
- [x] Bloquear criação de contas, Telegram, pagamentos, aprovações e baixas.
- [ ] Após 09/12/2026 às 10:17:52 Recife: apresentar relatório consolidado, comparar automação externa x nativa e solicitar autorização separada para lançamentos `pendente_conferencia` e Telegram. **Bloqueio: aguardar o período real de 72 horas.**
- [ ] Após homologar a conta pessoal e obter aprovação dos resultados, decidir separadamente sua entrada na rotina automática; até lá, `ativo_rotina` permanece desligado.

# Gmail Financeiro — homologação da segunda conta

- [x] Confirmar marcador, OAuth e bloqueios de lançamentos/Telegram antes da leitura.
- [x] Executar sincronização manual dry-run exclusivamente do marcador EVO/Financeiro: 7 e-mails processados após retentativa dos 3 que falharam na primeira execução.
- [x] Validar extração, identificação de Setúbal e classificação: 1 boleto simulado, 1 nota vinculada ao boleto e documentos de outras unidades/sem identificação fora da simulação.
- [x] Testar prevenção de duplicidades: boleto e arquivo idêntico entre as contas bloqueados; linha digitável, código de barras, fornecedor/número e isolamento por unidade aprovados.
- [x] Confirmar idempotência na repetição: 7 e-mails encontrados, 0 reprocessados e 0 novas leituras de IA.
- [x] Manter 0 contas criadas, 0 notificações, checkpoint concluído e segunda conta fora da rotina automática.
- [x] Entrada da conta pessoal na rotina automática autorizada e confirmada na execução real de 06/12/2026 às 12h Recife.

# EVO OS Categorias — última validação antes da publicação

- [x] Validar persistência em PostgreSQL descartável: UUID, nome canônico, unidade, histórico e revogação aprovados; tipo `income` aceito indevidamente e cache com 25h ainda utilizável (4 testes aprovados, 2 reprovados).
- [x] Validar disponibilidade e autorização: revogação temporária e bloqueio aprovados nos 6 testes Deno do catálogo; revalidação ao vivo antes de novos lançamentos não existe no fluxo atual.
- [x] Confirmar agenda ativa a cada seis horas, sem alterá-la.
- [x] Reinstalar 598 pacotes/752 dependências sem mudanças; frontend atual: 509 testes aprovados e build OK.
- [x] Registrar bloqueios de regressão: suíte Deno completa não inicia por exportação de pacote após reinstalação; typecheck acusa versões duplicadas de Vite; suíte ampliada histórica teve 607 aprovações e 32 falhas em fixtures antigas.
- [x] Conferir Aflitos, Santa Cruz e Setúbal no preview, sem erros de console e sem salvar; unidades sem catálogo mantêm aviso e fluxo legado.
- [x] Manter publicação bloqueada, sem candidata/rollback, porque os critérios obrigatórios não foram todos aprovados; nenhuma conta fictícia ou histórico real foi alterado.
- [x] Critérios reprovados corrigidos e nova rodada completa aprovada na verificação final abaixo; autorização final de publicação ainda não concedida.

# Gmail Financeiro — ativação automática da segunda conta

- [x] Ativar a conta pessoal homologada na agenda existente, restrita ao marcador EVO/Financeiro e ao dry-run.
- [x] Confirmar a primeira execução automática das duas contas pelo servidor em 06/12/2026 às 12h Recife: financeiro 1 e-mail localizado, pessoal 7, ambas `ok`, 0 processados, 0 documentos, 0 duplicidades, 0 falhas e 0 IA nesta rodada.
- [x] Exibir indicadores individuais e consolidados no painel, preservando o encerramento em 09/12/2026 às 10h17 Recife; 4 testes aprovados e preview desktop/celular sem erros ou rolagem horizontal.
- [x] Manter contas/Telegram/pagamentos bloqueados e automação externa inalterada; próxima leitura às 18h Recife.
- [x] Publicação não realizada; bloqueios do catálogo e typecheck resolvidos posteriormente, com a correção 50749ca5 preservada e build OK.

# Regularização pontual de cobranças — 05 e 06/12/2026

- [x] Sincronizar manualmente as duas contas: financeiro 1 e-mail localizado, pessoal 7 somente pelo marcador; 0 reprocessados e 0 chamadas de IA.
- [x] Revalidar o catálogo oficial (74 categorias) e conferir Setúbal, documentos e histórico sem contas preexistentes para os dois boletos.
- [x] Cadastrar excepcionalmente 599093375 (R$ 213,35) e 599091786 (R$ 75,47), vencimento 16/12/2026, categoria oficial Sistemas, status pendente_conferencia e origem Gmail.
- [x] Anexar os quatro PDFs originais no armazenamento privado, vinculando notas 484978 e 479868 às respectivas obrigações; cada conta tem somente um registro.
- [x] Confirmar os dois lançamentos e anexos na tela de Setúbal; criação automática e Telegram permanecem desligados, sem aprovações, pagamentos ou publicação.
- [x] Manter “Sistemas e softwares” na classificação gerencial das duas contas, preservando a categoria oficial “Sistemas”, conforme resposta do proprietário; leitura posterior confirmou os dois campos.

# Verificação final de regressão — Gmail e categorias oficiais

- [x] Preservar a correção do commit 50749ca5 e confirmar build de produção.
- [x] Homologar novamente as duas contas Gmail em dry-run: financeiro 1 e-mail localizado, pessoal 7 no marcador EVO/Financeiro, 0 reprocessados/documentos/duplicidades/falhas/IA nesta rodada; Setúbal preservado.
- [x] Resolver os bloqueios do catálogo: somente despesa ativa da mesma unidade, cache temporário limitado a 24h, revogação bloqueada e revalidação ao vivo antes de novos lançamentos com permissão Contas a Pagar + vínculo de unidade.
- [x] Regredir Contas a Pagar e Telegram: 79 testes Deno + 14 testes Bun/PGlite aprovados, sem lançamentos ou mensagens reais.
- [x] Confirmar build OK, 73 categorias revalidadas, operação assistida até 09/12/2026 às 10h17 Recife e lançamentos/Telegram/aprovações/pagamentos bloqueados. Scanner sem achados críticos; alertas não críticos preexistentes fora deste escopo permanecem. Pronta para avaliação de publicação, sem publicar.

# Clube de Indicações — Fase 5, Setúbal

- [x] Conferir fontes acessíveis: recorte de 39 históricos, todos pendentes; sem confirmar vínculos ou estimar valores. Finanças oficiais seguem bloqueadas pelo contrato ausente.
- [x] Disponibilizar Central de benefícios com filtros e motivos individuais de pendência.
- [x] Corrigir busca mínima da recepção, preservando RLS; matrícula avaliada, sem mudança até existir identidade ABC estável.
- [x] Preparar persistência de simulação idempotente, histórico imutável e motivos; nenhuma chamada ou rotina mensal ligada.
- [x] Executar regressões e conferir administrador/Danúbia desktop/celular; relatório documenta falhas gerais e limites, sem publicação.
- [x] Homologar busca/seleção com conta real autorizada da Danúbia desktop/mobile, sem gravar indicações.
- [ ] Integrar finanças oficiais: aguarda contrato financeiro e publicação verificável de mensalidades/pagamentos pelo EVO OS/EVO Connect.

- [x] Inspecionar snapshots de código/esquema do EVO OS/EVO Connect e documentar contrato financeiro necessário; banco externo não disponível aqui, sem nova integração financeira.

# Clube de Indicações — Fase 7

- [x] Confirmar /indicacoes e Central existentes e preservar fases anteriores.
- [x] Simplificar preparação da Fase 7: gerência vê resumo/exceções; auditoria D-3 e motor existente preparados sem I/O.
- [x] Testar candidato de persistência/revisões/permissões somente em banco descartável: 17 testes da Fase 7 aprovados.
- [x] Conferir preview desktop/celular e regressões do Clube; 87 testes selecionados aprovados, cinco falhas anteriores da Fase 5.1 documentadas em docs/indicacoes/homologacao-fase7.md.
- [x] Validar simplificação: 14 testes aprovados, preview desktop/celular conferido e build OK; sem integração ou agendamento ativos.
- [ ] Ativar integração direta e auditoria diária: bloqueado, depende de homologação oficial e autorização separada.

# Recepção compartilhada — Enviado no Comercial de Setúbal

- [x] Liberar NPS, boas-vindas/M+3/M+32 e aniversários como RECEPÇÃO.
- [ ] Vincular o Telegram da recepção pelo link gerado em Automações → Canais → Telegram (depende da equipe abrir o link).
