# Rotinas de retenção — implantadas desligadas (23/11/2026)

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
