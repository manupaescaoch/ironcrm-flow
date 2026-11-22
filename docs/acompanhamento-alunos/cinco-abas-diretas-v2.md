# Cinco abas — consumidor direto v2

## Resultado
- Cinco abas conectadas ao consumidor CRM: **sim, no código/prévia**. Nenhuma implantação ou publicação nesta etapa.
- Assinante ES256 existente reutilizado: **sim**. Assinatura operacional aceita pelo OS: **ainda não comprovada**.
- Conexão permanece desligada; nenhum secret, SQL, papel, vínculo ou dado real alterado. E0 e quatro abas não contempladas continuam sem consultas.

## Contrato conferido
Snapshot somente leitura do EVO OS `190f106a`, especialmente `crmAcompanhamentoPolicy.ts`, `crmFollowupAdapters.ts`, `crmAcompanhamentoAdapters.ts` e `crmDirectHandler.ts`.

| Aba existente | Seletor | Apresentação |
|---|---|---|
| Renovações | renovacoes | Contratos, vencimento, plano, situação, total da janela e faixas; 7/15/30 dias |
| Aniversariantes | aniversariantes | Nome, aniversário/nascimento, telefone validado, contatos por ano; todos/hoje/7 dias/mês |
| Frequência e retenção | frequencia | Lista de ausentes, sem check-in em 30 dias, ativos e agregados geográficos suprimidos; 7/14/21/30 dias |
| Treinos e avaliações | treinos | Listas vencidos/a vencer, professor, validade e totais separados; 7/14/30 dias |
| Frequência por horário | operacao | Dia/horário, entradas físicas, média, ocorrências cobertas e cobertura; período de até 30 dias |

Paginação de cada lista utiliza o cursor do bloco selecionado, sem inferir total a partir da página. Troca de usuário/unidade remonta o conteúdo; filtro/grupo reinicia cursor; respostas atrasadas são descartadas pelo hook existente. O navegador não transmite direitos, sujeito OS ou assinatura: servidor CRM continua responsável por sessão, papéis, restrições de páginas, unidade e termo PI, antes/depois da consulta.

Normalizador exclusivo v2 ampliado com whitelist de campos; OAuth v1 e suas flags permanecem intactos. `parcial` preserva listas/indicadores efetivamente presentes. Nulls, grupos suprimidos, retenção histórica, avaliações, ausência de treino legado, reservas e ocupação não recebem zeros inventados. Contatos pendentes/parabenizados não são totalizados a partir de uma página; seus filtros de servidor não existem no contrato e os controles antigos permanecem desabilitados.

## Verificações realizadas nesta etapa
- **10 testes novos / 57 asserções**, somente `acompanhamentoCincoAbas.bun.test.ts`: cinco seletores/projeções, janelas oficiais, períodos, cursor, nulls, indisponibilidade, identidade/unidade, quatro abas bloqueadas e ES256 dos três novos seletores com chave sintética em memória.
- `deno check --node-modules-dir=auto` do consumidor existente: aprovado. Nenhum teste aprovado anteriormente foi reexecutado.
- Compilação automática da prévia: OK; `git diff --check`: limpo.
- Chromium, sessão admin legítima e respostas CRM interceptadas/sintéticas: cinco abas com registros, conexão desligada simulada, janela de renovação 15 dias, aniversário Hoje, próxima página, treino a vencer vazio, período horário e celular 390px sem overflow; zero erros JavaScript e zero chamadas reais ao OS. Primeira tentativa selecionou Aflitos (sem vínculo OS); rodada final selecionou explicitamente Setúbal sem alterar permissões ou catálogo.
- Estes testes **não constituem homologação conectada** nem comprovação de aceitação da chave operacional pelo OS.

## Impedimentos reais para teste conectado
1. **Resolvido em 22/11/2026, após autorização de 17:38 UTC:** implantada exclusivamente `acompanhamento-oauth`, incluindo os cinco seletores. Ferramenta confirmou implantação; GET hospedado retornou HTTP 405, conforme contrato POST. Isso comprova alcance da função, não autenticação OS. Nenhum teste local aprovado repetido.
2. Confirmar com segurança correspondência da privada/kid CRM com a pública cadastrada no OS e aceitação de issuer/audience operacionais. Implementação ES256 pronta não comprova essa correspondência.
3. Autorização específica para liberação controlada nos dois lados e consulta real. Snapshot OS documenta `enabled=false`; flag CRM não foi alterada nem habilitada.
4. Página segue na rota de teste existente: publicação visual não solicitada/não executada. Isso não impede teste autorizado na prévia após as etapas anteriores.

### Limite exato da verificação operacional nesta implantação
Os cinco nomes de secrets necessários estão presentes, mas a ferramenta não disponibiliza seus valores nem executa comparação criptográfica dentro do armazenamento. O código atual CRM só importa/assina a chave após a flag de ativação; não oferece ação de diagnóstico. O snapshot OS `190f106a` confirma verificação ES256 por chave/kid e issuer/audience do cadastro privado, mas não disponibiliza esse cadastro hospedado. Seu handler não oferece modo exclusivo de diagnóstico: pedido inválido é recusado antes da assinatura, e pedido válido segue para reserva e leitura quando autorizado. Portanto não foi enviada uma consulta assinada, nem contornada a flag. Correspondência e comunicação autenticada continuam **não comprovadas**, não diagnosticadas como credenciais incorretas. Nenhuma chave gerada, credencial revelada, permissão ampliada, conexão habilitada ou dado de aluno consultado.