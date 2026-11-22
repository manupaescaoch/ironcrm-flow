# FU Aniversariantes — padrão Nina — preparação

## Preparado

- Agendamento candidato diário 14h30 America/Recife (17h30 UTC). Nenhum cron criado/alterado; `FU_ANIVERSARIO_ATIVO=false` e nenhum consumidor ativo importa o candidato.
- Grupos COMERCIAL de Setúbal, Boa Viagem e Madalena conferidos somente por leitura: exatamente um destino conectado preenchido em cada unidade. Não foram modificados ou notificados.
- Aviso individual com texto, primeiro nome, emojis, campos em negrito e espaçamento do anexo. Fonte prevista é o mesmo seletor `aniversariantes` da Gestão de Alunos, filtrado por ocorrência oficial igual ao dia de Recife, com cobertura completa/paginação antes do processamento. Sem inferência por nascimento parcial, nome ou telefone.
- Botões preparados reutilizando a estrutura da Nina: 💬 Abrir por URL WhatsApp codificada (apenas telefone válido) e ✅ Enviado por callback isolado. Abrir nunca grava nem envia mensagem automaticamente.
- Registro de confirmação preparado como adaptador injetável: recebe tarefa/usuário Telegram/chat/mensagem original; resposta requer horário e identidade retornados pelo servidor. Edita somente o aviso original, sem mensagem ao aluno. Falhas visuais não revertem confirmação.

## Impedimentos de ativação

1. Não existe escritor atômico específico de aniversário nas tarefas existentes, com chave única aluno/unidade/data e evidência imutável usuário/horário. O adaptador foi validado somente com gravação fictícia; não há persistência real implantada. Nunca reutilizar a RPC de Matriculados para aniversário.
2. Faltam conexão do candidato ao webhook único e ao agendamento existente, reserva idempotente de notificação e revalidação da autorização persistida do usuário e grupo original. O callback candidato não foi registrado; clicar em um botão candidato não funcionaria em produção.
3. O agendamento pedido é diário; a regra permanente dos FU atuais bloqueia fins de semana/feriados. O horário diário está preparado, mas eventual exceção para aniversários precisa ser resolvida antes da ativação, sem mudar a janela das outras automações ou enviar “HOJE” retroativo.
4. Consumo automatizado da mesma API precisa de autorização de serviço suportada e cobertura atual comprovada. A preparação não autoriza simular sessão de usuário, compartilhar credencial no navegador ou criar outra integração.

Nenhuma tabela, função SQL, permissionamento, secret, bot, grupo, endpoint hospedado ou automação existente foi alterado. Não houve mensagens reais, publicação ou implantação.

Testes em `src/lib/fuAniversario.bun.test.ts`: regras e fluxo injetável com dados fictícios, sem tráfego Telegram/WhatsApp/OS. Preparação não comprova entrega ou leitura pelo aluno nem persistência hospedada.