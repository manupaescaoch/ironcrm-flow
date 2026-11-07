# Reenvio das anamneses não entregues — preparação (07/11/2026, 06h49 Recife)

Nada reenviado. Nenhum dado, segredo ou tela alterado.

## As 9 anamneses (03–06/11)
Todas: aviso nunca registrado como enviado, 1 tentativa com erro do Telegram (endereço antigo do grupo),
nenhum envio posterior aos novos grupos, um lead distinto por anamnese, nenhuma outra anamnese do mesmo lead.

| Criada (Recife) | Unidade | Anamnese | Grupo atual |
|---|---|---|---|
| 03/11 08:58 | EVO MADALENA | bb32c67e | Anamnese, supergrupo ...5180 |
| 04/11 13:47 | EVO MADALENA | cd2a4f2a | Anamnese, supergrupo ...5180 |
| 04/11 13:48 | EVO MADALENA | 69ccbf33 | Anamnese, supergrupo ...5180 |
| 05/11 07:30 | EVO SETÚBAL | e4e25a90 | Anamnese, supergrupo ...7427 |
| 05/11 07:50 | EVO SETÚBAL | 1b4ec4fc | Anamnese, supergrupo ...7427 |
| 05/11 16:43 | EVO SETÚBAL | 9172b88e | Anamnese, supergrupo ...7427 |
| 05/11 16:49 | EVO SETÚBAL | a5ef3e00 | Anamnese, supergrupo ...7427 |
| 05/11 18:45 | EVO BOA VIAGEM | 41f97604 | Anamnese, supergrupo ...0843 |
| 06/11 10:59 | EVO BOA VIAGEM | ec41f10a | Anamnese, supergrupo ...0843 |

Total: Madalena 3, Setúbal 4, Boa Viagem 2.
Entregues antes da falha (29–30/10) continuam marcadas como enviadas e ficam fora.

## Proteção contra duplicidade
A função de anamnese não recusa uma anamnese já avisada; por isso o controle fica no reenvio:
1. Uma anamnese por vez, só pelos 9 IDs acima (não usar o reenvio automático, que pega outras pendentes).
2. Logo antes de cada envio: confirmar que o aviso continua sem registro de envio e sem envio ok no log.
3. Depois de cada envio: confirmar o registro de envio e o log ok no grupo novo; se falhar, parar tudo.
4. Credencial de automação já existente, sem exibir; mensagem e destinatário inalterados.

## Aguardando
Autorização para reenviar.

## Resultado do reenvio (07/11/2026, ~06h52 Recife)
Autorizado pelo usuário. Uma por vez, com pré e pós-checagem; nenhuma falha, nenhuma interrupção.

| Anamnese | Unidade | Retorno Telegram | ID da mensagem |
|---|---|---|---|
| bb32c67e | MADALENA | ok | 4 |
| cd2a4f2a | MADALENA | ok | 5 |
| 69ccbf33 | MADALENA | ok | 6 |
| e4e25a90 | SETÚBAL | ok | 142 |
| 1b4ec4fc | SETÚBAL | ok | 143 |
| 9172b88e | SETÚBAL | ok | 144 |
| a5ef3e00 | SETÚBAL | ok | 145 |
| 41f97604 | BOA VIAGEM | ok | 144 |
| ec41f10a | BOA VIAGEM | ok | 145 |

Cada uma: registro de envio gravado e um único envio ok no log do grupo novo. Reenvio automático não usado.
Os IDs repetidos entre Setúbal e Boa Viagem são normais: a numeração é por grupo.
