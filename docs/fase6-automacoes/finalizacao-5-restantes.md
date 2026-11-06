# Finalização — 5 funções restantes (06/11/2026)
- notify-rotinas-diarias: IMPLANTADA. Senha fixa literal removida; aceita apenas segredos de automação (comparação constante) ou login válido, como antes. Sem agenda atual nem consumidor interno usando o literal. Recusas hospedadas: literal antigo, segredo inválido e sem credencial. Nenhum envio.
- notify-resumo-semanal-crm: BLOQUEADA. Agenda ativa sáb 18h envia chave pública (já recusada hoje, resposta aposentada). Corrigir exige alterar a agenda (dados) — não autorizado.
- notify-resumo-semanal-pergunta / send-formulario-lembretes: BLOQUEADAS para modo só-automação; já exigem segredo ou login. Consumidores externos não confirmados.
- retry-anamneses-pendentes: BLOQUEADA; agenda inativa compatível, não reativada.
- send-task-whatsapp: preparada, aguarda implantação conjunta com o frontend.

## 06/11 — Ajuste da rotina de sábado (notify-resumo-semanal-crm)
- Agenda "notify-resumo-semanal-crm-sab-18h": chave pública trocada pela credencial de automação existente (mesma usada por 5 rotinas ativas com sucesso). Horário 0 21 * * 6 (18h Recife) e corpo preservados; função e resposta aposentada intactas.
- Teste: credencial inválida → 401. Rotina não executada manualmente; nenhuma mensagem.
- Pendente: confirmar execução natural sáb 07/11 18h Recife.
