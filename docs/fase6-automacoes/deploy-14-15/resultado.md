# Tarefas e rotinas — 06/11/2026

## ops-notify-task (implantada, SHA 0aa734d6)
- Exige `task_id` (UUID); carrega tarefa, responsável, unidade, título, descrição e prazo persistidos (corpo do cliente não define conteúdo).
- Chamador: admin ou vínculo `user_unidades` com a unidade da tarefa (igual às regras de tarefas). Cron mantido.
- Destinatário: nome precisa ser o responsável persistido; homônimos desempatados só por vínculo único com a unidade; senão `ambiguous_recipient` (bloqueia só aquele aviso).
- Recusas hospedadas: sem credencial 401, chave pública 401. Nenhum aviso criado.

## send-task-whatsapp (preparada, NÃO implantada)
- Frontend (`useRotinasData.ts`) passa a enviar `rotina_id`.
- Backend valida rotina persistida, chamador (admin/coordenador/gerente ou vínculo à unidade, igual às regras de atividades), destinatário entre responsável principal e de atividades, com o mesmo desempate. Verificações antes de consultar o WhatsApp.
- Bloqueio: implantar antes da publicação do frontend quebraria o aviso de rotinas em produção (versão publicada não envia `rotina_id`). Implantar junto com a publicação autorizada.

## Testes
`_shared/taskRecipientAuth_test.ts`: 9 testes fictícios aprovados. Verificação de tipos das duas funções sem erros.
