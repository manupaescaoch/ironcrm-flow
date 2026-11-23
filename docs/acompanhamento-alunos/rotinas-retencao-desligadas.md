# Rotinas de retenção — implantadas desligadas (23/11/2026)

## Preparação operacional atual — 23/11/2026 07:03 UTC

Resultado real informado pelo administrador: **9 aprovadas, 0 divergentes, 3 inconclusivas**. Renovações, Ausentes e Aniversariantes tiveram suas leituras aprovadas em Setúbal, Boa Viagem e Madalena; isso não certifica, por si só, elegibilidade de contato ou autorização dos botões. As seções históricas abaixo ficam preservadas.

| Rotina | Aptidão para agendamento futuro | Horário Recife | Impedimento |
| --- | --- | --- | --- |
| Renovações | NÃO | Seg–sex 08h, respeitando janela útil | O leitor normalizado não fornece prova explícita de ausência de renovação. `Vigente` não basta. D+1 continua desligado; todos os avisos sem essa prova são suprimidos. |
| Ausentes | SIM, após autorização expressa | Segunda 09h | Nenhum impedimento operacional identificado nas verificações de leitura/destino; manter lista consolidada no Comercial (>7 dias). Listas extensas são divididas só pelo limite do Telegram, não por aluno. |
| Aniversariantes | NÃO, por enquanto | Diário 14h30 | Tratamento sem telefone aprovado; ainda falta revisão da confirmação Enviado: a função vigente aceita admin ou vínculo à unidade, sem exigir perfil comercial/receptionista nem revalidar suspensão da conta. |
| Treinos | NÃO | Não agendar | Cobertura parcial; bloqueio explícito no executor mesmo com data configurada. |

**Verificações somente leitura:** os três grupos necessários (Comercial, Coordenadores e Gerência) constam conectados e com destino nas três unidades. A presença/permissão efetiva do bot para enviar e a composição humana dos grupos não foram certificadas com mensagens de teste. Há 18 agendamentos existentes (17 ativos/1 inativo), nenhum de retenção, nenhuma configuração de ativação de retenção e 0 execuções de retenção.

**Proteções preparadas:** horário e data de ativação checados antes da primeira reserva e novamente antes de cada reserva; só o minuto previsto, sem recuperar uma ocorrência perdida. Data futura não libera envio hoje. Chave única é reservada antes do envio; entrega incerta não é repetida. Credencial das agendas continua exclusivamente no servidor; nenhum teste de envio ou consulta com essa credencial foi executado nesta preparação. O campo de prova de não renovação não é inventado, inferido por nome ou preenchido pelo navegador.

**Sem telefone — aprovado em 23/11/2026 07:11 UTC:** manter aviso no Comercial sem Abrir, consulta manual do cadastro e Enviado somente depois de contato realizado. A aprovação é do procedimento manual, não prova automática de entrega nem autorização de ativação. Não pesquisar/misturar pessoas por nome e não inventar telefone. Abrir só será disponibilizado com fonte confiável vinculada ao identificador do aluno. A rotina atualmente não recebe essa fonte, portanto não mostra Abrir.

**Pendências para outra autorização:** prover prova de não renovação no contrato de leitura de Renovações; restringir confirmação de aniversário à conta ativa e ao perfil autorizado da mesma unidade, com teste isolado; só então autorizar os agendamentos aptos. Nenhuma mudança de permissão ou banco feita nesta etapa.

**Validação desta preparação:** 40 testes de planejamento/comparação aprovados; somente `retencao-rotinas` implantada com as proteções, continuando desligada. Requisição com credencial inválida recusada com 401 antes da leitura/planejamento. Verificação final: 18 agendas / 17 ativas, 0 agendas de retenção, 0 configurações de ativação e 0 execuções. Não testado o envio real por proibição explícita do administrador; nenhum FU existente alterado.

- Executor `retencao-rotinas` (somente senha das automações; 401 sem ela). Sem agendamento criado.
- Ativação por rotina: `app_config.retencao_rotinas_ativacao` = JSON `{"rotina":"AAAA-MM-DD"}`. Ausente = simulação sem gravações nem envios.
- Duplicidade: chave única em `retencao_execucoes` reservada antes do envio; falha de entrega fica `incerto`, sem reenvio.
- Renovações: D-30 Coordenadores, D-15/D-7/D-1 Comercial (Recepção), D-3 Gerência. D+1 indisponível: a fonte só lista contratos vigentes. Só a etapa do dia; sem retroativo à ativação. Cobertura parcial bloqueia.
- Ausentes: segunda 9h, lista consolidada (>7 dias), Comercial.
- Treinos: segunda 8h21, vencidos + a vencer em 7 dias, Coordenadores; cobertura parcial e “sem prescrição indisponível” escritos na mensagem.
- Aniversariantes: diário 14h30, Comercial, botão Enviado (`rac:`) confirmado por função de servidor que valida grupo, mensagem original, Telegram vinculado e unidade. Abrir só com telefone confiável — a fonte não fornece telefone hoje.
- Simulação real (segunda 23/11, referência ajustada): Setúbal ren 6/aus 1/tre 1/ani 1; Boa Viagem 11/1/2/0; Madalena 16/1/2/0. Comparação com as abas logadas: pendente.

## Homologação final (23/11/2026, 00h UTC)
- Comparação com as abas: PENDENTE nas 3 unidades e 4 rotinas. A leitura das abas recusou a sessão administrativa disponível ao agente (401 no servidor; tela mostra "Acesso não autorizado"). Exige sessão real do admin no navegador, com vínculo EVO OS ativo.
- Grupos Telegram conectados: COMERCIAL, COORDENADOR e GERÊNCIA em Setúbal, Boa Viagem e Madalena.
- 11 testes das rotinas passam (fuso Recife, sem retroativo, D+1 desligado, cobertura parcial em Treinos, Abrir só com telefone confiável, chave única por aluno/dia).
- Nada gravado em `retencao_execucoes` (0 linhas); nenhum agendamento criado; nenhum envio a alunos.

## Diagnóstico do "Acesso não autorizado" nas abas (23/11/2026)

- Causa: a sessão usada pelo agente na conferência é emitida pelo ambiente de testes e não carrega identificador de sessão persistida. O `acompanhamento-oauth` exige sessão real ativa (verificação deliberada) e responde `sem_acesso` (401) antes de qualquer checagem de papel, página ou EVO OS.
- Não é falha de permissão de página nem da integração EVO OS: a conta do administrador é `admin`, o que libera as três unidades homologadas; Aflitos e Santa Cruz continuam fora do escopo.
- Nenhum código, autenticação de serviço, agendamento ou rotina foi alterado.
- Comparações com as abas: 0/12 — dependem de leitura feita pela sessão real do administrador.
