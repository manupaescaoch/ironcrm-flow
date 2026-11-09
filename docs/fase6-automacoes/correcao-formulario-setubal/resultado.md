# Formulários de Setúbal sem aviso — 09/11/2026

## Causa
Desde a função 13 (06/11), `notify-formulario-encerramento` procura a unidade com `ilike('%SETUBAL%')`.
No banco o nome é `EVO SETÚBAL` (com acento) → zero resultados → 403 "Unidade não autorizada"
antes de qualquer registro em `formulario_envios_log`. Madalena e Boa Viagem não têm acento e seguiram normais.
Respostas salvas corretamente; grupo Telegram de Setúbal (Encerramentos ...4967, Comercial ...8067) ativo, sem migração/erros.

## Correção
`unidadeCanonica.ts`: comparação sem acento/maiúsculas, exige exatamente 1 unidade. Só essa linha do index mudou.
Implantada (envio f10a6fea…). Destinatários, textos, permissões, ponte pública, janela de 10 min e idempotência intactos.

## Testes (fictícios, sem transporte real)
- Reprodução `formulario-setubal_test.ts`: versão anterior → 403; nova → passa, grupo buscado em Setúbal.
- `unidadeCanonica_test.ts` 3/3; regressão deploy-13 2/2.
- Hospedado: sem credencial, chave pública, segredo falso → 401.

## Pendentes de aviso (todas Setúbal; nenhuma reenviada)
Encerramentos (8):
- 06/11 12:55 coordenador_horario 38bcde87
- 06/11 13:30 estagiario_lider 7fc6a13e
- 06/11 23:36 estagiario_lider 18135b1a
- 07/11 00:25 coordenador_horario 8dbccf55
- 07/11 11:07 coordenador_horario d8a962dd
- 07/11 16:23 coordenador_horario d84262fd
- 08/11 15:46 coordenador_horario 5aeba79b
- 08/11 22:54 coordenador_horario 9e90d53b
Relatório diário comercial (6): 06/11 13:51 e7e6cbfd, 13:55 2136941a, 22:35 7162c84a; 07/11 11:53 7c2eb5b4, 11:55 53dd4cb0; 08/11 11:59 2db29438.
Reenvio exige autorização: a janela de 10 min impede reenvio pelo fluxo normal; fazer um a um, como nas anamneses.
