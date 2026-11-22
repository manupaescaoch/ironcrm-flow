# Conclusão condicionada das pendências FU — 22/11/2026

## Corrigido e implantado

- Comercial BV/Madalena: aviso individual D+1/D+7/D+15 com textos existentes, unidade, aluno, responsável, contato e Abrir/Enviado (`fcc:`), no webhook único.
- Reserva uma vez por FU existente em formulario_envios_log, mensagem original persistida, sem segunda tarefa e sem repetir entrega incerta nem no dia seguinte. Aviso não muda o status do contato.
- Confirmação valida grupo único/unidade/mensagem original, Telegram vinculado, conta ativa e PI antes da RPC comercial transacional existente; histórico atômico e estável, sem substituir a RPC Matriculados. Falha visual não desfaz confirmação nem envia novo aviso.
- Técnico/gerencial: nomes só resolvem a funcionários ativos vinculados, com papel persistido na unidade. Ausência/ambiguidade bloqueia antes da claim. Cabeçalho Nina e campo Responsável adicionados, textos e callbacks preservados.
- Decisão 21:28 UTC: M+7/M+21 exclusivamente COORDENADOR singular. Os três títulos reais já são singulares; categoria histórica coordenadores no catálogo não indica grupo plural. Guarda rejeita título plural/outro, sem renomear grupos.
- Implantados sender/digest comercial, webhook e callback operacional existentes. Nenhum cron, chave, tabela, RPC, grupo, usuário ou permissão alterado. Sem publicação da interface.

## Efetivamente ativo

Proteção Z-API BV/Madalena permanece ativa e Setúbal original preservado. Quatro consultas autenticadas após implantação (sender/digest × duas unidades): HTTP 200, zero envio e nenhum fallback. Guardas de identidade/destino estão implantadas no callback operacional existente.

**Novos fluxos de mensagem integralmente ativados: zero.** Configuração relida: notificacoes_ativas comercial false, início 23/11 mantido. Não confundir código implantado com fluxo habilitado. Nenhuma mensagem de teste, imediata ou retroativa.

## Bloqueios

1. Comercial: RPC atual autoriza admin ou user vinculado. Equipe Telegram nas duas unidades tem moderator/outros papéis, sem user comercial elegível na leitura; administradores existem, mas não comprovam confirmação pela equipe. Não ampliar papéis silenciosamente. Avisos false até compatibilidade autorizada e homologação da confirmação/eligibilidade. Existem 11 candidatos com campos básicos em cada unidade a partir do corte; contagem não atesta telefone/papel/prontidão integral.
2. Técnico/gerencial: grupos singulares corretos, mas responsáveis não são todos inequívocos; coordenador Telegram vinculado não foi encontrado nas três unidades, e gerentes podem ter mais de um vínculo. Sem nome verificado, bloqueia antes da reserva. Clique real de callback não executado pela proibição de mensagens de teste.
3. Renovação: fonte de contrato/sucessor/vencimento/ausência de renovação e cobertura de serviço não homologadas; lista de tela não atesta contrato. D+1 permanece false.
4. Treinos/Retenção/Aniversários: consumidor existente depende de usuário/sessão real; leitura de serviço completa nos horários pedidos não comprovada. Reservas/persistência/identidades de execução das réguas OS ainda não conectadas; não inventar sessão humana para cron ou listas a partir de agregados. Nenhuma agenda nova.
5. Publicação: NÃO APTO, pela restrição de páginas em erro, OS real não homologado, FU incompletos e pendência histórica de credencial sem resolução comprovada na auditoria anterior. Nenhuma segurança fora deste escopo alterada.

## Validação

- Lote comercial inicial: 18 testes aprovados (7 individuais novos, 6 roteamento alterado, 5 ativação/corte).
- Lote com guardas/callbacks e dependências alteradas: 26 aprovados (8 individuais, 3 responsáveis, 5 regras técnicas, 1 gerencial, 9 callbacks).
- Após decisão singular/bloqueio pré-claim: 4 responsáveis/destino e 1 gerencial aprovados. Lotes sobrepostos: não somar como testes únicos.
- Deno check de sender/digest/webhook/callback operacional aprovado; compilação automática OK; diff sem erros.
- Envios/callbacks dos testes injetados, sem rede de provedores. As quatro consultas hospedadas apenas verificaram proteção, sem processar alunos. Nenhum Abrir/Enviado real, histórico funcional ou notificação criado.

Não há correção/ativação automática após o encerramento. Bloqueios dependem dos requisitos indicados.
