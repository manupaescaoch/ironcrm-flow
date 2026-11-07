# Correção do backup diário — 07/11/2026

**Função:** `daily-crm-backup` (somente). SHA de origem enviado: 2343f9bd.

## Correção
- Leitura paginada por chave primária, até página vazia (independe do limite de 1.000 do servidor).
- Por tabela: contagem antes e depois, exportados = origem, chaves sem duplicidade, até 2 tentativas.
- Cada tabela gravada em JSON (todas as colunas, IDs originais) e relida do armazenamento com SHA-256 conferido.
- Manifesto `completo/<data>/<horário>/MANIFESTO.json`: status, contagens, SHA, ordem de restauração, exclusões.
- Tabela nova não classificada → falha.
- Qualquer falha → `success:false`, HTTP 500, manifesto `falhou`, planilhas do dia não gravadas, sem e-mail de sucesso.
- Planilhas legadas (`<data>_FULL_CRM_LEADS.csv` / `_INTERACOES.csv`) mantidas, mesmas colunas, agora completas, só após sucesso.
- Agendamento (02h Recife), autenticação (chave de automação ou admin) e destino (`backups_crm_iron`) preservados.
  Chamada do agendamento roda em segundo plano (resposta 202), pois o agendador desiste em 5 s.

## Tabelas
- Incluídas: 86 tabelas do CRM, em ordem de chaves estrangeiras; nenhuma aponta para tabela excluída.
- Fora: folha_* (restrita), contas_pagar*, transacoes_bancarias_evo_os, app_config, btg_dda_*, telegram_connection_tokens, ops_push_subscriptions (credenciais/financeiro), visão v_operacional_atendimentos.

## Contagens atuais (07/11, leitura)
- 86 tabelas, 61.361 registros; leads 2.567; interações 3.248; 10 tabelas acima de 1.000.

## Testes
- 6 testes fictícios (`backupCore_test.ts`): 2.567/3.248 completos com limite 1.000; leitura truncada → falha;
  arquivo corrompido → falha; tabela nova → falha; inserção durante exportação → nova tentativa.
- Recusas hospedadas: sem credencial, chave pública, segredo inválido → 403. Nenhum arquivo criado.

## Limitações de restauração
- Não inclui contas de acesso (auth.users), arquivos anexos, folha e contas a pagar.
- Restauração exige operador com gatilhos desligados, na ordem do manifesto.
- Restauração não testada. Backup completo da plataforma (diário) segue sendo a cópia integral.
- Planilhas de 07/11 02h (parciais) continuam no armazenamento.

## Próxima validação
- Rodada natural 08/11 02h: manifesto `concluido`, 86 tabelas ok, contagens iguais à origem.
