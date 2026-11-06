# Deploy 03 — notify-resumo-gestao-operacional (05/11/2026 ~16:00 UTC)

- Pré-check: agenda `resumo-gestao-operacional-diario-0800` ativa (11:00 UTC), envia x-cron-secret via get_cron_secret() — aceita por authorizeCronOnly. Nenhum consumidor no frontend; externos não comprovados.
- Mudança: só auth (`authorizeCronOrJwt` → `authorizeCronOrRole`, helper local `auth.ts`, cópia do usado no deploy-02). Shared intacto. Mensagens, destinatários, resumo e M+15/M+30 intactos.
- Fonte anterior: before.index.ts / before.sha256. Implantada: after.sha256; source_sha256 da plataforma 4ae85c845ad96b22a06dcdeed993fa7d8089f72a116eedb6cb220191862ee33a.
- Testes: token inválido → 401; chave pública → 401. Nenhuma chamada autorizada.
- PENDENTE: execução natural 06/11 11:00 UTC; teste com login comum (conta técnica).

## 06/11 — Correção do timeout das 08h
- Causa: etapas de follow-up rodavam antes do resumo; estouro de CPU (desde 03/11, anterior à correção de acesso) impedia o envio.
- Correção: resumo enviado primeiro; depois observação da transição, FU gerencial e FU técnico, cada etapa isolada com logs de início/conclusão/erro/duração (sem dados pessoais). Textos, destinatários, regras e duplicidade intactos.
- Testes: 4 cenários isolados aprovados (fictícios, sem envio real), incluindo ordem resumo → follow-ups. Hospedado: credencial inválida e sem credencial → 401.
- Pendente: rodada natural 07/11 08h (sábado) — confirmar resumo e identificar a etapa lenta pelos logs.
