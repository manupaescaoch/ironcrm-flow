# Próximas três correções — 06/11/2026

## Escopo e resultado
Preservadas as 13 funções já corrigidas. Nenhuma implantação, desativação ou alteração em fontes de funções, banco, segredos, frontend ou agendamentos. Não publicado. Nenhuma chamada hospedada ou envio manual executado.

| Função | Compatibilidade comprovada nos registros | Decisão / bloqueio |
|---|---|---|
| notify-resumo-semanal-pergunta | Nenhuma agenda atual ou consumidor interno confirmado no levantamento existente. | Não implantar: consumidores externos e credenciais não confirmados. Ausência de cron não comprova segurança nem autoriza desativação. |
| send-formulario-lembretes | Nenhuma agenda atual ou consumidor interno confirmado no levantamento existente. | Não implantar: consumidores externos e credenciais não confirmados. Mensagens e fonte preservadas. |
| retry-anamneses-pendentes | Agenda conhecida inativa envia configuração do banco, anteriormente comparada com CRON_JOB_SECRET. Saída interna envia BACKUP_CRON_SECRET para notify-anamnese-experimental. | Cron conhecido compatível com candidato, mas consumidores externos não confirmados continuam sendo dependência bloqueante conforme registro anterior. Não implantar nem reativar. Saída interna preservada. |

## Testes reutilizados
- `deno test --allow-env --allow-net --no-check --filter '/^(notify-resumo-semanal-pergunta|send-formulario-lembretes|retry-anamneses-pendentes):/' docs/fase6-automacoes/endpoint_test.ts`
- 3 aprovados; 18 filtrados. A primeira seleção sem delimitadores de expressão regular não executou casos e não foi contabilizada.
- Exercitados candidatos existentes em package/, não versões hospedadas: sem credencial e JWT comum fictício recebem 401 antes de consultas operacionais; duas chaves fictícias de automação aceitas, preflight preservado.
- Transporte interceptado, somente domínio fictício autorizado; filas vazias fictícias. Nenhum WhatsApp ou Telegram real, nem acesso a dados reais. Não comprova consumidores externos ou sucesso hospedado.
- Executado com --no-check conforme limitações estáticas previamente registradas; não declara validação estática nova.

## Evidências reutilizadas e pendências
`mapeamento-final.md` (agenda inativa e credenciais, chamadas internas, limites); `automaticas-plano.md`; `finalizacao-09-pendentes.md`; `endpoint_test.ts`; fonte atual do retry. Sem nova auditoria geral ou consulta de banco.

Falta confirmação dos consumidores externos e suas credenciais nas três funções. Avanço interrompido em cada uma por essa dependência; nenhuma função elegível neste trio. Backup natural de 07/11 às 02:00 Recife continua pendente, sem execução manual. Não há monitoramento em segundo plano nesta etapa.
## Implantação 06/11 (segurança final)
- As três funções passaram de `authorizeCronOrJwt` para `authorizeCronOnly`: login comum não é mais aceito; só CRON_JOB_SECRET/BACKUP_CRON_SECRET.
- SHAs: pergunta 286122f5, lembretes b451d165, retry 7e07273a.
- Recusas hospedadas (sem credencial, chave pública, segredo inválido) → 401. Nenhum envio.
- Rotinas desligadas continuam desligadas. Risco residual: consumidor externo que usasse login comum deixaria de funcionar (nenhum confirmado).
