# Publicação conjunta — frontend aprovado + CEP + send-task-whatsapp (preparada 07/11/2026, NÃO executada)

## O que entra
| Item | Estado atual | Onde |
|---|---|---|
| Frontend Fases 2–4 (8 patches + 3 arquivos) | Aplicado no projeto, não publicado | telas do projeto |
| CEP do lead | Coluna `leads.cep` já existe no banco (opcional, 0/2.567 preenchidos); telas não publicadas | CRM (cadastro/exportação), LeadDetail |
| Tela de rotinas enviando `rotina_id` | Não publicada | `src/hooks/useRotinasData.ts` |
| send-task-whatsapp corrigida | Pronta, NÃO implantada (fonte 59223bba…, helper bbe23b13…) | `supabase/functions/send-task-whatsapp` |
| Reversão da função | Fonte anterior guardada (67dc8494…) | `rollback-local/send-task-whatsapp/index.ts` |

## Compatibilidade (por que a ordem importa)
- Função no ar (antiga) ignora campos extras: aceita a tela nova com `rotina_id`. → Publicar telas primeiro não quebra nada.
- Função nova exige `rotina_id`: com a tela antiga, responde 400 e o aviso da rotina não sai. → Implantar a função antes de publicar quebraria o aviso.
- Abas abertas antes da publicação continuam com a tela antiga até recarregar: depois do passo 3, criar rotina nessas abas não envia aviso (a rotina é salva normalmente). Orientar recarregar a página.
- CEP: coluna opcional e aditiva; a tela publicada hoje não a usa e os leads antigos ficam vazios. Não precisa de ordem nem reversão no banco.

## Sequência
0. Pré-condições (bloqueantes): backup natural concluído com todas as tabelas iguais ao banco; resumo 08h e rotina 18h de 07/11 sem falha; autorização explícita de publicação.
1. Checagens locais imediatamente antes: compilação OK, testes do CEP (4), testes de destinatários de tarefas/rotinas (9). Conferir que `useRotinasData.ts` envia `rotina_id` e que os SHAs acima não mudaram.
2. Publicar o projeto (telas + CEP + tela de rotinas).
3. Logo em seguida, implantar somente `send-task-whatsapp`.
4. Verificações pós-publicação (sem envio real):
   - função: sem credencial → 401; chave pública → 401; login válido sem `rotina_id` → 400 antes de qualquer WhatsApp.
   - site publicado: cadastro/edição de lead com CEP 00000-000 aceito; CEP incompleto recusado; exportação com coluna CEP; lead sem CEP salva normalmente.
   - telas aprovadas: abrir CRM, Kanban, LeadDetail, Executivo, Comissões e Operação com um perfil comum.
5. Primeira criação real de rotina (uso natural, não forçado): confirmar aviso ao responsável e nenhum duplicado.

## Reversão
- Falha só no aviso de rotinas (passo 3/5): reimplantar a fonte anterior de `rollback-local/send-task-whatsapp/index.ts`. A tela nova continua funcionando com ela.
- Falha nas telas ou no CEP (passo 4): PRIMEIRO reimplantar a função anterior (a tela antiga não envia `rotina_id`), DEPOIS restaurar a versão publicada anterior pelo histórico do projeto e republicar. A coluna CEP fica no banco, vazia ou com os CEPs já digitados; nada é apagado.
- Limite conhecido: não há reversão individual comprovada de função pela plataforma; reverter = reimplantar a fonte guardada.

## Verificável agora x depois da publicação
| Agora (feito 07/11) | Só depois da publicação |
|---|---|
| Compilação OK; CEP 4/4; destinatários 9/9 | Tela publicada enviando `rotina_id` |
| Coluna CEP existe e é opcional | Cadastro/edição/exportação com CEP no site publicado |
| Função antiga aceita `rotina_id` extra; nova exige (leitura das fontes) | `send-task-whatsapp` no ar: 401/400 hospedados |
| Conclusão de FU como funcionário real (teste revertido) | Clique real de funcionário no FU pela tela publicada |
| | Primeiro aviso real de rotina |

## Execução (09/11/2026, ~05:45 Recife)
- Pré-checagens: CEP 4/4, destinatários 9/9; fontes `send-task-whatsapp` 59223bba / helper bbe23b13 iguais ao aprovado; varredura de segurança sem críticos (2 avisos já conhecidos dos formulários públicos de encerramento).
- Passo 2: projeto publicado. Versão anterior no ar: `index-B850xT4E.js`; nova: `index-ClViW_tb.js` (contém CEP no cadastro/edição, máscara 00000-000, coluna CEP na exportação e chamada da rotina com `rotina_id`).
- Passo 3: `send-task-whatsapp` implantada logo depois (envio a73c91fb…).
- Passo 4 (sem envio real): sem credencial, chave pública e token inválido → 401. Site publicado abre login, protege /crm e /dashboard, sem erros no navegador.
- Não verificado: telas com login (não foi possível abrir sessão de teste), 400 com login válido sem `rotina_id`, salvar CEP real, primeiro aviso real de rotina.
- Reversão: não necessária; nenhuma etapa falhou.

## Publicação da correção de FU (09/11, ~13:40 Recife)
- Antes: site no ar `index-Bw9rvtLl.js` (já continha CEP, `rotina_id` e nomes de status de comprovantes). Única diferença pendente de tela: correção de confirmação de FU.
- Publicado: `index-CGac-Ecq.js` (contém mensagem de falha e "já estava registrado"; CEP, `rotina_id` e nomes de comprovantes preservados).
- Nenhuma função, automação, cron ou mensagem do Telegram alterada nesta publicação; testes de confirmação 7/7.
- Reversão: restaurar pelo histórico do projeto a versão de `index-Bw9rvtLl.js` e republicar. Sem mudança de banco a desfazer.
- Site publicado: login protege /operacao e /dashboard, sem erros no navegador. Clique real de funcionário não feito (sem conta de teste; não alterar registros).
