# Correção 07/11 — anamnese e conclusão de FU

## Anamnese sem chegar aos grupos
- Causa: os grupos "EVO CLUB GERAL" de Setúbal, Boa Viagem e Madalena viraram supergrupos no Telegram em 30/10 (~19h21 UTC) e ganharam novo endereço. O cadastro do grupo de anamnese continuou com o endereço antigo; o Telegram recusa (erro mascarado como "Não foi possível concluir a solicitação ao Telegram").
- Evidência: último envio ok 29–30/10; 18 tentativas com erro de 03/11 a 06/11 só nos grupos de anamnese; outros grupos das mesmas unidades seguem enviando; novos endereços detectados pelo webhook com mensagens até 07/11.
- Não relacionado à correção de acesso (falhas começam antes da implantação de 06/11; a função chega a enviar ao Telegram).
- Correção: endereço dos 3 grupos atualizado para o do supergrupo (somente os 3 registros, condicionados ao endereço antigo). Mensagem, destinatários e função inalterados.
- Pendente: 9 anamneses de 03/11–06/11 não entregues e não reenviadas; confirmar na próxima anamnese real.

## Erro ao concluir FU de matriculados
- Causa: seção "FU Matriculados" (Operação) grava a conclusão por inserção/atualização; o bloqueio de D+30 (02/11) descartava qualquer inserção D+30, inclusive a conclusão. Resultado: 0 linhas gravadas e o item volta à lista. Os itens exibidos nas três unidades eram D+30.
- Correção (migração 0050): o bloqueio descarta apenas D+30 não concluído. Geração e reagendamento de D+30 continuam bloqueados.
- Teste isolado revertido: registro existente atualizado (1, sem duplicar), sem registro anterior grava 1, D+30 pendente continua 0. D+ comercial já gravava normalmente.
- Pendente: reagendar D+30 continua sem efeito (D+30 desativado).

## Verificação com permissões de funcionário real (07/11, teste revertido)
- Perfil: funcionário sem administrador, vinculado só à Madalena; mesma gravação da tela "Marcar como realizado", com as regras de acesso do banco aplicadas.
- Aluno sem registro D+30: 1 registro gravado como concluído. Aluno com registro D+30 cancelado: o mesmo registro passou a concluído (1, sem duplicar). Aluno de outra unidade: recusado (42501).
- Tudo revertido no fim: total de follow-ups 6.650 antes e depois; nenhum registro dos alunos usados mudou. Gatilhos envolvidos não fazem chamadas externas.
- Pendente: clique real pela tela publicada.
