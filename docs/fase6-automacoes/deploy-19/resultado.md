# Implantação 19 — notify-resumo-semanal-crm (07/11/2026)

- Mudança: só a verificação de acesso, `authorizeCronOrJwt` → `authorizeCronOnly`. Login comum não é mais aceito; só a credencial de automação (CRON_JOB_SECRET/BACKUP_CRON_SECRET).
- Preservado: resposta de função aposentada `{success:true, sent:0, skipped:'gerentes_somente_telegram'}`, CORS e o agendamento de sábado 18h (jobid 10), sem alterações.
- Compatibilidade: o agendamento envia `x-cron-secret` com `get_cron_secret()`, sem chave pública. A mesma credencial é aceita hoje pela `send-cronograma-messages` (só automação), que responde 200 a cada 3 min.
- Outros consumidores: nenhum no código (o painel de agendamentos só mostra o nome).
- Fonte anterior: `deploy-19/index.anterior.ts` (9b239624…). Fonte implantada: bb3fceb9… (envio).
- Teste local isolado (credenciais fictícias): sem credencial 401, login comum fictício 401, chave pública 401, segredo inválido 401, automação fictícia 200 com resposta aposentada, preflight 200.
- Hospedado: sem credencial 401, chave pública 401, segredo inválido 401. Nenhuma chamada autorizada, nenhuma mensagem.
- Pendente: rodada natural de 07/11 às 18h (primeira com esta versão).
