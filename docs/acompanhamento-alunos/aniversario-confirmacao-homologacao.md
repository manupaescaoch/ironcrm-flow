# Enviado de Aniversariantes — homologação isolada

## Resultado
Preparação validada em PostgreSQL local e callbacks fictícios, sem mensagens ou registros de produção. **Não homologado em produção:** a substituição da função privilegiada ainda não foi aplicada. O candidato permanece fora do histórico de migrações até autorização específica.

Validação: 28 testes de banco local, 5 de callback e 21 das rotinas preservadas, incluindo confirmação simultânea e permissões da função. São testes isolados, não comprovação de contato com aluno ou certificação de Telegram real.

## Regras verificadas
- Mesma identidade da função existente; sem nova tabela, coluna, rotina, agendamento ou alteração de outras réguas.
- Conta existente, não apagada/não suspensa; papel persistido `user` ou `moderator`, vínculo explícito da unidade e um colaborador ativo identificado do Comercial ou Recepção. Admin sozinho não concede confirmação.
- Telegram conectado e sem ambiguidade; colaborador identificado por vínculo explícito do usuário ou vínculo Telegram do funcionário, seguindo os FU comerciais existentes, sem correspondência por nome.
- Termo: reutiliza `termo_situacao`, bloqueia retorno ausente, revogação e unidade bloqueada. Preserva isenções legítimas e unidades onde o aceite não se aplica; não concede papel por isenção. Nos testes locais essa dependência usa respostas fictícias; o aceite real hospedado não foi exercitado.
- Aluno identificado pelo identificador de origem com prefixo da unidade oficial; chave do aviso comprova aluno/unidade/data. Não faz correspondência por telefone ou nome nem converte identificadores OS em leads CRM.
- Grupo Comercial único conectado da mesma unidade, aviso efetivamente enviado e mensagem/chat originais. Nenhum grupo alternativo.
- Autor e data/hora definidos no servidor. Trava de linha e repetição idempotente preservam a primeira confirmação; repetição só recupera a aparência da mensagem original.
- Sem telefone confiável: aviso manual sem Abrir, Enviado depois do contato. Trata-se de declaração do colaborador, não prova automática de entrega. Nenhuma mensagem ao aluno é disparada pelo botão.

## Pendências
1. Autorizar especificamente a substituição em produção da única função `retencao_aniversario_confirmar` com execução apenas pelo serviço, sem alterar as demais permissões.
2. Após a implantação autorizada, conferir definição/permissões e comportamento no ambiente hospedado sem confirmar alunos reais ou enviar mensagens de teste. O fluxo completo Telegram com colaborador legítimo não foi exercitado por proibição de mensagens.
3. Aniversariantes continua desligada, sem agenda; ativação permanece uma autorização independente. Renovações continua com a pendência de comprovação de não renovação; Treinos permanece bloqueado por cobertura parcial.

## Recuperação
Antes da substituição autorizada, guardar definição e ACLs atuais da função existente. Recuperação restrita àquela função, sem reprocessar avisos, alterar confirmação persistida ou ativar rotinas.