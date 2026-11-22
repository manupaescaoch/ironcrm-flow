# FU Comercial — preparação Boa Viagem/Madalena — 22/11/2026

## Estado efetivo

**Somente preparado**, conforme resposta expressa de Manu às 20:26 UTC. Não implantado, nenhuma configuração alterada e nenhum envio disparado. A automação em funcionamento continua original nas três unidades.

Os grupos COMERCIAL do Telegram de Boa Viagem e Madalena já estão conectados, conforme consulta somente leitura; não criados ou modificados grupos. A entrega real não foi testada.

## Código candidato

- Configuração server-side `fu_comercial_grupos_telegram` ausente por padrão: conserva envio atual. Ao receber futura autorização, configuração ativa restringe-se aos dois UUIDs reais já existentes de Boa Viagem/Madalena; rejeita Setúbal e unidades desconhecidas.
- `send-follow-ups-automaticos`: exclui somente FU Comercial D+ das duas unidades do envio Z-API, inclusive execução manual de lote, retry/healthcheck e processamento em background; revalida a política antes de alterar status ou reservar envio. M+ e demais famílias permanecem no caminho original.
- O mesmo agendamento envia um aviso resumido ao grupo COMERCIAL da unidade, na janela útil de Recife. Nenhum novo cron, endpoint, tarefa ou follow-up. Total por etapa e lista completa com prazos/responsáveis permanecem no CRM. Aviso não confirma contato nem conclui follow-up.
- Leitura de pendências paginada e isolada por unidade, sem dados de lead de outra unidade. Ausência de grupo não retorna ao WhatsApp.
- Reserva atômica existente em `formulario_envios_log`, por unidade/dia: concorrência e retries não duplicam mensagem. Falha/entrega incerta conserva a reserva para não reenviar automaticamente.
- `send-fu-digest-comercial` não volta ao grupo WhatsApp das duas unidades e não gera segundo aviso Telegram: o callback automático existente é o único dono do aviso.
- D+30 permanece desativado no agendamento, como antes; históricos e pendências antigas D+30 não são reativados. Confirmação experimental, REAG, feedback, Matriculados, Coordenador e Gerente não foram modificados.

## Validação limitada ao pedido

Seis testes novos Deno aprovados: duas unidades/Setúbal, outras famílias, default-off e configuração inválida, escopo, simulação sem reservas/envios, grupo ausente, concorrência/entrega incerta, janela útil. Verificação de tipos das duas funções afetadas aprovada com dependências Deno isoladas. Sem repetir suítes já aprovadas.

Somente consultas reais de configuração, estrutura de log e agregados de follow-ups. Nenhum registro alterado, nenhuma mensagem WhatsApp/Telegram enviada, nenhum cron alterado. Cards/contadores/responsáveis existentes não foram modificados nesta preparação.

## Autorização futura necessária

1. Aprovar implantação somente das duas funções e ativação da configuração das duas unidades no servidor compartilhado; sem publicação da interface.
2. Definir início dos avisos, sem executar manualmente lote retroativo. Pendentes existentes ficam disponíveis para contato humano; a ativação não deve disparar imediatamente histórico.
3. Validar destino/contagem com simulação autenticada antes de ativar e verificar após início normal do agendamento. Não registrar contatos fictícios para teste.

**Credenciais do agendamento:** observados cabeçalho/segredo de cron nos três agendamentos existentes e a autorização service-only do healthcheck. A origem exata do segredo não foi comprovada sem acessar material protegido; não houve leitura adicional de credenciais, rotação ou mudança de cron. Essa verificação permanece requisito antes de implantação.

**Rollback:** desativar/remover somente a configuração candidata devolve o direcionamento original. Sem mudar registros, status, prazos ou histórico. Não liberar reservas de entrega incerta para tentar novamente sem análise humana.