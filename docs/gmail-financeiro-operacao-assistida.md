# Gmail Financeiro — homologação final e operação assistida

## Decisão em 06/12/2026

Critérios obrigatórios aprovados para publicação e operação assistida de 72 horas, exclusivamente para Setúbal. A categoria **Sistemas e softwares** e o centro de custo **SISTEMAS** foram preservados para EVO API PRO.

- Conta: financeiro.evoclub@gmail.com.
- Início: 06/12/2026 às 10:17:52, America/Recife.
- Fim: 09/12/2026 às 10:17:52, America/Recife.
- Leitura automática: ativada, às 06h, 12h e 18h.
- Processamento, duplicidades e simulações: ativados.
- Criação de contas e notificações Telegram: desativados e bloqueados pelo servidor.
- Pagamentos, aprovações e baixas: sem qualquer caminho de execução na integração.
- Automação externa: preservada como contingência.

## Evidências reais

1. **OAuth:** a conexão existente respondeu autenticada pelo servidor e pela conexão gerenciada após mais de uma hora da verificação anterior, sem nova autorização ou sessão Gmail no navegador. A renovação permanece gerenciada pela conexão; nenhum token foi revogado ou substituído manualmente.
2. **Duplicidade:** obrigações reais de Setúbal foram reconhecidas por linha digitável e código de barras, com bloqueio; fornecedor + número foi identificado como possível vínculo para conferência. A mesma linha consultada em outra unidade não encontrou correspondência.
3. **Recuperação:** uma falha controlada foi gravada apenas na auditoria de uma mensagem sem anexos. A retentativa real leu o Gmail, recuperou a mensagem e terminou sem falhas ou IA.
4. **Idempotência:** duas sincronizações reais consecutivas mantiveram 28 documentos, 21 mensagens e 9 chamadas históricas de IA; cada repetição fez zero novas extrações.
5. **Retomada:** execução limitada terminou parcial com checkpoint; a seguinte retomou e concluiu sem duplicar auditoria. O limite original de 250 e-mails foi restaurado.
6. **Concorrência:** com uma execução de homologação reservada, a segunda sincronização real foi recusada pela trava. A reserva de teste foi encerrada e seu registro preservado.
7. **Bloqueios:** tentativas de ligar criação de contas e Telegram foram recusadas com HTTP 409.
8. **Interface:** administrador geral conferiu desktop e celular. Leitura aparece ligada, contas e Telegram desligados e desabilitados, janela de 72 horas visível, categoria e centro de custo corretos; nenhum erro JavaScript.
9. **Integridade:** 264 contas no total e 86 de Setúbal antes e depois. Nenhuma conta foi criada ou alterada; nenhum e-mail ou Telegram foi modificado.

## Regressões

49 testes aprovados e nenhum reprovado:

- 44 testes Deno das regras, links, paginação, falhas, classificação, associação boleto/nota e janela de 72 horas;
- 3 testes Bun/PostgreSQL local de correspondência, concorrência, idempotência e configuração;
- 2 testes do relatório diário em Recife.

A compilação automática do preview registrou `build OK`.

## Acompanhamento e encerramento

O painel apresenta diariamente e-mails, documentos, boletos, notas, obrigações simuladas, valor único, duplicidades, pendências, erros e leituras de IA. O agendamento existente permanece em 06h, 12h e 18h, America/Recife.

Ao atingir o fim, o servidor desliga a leitura automática e exige nova autorização. O relatório consolidado das 72 horas e o comparativo com a automação externa ficam pendentes até o encerramento; somente depois será solicitada autorização separada para lançamentos `pendente_conferencia` e Telegram.

## Reversão

Desligar a leitura automática no painel interrompe novas sincronizações. Não revogar a conexão, apagar auditoria nem desativar a automação externa. Contas e Telegram permanecem bloqueados.
