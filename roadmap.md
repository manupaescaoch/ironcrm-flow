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
- [ ] Caixa pessoal e respectivo marcador: fora deste piloto; somente mediante autorização futura.
