# Madalena — reativação de formulários

22/11/2026. Reativação autorizada e executada; nenhuma interface publicada ou alterada.

## Alterações efetivas

- 45 programações em `cronograma_atividades`, identificadas pela unidade, tipos de formulário, estado inativo e timestamp da suspensão de 12/11/2026: 30 encerramentos de turno, 5 gerenciais e 10 relatórios diários.
- Removida Madalena da configuração de pausa de novas respostas aos grupos. Anamnese, NPS e formulários compartilham essa configuração.
- Nenhum formulário novo criado. Formulário dinâmico de cancelamento já estava ativo, sem necessidade de reativação. Não confundir 45 programações semanais com 45 formulários distintos.
- 170 programações de grade desativadas em julho continuam inativas: não pertencem à suspensão de formulários.
- Horários, responsáveis, vínculos, respostas, históricos e registros antigos de pausa preservados; outras unidades não alteradas.

## Não retroatividade

Nenhuma função de envio, cron ou reenvio foi acionada. O agendador existente seleciona dia da semana atual e janela de horário; reativação realizada no domingo, sem programações reativadas nesse dia. Próximas execuções seguem o horário original.

Reenvio de anamnese exclui registros com motivo de pausa; dois registros pausados permanecem intactos e nenhuma pendência elegível de Madalena foi encontrada na janela de 48h. Logs de formulário em `sem_grupo` não foram reiniciados. Não foi realizado backfill nem reprocessamento de respostas.

## Verificação realizada

Releitura confirma 45 programações ativas e configuração de pausa vazia. Nove caminhos existentes foram abertos na prévia e no domínio publicado: encerramento-turno, encerramento-coordenador, encerramento-tecnico, encerramento-horario, relatorio-diario-comercial, cancelamento, anamnese, nps e formulário dinâmico de cancelamento da unidade. Nenhum 404, aviso de inativo ou erro JavaScript; zero submissões ou notificações de teste.

## Limite

Acesso aos links e configuração estão verificados. Gravação e entrega completas depois da reativação ainda dependem de uma resposta legítima; não foram criadas respostas fictícias em produção nem disparadas mensagens reais para teste. Não se afirma homologação integral de envio com base somente na abertura das páginas.