# FU Técnico — Treinos a vencer — preparação

## Estado
- Agendamento **preparado, não instalado**: segunda-feira 08h21 America/Recife (11h21 UTC; expressão candidata `21 11 * * 1`). Automação desativada por constante, sem conexão ao agendador, bot ou função ativa.
- Nenhum endpoint/bot novo, cron criado ou alterado, implantação, publicação, mensagem real, consulta de alunos ou alteração de históricos. A interface e demais automações permanecem intactas.
- Fonte preparada: contrato normalizado existente de Gestão de Alunos → Treinos → A vencer, `dias: 7`. Não modifica autenticação, chave ou endpoint; leitura injetada apenas em simulações.

## Destinatários conferidos por leitura em 22/11/2026
| Unidade | Tipo | Grupos conectados |
|---|---|---:|
| Setúbal | COORDENADORES | 1 |
| Boa Viagem | COORDENADORES | 1 |
| Madalena | COORDENADORES | 1 |

O destinatário deste fluxo é COORDENADORES, conforme o anexo; não modifica o destino do FU técnico individual M+7/M+21. Não há fallback para outros grupos ou envio ao aluno. IDs de grupos e credenciais não são reproduzidos aqui.

## Preparação e validação
- Segunda-feira até domingo inclusivos, ordenação por validade, apenas registros com data válida no período; sem treino/validade não integra a lista.
- Paginação completa antes de formatar: escopo oficial, referência da segunda-feira, janela de sete dias, total consistente, cursores progressivos e identidades de registros únicas. Fonte parcial, indisponível ou truncada bloqueia a lista consolidada.
- Texto HTML com título, unidade, período, total, nome completo, professor (ou “Professor não informado”), vencimento e orientação solicitada. Partes numeradas, sem separar um registro e abaixo do limite Telegram.
- Simulação de reserva atômica única por unidade/semana, entrega sequencial, registro de instante, destinatário, parte e resultado. Entrega incerta interrompe o lote e bloqueia repetição automática. Não presume que uma exceção de transporte significa ausência de entrega.
- Consulta falha e lista vazia são registradas sem mensagem fictícia. Dependências de consulta, reserva, envio e registro são inteiramente locais e simuladas; nenhuma capacidade real de escrita/envio foi conectada.

## Impedimentos para ativação
1. Autorização específica do usuário, inclusive para implantação no servidor compartilhado; preparação não autoriza ativação.
2. Adaptação autorizada ao agendamento/consumidor existentes: a rotina operacional atual roda 08h00, não 08h21. Não foi alterada. Precisará chamar somente este fluxo no horário próprio, sem executar novamente as outras rotinas; não criar endpoint nem bot.
3. Homologar leitura automática autorizada no consumidor existente, sem reutilizar uma sessão humana como credencial de cron ou contornar as permissões. O contrato atual permite a consulta por dias, não por início/fim para Treinos; confirmar referência da segunda-feira e cobertura completa de todas as páginas em cada unidade antes de enviar.
4. Conectar reserva semanal e resultados de partes em persistência real, atômica e reutilizável, com evidência de destinatário real, horários e resultado de cada entrega. A reserva/registro atuais são apenas injetados nas simulações; logs de integração existentes não substituem reserva de entrega.
5. Definir o tratamento de segunda-feira feriado: a janela permanente de FU impede feriados, enquanto este pedido fixa segunda 08h21. O candidato exige a janela útil e não desloca nem envia retroativamente; decisão de reagendamento fica pendente, sem alterar outras automações.

As validações locais comprovam apenas as regras e o formato simulados; não comprovam leitura EVO OS automática, persistência atômica hospedada ou entrega real aos grupos.

## Resultado dos testes
- 18 testes novos do fluxo e 21 regressões atuais de aniversários/escopo das três unidades aprovados: 39 testes, 139 asserções. Lint dos dois arquivos novos aprovado e compilação automática OK.
- Mensagem de exemplo inspecionada com aluno fictício, período 23/11–29/11, professor ausente, total, parte e orientação do anexo; sem envio ao Telegram.
- A execução adicional do teste legado `acompanhamentoDireto.bun.test.ts` encontrou uma expectativa desatualizada: “outras sete abas e E0 ficam fora” ainda exige bloquear Renovação/Treinos/Operação, já admitidas pelo contrato atual de cinco seletores. 12 casos desse arquivo passaram e 1 falhou. Não foi alterado, pois está fora deste pedido; não se declara a suíte integral aprovada. As regressões atuais do catálogo de três unidades passaram sem modificar o leitor.