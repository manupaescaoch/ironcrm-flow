# Continuação das nove pendentes — 06/11/2026

## Resultado
- Mantidas as 11 correções anteriores. Nenhuma função adicional implantada ou desativada: os levantamentos existentes não comprovam compatibilidade suficiente para autorizar as nove candidatas.
- Nenhuma chamada hospedada executada, nenhum envio manual, nenhuma alteração em dados, segredos, agendas, dependências ou frontend. Não publicado.
- Backup permanece agendado para 07/11/2026 às 02:00 Recife. Validação natural pendente; não há monitoramento em segundo plano após esta etapa.

## Bloqueios por função
| Função | Evidência existente e bloqueio |
|---|---|
| ops-notify-task | Candidato reconstrói dados da tarefa e exige vínculo do destinatário; mapeamento/testes fictícios não comprovam compatibilidade efetiva de todos os consumidores e vínculos. Não implantar apenas papel sem escopo. |
| send-task-whatsapp | Consumidor de rotina sem ID; candidato exige resolução única de rotina ativa e vínculo do destinatário. Allowlist não inclui moderator/gerente; uso legítimo desses perfis não foi descartado. |
| notify-anamnese-experimental | Ponte BACKUP_CRON_SECRET e corpo anamnese_id conhecidos; candidato valida papel, unidade persistida da anamnese e lead na mesma unidade. Compatibilidade efetiva desses vínculos/perfis segue pendente no levantamento anterior. |
| notify-formulario-encerramento | Ponte interna e allowlist existente preservadas no candidato. Resolução canônica da unidade adiciona condição nova; helper existente resolve por busca parcial com limit(1), sem evidência de unicidade. Homologação efetiva dos vínculos ainda pendente. |
| notify-rotinas-diarias | Retirar literal fixo sem confirmação dos consumidores externos pode interromper uso legítimo. Não conservar literal como se fosse correção; não rotacionar segredo sem autorização. |
| notify-resumo-semanal-pergunta | Sem agenda conhecida, consumidores externos não confirmados; ausência não permite desativar nem comprova compatibilidade cron-only. |
| send-formulario-lembretes | Sem agenda conhecida, consumidores externos não confirmados; endpoint exposto não é considerado seguro. |
| retry-anamneses-pendentes | Agenda conhecida inativa; consumidor externo não confirmado. Não reativar nem desativar por presunção. |
| notify-resumo-semanal-crm | Consumidor sábado ativo usa chave pública. Candidato mantém resposta aposentada pública e sem efeitos, mas isso não equivale a recusa 401/403 nem a autenticação do consumidor. Não contabilizar como nova correção nem desativar agenda. |

## Teste direcionado reutilizado
- Executado somente caso existente `notify-formulario-encerramento` em `endpoint_test.ts`, sobre package/, com fetch interceptado e domínio fictício: 1 aprovado, 20 filtrados, zero transporte real.
- Deno com checagem estática encontrou 31 erros no grafo antigo; execução comportamental com --no-check passou. Não alterar funções/dependências alheias para corrigir esse grafo nesta etapa. Esse teste não comprova configuração/permissões hospedadas e não autoriza implantação.
- Não testados acessos hospedados porque nenhuma implantação adicional foi elegível; não declarar 401/403 novos.

## Condição para avançar
Fornecer evidência dos perfis/vínculos legítimos das quatro funções de aplicativo e dos consumidores/credenciais das demais, ou autorizar homologação isolada específica. Não usar dados reais nem inventar confirmações. Continuam impedindo publicação: nove pendências, backup recente não comprovado e homologação hospedada do frontend já registrada como pendente.

## Fontes reutilizadas
`mapeamento-final.md`, `execution.md`, `automaticas-plano.md`, `finalizacao-06/resultado.md`, `endpoint_test.ts`, candidatos package/ e fontes referenciadas. Sem nova auditoria de banco ou consumidores.