# Frequência por horário — 22/11/2026

Correção exclusiva do cliente da aba. Autenticação, chaves, endpoints, funções hospedadas, seletor/permissões, outras quatro abas e históricos não foram alterados. Sem publicação.

## Datas e leituras reais em Setúbal

| Filtro | Datas efetivamente enviadas | Status recebido pelo CRM | Cobertura | Resultado visual |
|---|---|---|---|---|
| 4 semanas | 25/10 a 21/11/2026 | HTTP 401, sem_acesso | Não fornecida | Datas corretas; acesso não autorizado; valores indisponíveis, não zero |
| Última semana | 16/11 a 21/11/2026 | HTTP 401, sem_acesso | Não fornecida | Intervalo encerrado; acesso não autorizado |
| Mês anterior | 01/10 a 30/10/2026 | HTTP 401, sem_acesso | Não fornecida | Outubro selecionado; acesso não autorizado |

Estas foram consultas reais, não respostas simuladas. A sessão injetada acessou a página/unidade, mas o consumidor recusou as três leituras. Não houve mudança nem contorno da autenticação. HTTP 401 é a resposta do consumidor CRM; não comprova chamada ou falha na API do EVO OS. A integração informada pelo usuário não foi reinterpretada como desconectada.

## Regras corrigidas

- 4 semanas: últimos 28 dias completos, encerrando ontem em America/Recife.
- Última semana: mantém início do filtro já existente (hoje menos seis dias); fim limitado a ontem. Neste domingo: 16–21/11. Não mudou para uma definição semanal diferente.
- Mês anterior permanece outubro; consulta 01–30/10 para respeitar 30 dias inclusivos. O dia 31 fica explicitamente fora e impede classificação de mês completo. Não foi inventado início da cobertura histórica.
- Dados retornados com cobertura parcial continuam visíveis; exibe Parcial, datas solicitadas, dias cobertos e primeira/última data coberta. Intervalo entre essas datas não implica cobertura contínua.
- Dias cobertos são deduplicados e mantidos como datas; cobertura menor que dias esperados também marca parcial. Valores ausentes não viram zero.
- `dias_ainda_nao_fechados` recebido no cliente é erro de seleção, não ausência de frequência; fim hoje/futuro é recusado antes da chamada. Se o servidor ocultar o motivo upstream como `sem_cobertura`, o cliente não pode recuperar esse motivo, e os endpoints não foram alterados.
- Diagnósticos da aba registram exclusivamente início/fim/status, sem credenciais ou payload de alunos.

## Validação

25 testes / 103 asserções aprovados: datas Recife, limite mensal, cobertura parcial, seleção inválida, quatro abas preservadas, cache e paginação. Compilação automática OK. Navegador real conferiu os três pedidos acima e ausência de erros JavaScript; capturas em `/tmp/browser/horario-real`.

## Pendente

Confirmar cobertura real e mapa dos três filtros com sessão aceita pelo consumidor. Outubro não pode ser apresentado como cobertura parcial real comprovada nesta rodada: os três pedidos retornaram 401 sem dados. Nenhuma credencial solicitada ou permissão ampliada para contornar isso.