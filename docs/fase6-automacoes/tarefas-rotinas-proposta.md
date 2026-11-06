# Tarefas e rotinas — proposta mínima, 06/11/2026

Somente leitura de código e registros existentes. Mantidas as 13 correções; nenhum teste repetido, chamada hospedada, implantação, envio, alteração de banco, segredo, dados ou frontend. Os três candidatos bloqueados não foram reavaliados.

## Solução proposta, não implementada
- `ops-notify-task`: usar o `task_id` já enviado por `useTarefasData.ts:142-154`, carregar tarefa e `unidade_id` persistidos e autorizar o chamador pelas permissões existentes. Resolver destinatário de forma única a partir do responsável persistido; nunca escolher primeiro nome encontrado nem inferir vínculo por setor.
- `send-task-whatsapp`: o consumidor `useRotinasData.ts:9-20` não envia ID. Resolver unidade exata e candidatas por nome; confrontar descrição e responsável com rotina/atividades persistidas antes de exigir unicidade. Preservar os responsáveis de atividades (`:175-182`), não apenas o principal. Se restar mais de uma rotina ou identidade de destinatário, não há resolução segura comprovada.
- Autenticar sessão no servidor e manter permissões por operação/unidade para os cinco perfis, sem exclusão global de gerente/moderator nem concessão nova por mera allowlist. Nas migrations de tarefas, admin ou vínculo de unidade autoriza criação/alteração. Nas últimas migrations de rotinas, criação inclui admin/user/coordenador/gerente, não moderator isolado; atividades têm regra diferente. Não afirmar que fonte local comprova política hospedada.
- Vínculo do destinatário à unidade é condição nova do candidato, não exigência demonstrada pelas policies de tarefas. Não impor nem dispensar essa condição sem evidência dos vínculos legítimos. Preservar política existente de canal, inclusive gerentes sem WhatsApp.

## Bloqueios e próxima ação
- A contagem anterior 100/229 e os três grupos duplicados constam do contexto da conversa, mas não foi localizado artefato documental com IDs/casos que permita resolver cada vínculo. Não reproduzir contagens como nova verificação.
- Responsáveis persistidos são nomes; associação única a usuário não comprovada. OPS já tem identidade da tarefa, mas isso não resolve automaticamente a identidade do destinatário.
- Rotinas indistinguíveis em todos os campos enviados exigiriam identificador explícito no consumidor, hoje fora do escopo que proíbe frontend; escolher mais recente ou primeiro registro não é solução.
- Próxima ação: recuperar o detalhamento existente dos casos ambíguos e provar resolução única/permissões antes de preparar testes isolados da dupla. Se faltarem discriminadores, pedir autorização separada para transmitir o ID da rotina, sem alterar dados históricos. Nenhuma das duas está liberada para implantação.

## Fontes
`finalizacao-09-pendentes.md:10-12`; `finalizacao-06/resultado.md:13`; `package/_shared/automationAppScope.ts:40-66`; hooks citados acima; migrations `20260201104549_33780fba-9934-4878-9893-9b45cc373a4a.sql`, `20260316143338_f3b5bad7-c798-4ad2-b7e0-85c68896acf3.sql`, `20260903175512_88b8e798-0bf8-4328-a9ef-a2ea3547f81e.sql`.