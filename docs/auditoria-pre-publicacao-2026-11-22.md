# EVO CRM — Auditoria final pré-publicação

**Referência: 22/11/2026. Parecer: APTO PARA PUBLICAR — NÃO.**

## Respostas objetivas

1. **Menu e páginas funcionando: SIM**, na navegação autenticada do administrador disponível; 42 caminhos abertos, nenhum branco, 404 ou erro JavaScript. Isso não certifica operações de gravação ou todos os perfis.
2. **Gestão de Alunos nas três unidades: NÃO**, como homologação integral de dados reais. As cinco abas e a troca de unidade funcionam, mas a sessão disponível recebe acesso não autorizado; nove leituras do mapa nas três unidades retornaram HTTP 401 sem cobertura.
3. **Integrações operacionais: NÃO**, como aprovação integral. Há configuração e status salvos de Telegram/Comercial, mas sem nova prova de comunicação de todos os serviços; leitura OS não homologada nesta sessão. Não foi executado teste de envio ou conexão que alterasse estado.
4. **Follow-ups e automações corretamente configurados: NÃO**, para todo o conjunto solicitado. A proteção Comercial BV/Madalena está efetiva e Setúbal preservado, mas as notificações e réguas bloqueadas continuam incompletas/desligadas.
5. **Formulários funcionando: SIM para abertura e configuração; NÃO para homologação integral de gravação/entrega após reativação.** Links existentes abrem; Madalena mantém 45 programações ativas e pausa vazia. Nenhuma resposta fictícia foi enviada.
6. **Permissões e segurança preservadas: NÃO como aprovação integral.** Nada foi alterado nesta execução, porém foi identificada uma falha comprovada no tratamento de erro de leitura das restrições de páginas; perfis limitados não foram homologados em sessões reais.
7. **Impedimentos críticos:** tratamento permissivo de erro nas restrições de páginas; ausência de homologação real OS nas três unidades; avisos Comercial BV/Madalena incompletos para o funcionamento solicitado; pendência documental de tratamento da credencial de automações anteriormente exposta, sem comprovação de resolução. Demais lacunas estão separadas abaixo.
8. **APTO PARA PUBLICAR: NÃO.** Nenhuma publicação realizada; não iniciar outra rodada automaticamente.

## Escopo e evidência atual

- Navegação real com sessão autorizada do administrador geral, em 1718 × 580 e 390 × 844; nenhuma gravação funcional, pagamento, criação de backup, aceite, envio Telegram ou contato WhatsApp executado.
- 42 caminhos existentes, incluindo Dashboard, Operação, CRM, Indicações, Comissões, Alunos, Cancelamentos, NPS, Anamneses, Operacional, Escala, Equipe, Financeiro/Contas, Folha/Ajuda, Tarefas, Reuniões, Estoque/submenus, Backups, Automações, Usuários, PI e formulários públicos.
- Três consultas de tela inicialmente retidas por precaução (Folha, Ajuda e unidades da anamnese) foram autorizadas no ensaio somente após leitura do código correspondente. Abriram sem alertas ou erros. Os erros artificiais do primeiro bloqueio não são defeitos do sistema.
- Verificações ativas de saúde de Telegram/Z-API foram retidas: podem reservar/atualizar estado ou consultar o provedor. A indisponibilidade exibida sob essa interceptação não é prova de queda do serviço.
- As cinco abas foram abertas nas três unidades. As leituras do mapa foram aguardadas e registradas; chamadas das outras abas interrompidas ao navegar não são contadas como respostas completas homologadas.
- Testes anteriormente aprovados não foram repetidos. A correção de redimensionamento imediatamente anterior já tem três testes/8 asserções e reprodução browser antes/depois; esta auditoria conferiu novamente navegação sem o aviso, sem repetir a suíte.
- Compilação automática mais recente consultada: OK. Nenhuma alteração funcional foi aplicada nesta auditoria; apenas documentação e checklist.

## Tabela final por módulo

| Módulo | Situação | Evidência da validação | Problema encontrado | Correção aplicada nesta execução | Pendência real |
| --- | --- | --- | --- | --- | --- |
| Menu e navegação | APROVADO | 42 caminhos com conteúdo, sem 404/branco/erro JS; desktop e celular | Nenhum bloqueador visual reproduzido | Nenhuma necessária | Sessões reais dos demais perfis não cobertas por esta aprovação |
| Dashboard | PARCIAL | Página/indicadores/estados abrem com sessão real | Dados/períodos e persistência não foram re-homologados integralmente | Nenhuma | Reaproveitar testes aprovados; não confundir página aberta com validação financeira |
| Operação Comercial | PARCIAL | Quatro cards na ordem Comercial, Matriculados, Coordenador, Gerente; página e listas existentes | Aviso Comercial Telegram ainda desligado nas duas unidades | Nenhuma; proteção anterior preservada | Botões e confirmação individual Comercial; fluxo limitado por perfil ainda não comprovado |
| Leads | PARCIAL | Página, filtros e navegação disponíveis | Escritas não exercitadas por proibição de alterar produção | Nenhuma | Homologação hospedada de edição limitada aos critérios autorizados, sem repetir testes locais |
| Clube de Indicações | PARCIAL | Página e conciliação disponíveis; relatório anterior de leitura completa nas três unidades reaproveitado | Vínculos reais não foram criados/testados nesta execução | Nenhuma | Revisão manual com evidência; não inferir identidade ABC ou conceder benefício |
| Comissões | PARCIAL | Página e filtros renderizam | Nenhuma falha nova reproduzida; valores reais não reconciliados nesta auditoria | Nenhuma | Evidência funcional anterior preservada, sem alterar fórmulas |
| Gestão de Alunos / EVO OS | BLOQUEADO | Cinco abas e seletor funcionam; mapa retorna 401 nas três unidades | Dados/cobertura reais indisponíveis à sessão utilizada | Nenhuma; autenticação/API preservadas | Sessão legitimamente aceita pelo consumidor e leituras reais completas, sem contornar acesso |
| Frequência por horário | BLOQUEADO | 4 semanas 25/10–21/11; última semana 16–21/11; outubro 01–30/10 nas três unidades | Nove respostas 401, sem dados ou cobertura | Nenhuma; correção de datas anterior mantida | Confirmar cobertura parcial real e mapa; não apresentar indisponível como ausência/zero |
| Cancelamentos | PARCIAL | Página administrativa e formulário público abrem | Entrega/gravação nova não exercitada | Nenhuma | Próxima submissão legítima; histórico e preferências preservados |
| NPS | PARCIAL | Respostas, dashboard, CRM e formulário público abrem | Entrega integral nova não testada | Nenhuma | Próxima resposta legítima; grupo por unidade preservado |
| Anamneses | PARCIAL | Página e lista pública de unidades consultadas sem erro | Nenhuma submissão de teste | Nenhuma | Confirmar entrega após resposta legítima |
| Gestão Operacional / Tarefas | PARCIAL | Ambas páginas antigas e acessos Gerencial preservados | Unificação funcional não homologada | Nenhuma; sem substituição | Persistência/recorrências/evidência não certificados por página de consulta; não criar ambientes como condição nesta auditoria |
| Escala e Equipe | PARCIAL | Rotas abertas sem crash | Operações de edição/importação não executadas | Nenhuma | Evidências anteriores mantidas; nenhum dado alterado |
| Financeiro / Contas a Pagar | PARCIAL | Financeiro redireciona à página existente; conteúdo abre | Pagamento, conciliação e documentos não exercitados | Nenhuma | Manter homologação anterior e separação da Folha; não dar baixa para teste |
| Folha / Ajuda de Custo | PARCIAL | Consultas de tela reais abrem, sem alertas; menu restrito implementado | Possível resposta antiga em troca de competência/unidade identificada estaticamente, não reproduzida | Nenhuma | Homologar concorrência em estado legítimo antes de declarar integralmente seguro; bloqueio não-admin mantido |
| Gerencial / Estoque / Reuniões | PARCIAL | Submenus e páginas antigas abrem, incluindo seis rotas de Estoque | Escritas/regras não reexecutadas | Nenhuma | Reaproveitar validações já aprovadas |
| Backups | PARCIAL | Página abre; agenda diária existente | Recuperação real e último arquivo íntegro não verificados nesta execução | Nenhuma; botão de gerar não acionado | Não confundir cron cadastrado com backup recuperável |
| Automações / FU | BLOQUEADO | Catálogo relido: 18 agendas, 17 ativas; configuração Comercial relida | Várias novas réguas ainda não prontas/ativas; avisos BV/Madalena sem Abrir/Enviado | Nenhuma; sem ativação | Bloqueios por família na seção FU; não ativar por inferência |
| Telegram / Nina | PARCIAL | Status salvo conectado; sete tipos de grupo por unidade com destino único configurado | Sem prova nova de entrega/botões em todas as famílias | Nenhuma | Status cadastrado não equivale a envio/recebimento homologado |
| Z-API Comercial / EVO Chat | PARCIAL | Comercial salvo conectado em 22/11; rotas existentes abrem | Comunicação ativa e contrato EVO Chat não reexecutados | Nenhuma | Somente Comercial existe; registros Operacional/Operacional 2 são históricos e não canais atuais |
| ABC EVO / demais integrações | PARCIAL | Contratos/documentação anteriores reaproveitados | Nenhum ensaio ativo novo executado; não há base para afirmar operação integral | Nenhuma | Validar consumidor específico quando autorizado, sem inventar vínculo/identidade |
| Usuários / Configurações | PARCIAL | Páginas e redirecionamentos existentes abrem para admin geral | Restrições em erro e perfis limitados não homologados | Nenhuma | Resolver bloqueio de acesso abaixo sem ampliar permissões |
| Login / sessões / permissões | BLOQUEADO | Sessão autorizada restaurada; guards de papel/unidade presentes; quatro funções sensíveis sem EXECUTE anon/authenticated | Leitura de páginas permitidas falha aberta; risco estático de resposta de outra sessão | Nenhuma, por envolver segurança | Correção com escopo aprovado e testes de falha/troca de sessão; não retirar validações servidor |
| Segurança e PI | PARCIAL | Painel abre; controle de admin geral implementado | Teste de aceitação/negação não executado para evitar alteração/aviso | Nenhuma | Preservar aceite, isenções e restrições; não encerrar sessões |
| Estabilidade / redimensionamento | APROVADO | Zero erros JS em navegação atual; correção anterior reproduzida e validada | Aviso ResizeObserver anterior já corrigido | Nenhuma nova | Não afirmar homologação de dados com base nesta aprovação visual |

## Gestão de Alunos — resultado real por unidade

| Unidade | Cinco abas / troca | 4 semanas | Última semana | Mês anterior | Cobertura / resultado visual |
| --- | --- | --- | --- | --- | --- |
| Setúbal | Abrem; filtros reiniciados ao trocar | 25/10–21/11/2026, HTTP 401 | 16–21/11/2026, HTTP 401 | 01–30/10/2026, HTTP 401 | Não fornecida; acesso não autorizado; valores indisponíveis |
| Boa Viagem | Abrem; filtros reiniciados ao trocar | 25/10–21/11/2026, HTTP 401 | 16–21/11/2026, HTTP 401 | 01–30/10/2026, HTTP 401 | Não fornecida; acesso não autorizado; valores indisponíveis |
| Madalena | Abrem; filtros reiniciados ao trocar | 25/10–21/11/2026, HTTP 401 | 16–21/11/2026, HTTP 401 | 01–30/10/2026, HTTP 401 | Não fornecida; acesso não autorizado; valores indisponíveis |

HTTP 401 é do consumidor CRM e não comprova que o OS recusou a API Key. Não houve alteração/rotação de chave nem reconstrução de autenticação. Nas outras quatro abas observou-se estado de acesso não autorizado, mas navegações rápidas abortaram solicitações antes de uma resposta auditável; não atribuir status upstream individual a elas.

Houve 25 solicitações observadas no ensaio de abas/unidades, incluindo montagem inicial e retorno a abas. Retornar a Renovações em estado de erro iniciou uma nova consulta em cada unidade. O cache existente armazena somente respostas OK; isso é uma recuperação de erro, não prova de duplicação de consultas bem-sucedidas. Sem payloads reais válidos, deduplicação/paginação e mistura de registros não puderam ser homologadas com dados OS nesta rodada. Testes simulados anteriores permanecem evidência local, não real.

## Bloqueio de segurança comprovado — sem alteração executada

Em `src/contexts/AuthContext.tsx`, `fetchPaginasPermitidas` devolve `null` tanto para ausência legítima de restrição quanto para erro da consulta. `carregarAcesso` instala esse valor no contexto. Em `src/lib/paginasPermitidas.ts`, `null` autoriza qualquer página sob a restrição opcional; menu e guard usam a mesma decisão.

**Consequência comprovada por código:** uma falha de comunicação pode retirar a restrição adicional de páginas. Não se afirma bypass de RLS, acesso servidor a dados ou exploração real com outro usuário. Não foram criados usuários/grants nem simulada permissão em produção. A alteração envolve regra de segurança, portanto foi informada como bloqueio, sem executá-la sob autorização apenas de correções de baixo risco.

Também há dois riscos estáticos não reproduzidos: conclusão de acesso de sessão anterior sem invalidação explícita em logout/troca de conta; e consulta da Folha que pode concluir fora de ordem após troca de unidade/competência. Não convertê-los em incidentes confirmados. Exigem reprodução controlada antes de correção.

O documento anterior de segurança registra exposição antiga de credencial de automações e posterior fechamento de grants, mas informa que a credencial não foi trocada. Nesta auditoria confirmou-se ausência de EXECUTE para anon/authenticated nas quatro funções sensíveis consultadas; isso não comprova solução da exposição anterior. Não foram lidos, comparados ou rotacionados valores secretos. A resolução da pendência deve ocorrer por procedimento autorizado que preserve os agendamentos.

## FU e automações — auditoria anterior reaproveitada

- **Setúbal:** configuração comercial original preservada; não processar lote para teste.
- **Boa Viagem/Madalena:** configuração real relida com proteção ativa, notificações inativas e início 23/11. Sem fallback Z-API. O aviso Telegram ainda não atende Abrir/Enviado e confirmação individual, logo não está operacionalmente aprovado como novo canal de FU.
- **Matriculados/Recepção:** rotinas existentes e confirmações históricas já documentadas; não reativadas ou repetidas nesta auditoria.
- **Coordenador/Gerente:** faltam evidências individuais de execução/botões e vínculos inequívocos documentados, principalmente coordenação e gerência Madalena. Não substituir por digest legado.
- **Renovação:** seis etapas preparadas, sem writer/reserva/fonte de contrato homologados; D+1 permanece bloqueado.
- **Retenção +7:** destino/modelo e implementação específica ainda não comprovados.
- **Treinos segunda 08h21 e Aniversários 14h30:** candidatos desligados, sem integração operacional de reserva/fonte/agenda; não prometer próximo disparo.
- **Outras agendas:** preservadas exatamente; retry de anamnese continua suspenso. Catálogo relido não certifica sucesso dos handlers ou entrega.

Fonte reaproveitada: `docs/fu-auditoria-final-2026-11-22.md`. Nenhum teste de mensagem, botão real, reprocessamento ou ativação realizado neste atendimento.

## Formulários Madalena

Releitura atual: 30 Encerramento de Turno, 5 Encerramento Gerente Unidade e 10 Relatório Diário ativos; configuração de pausa de respostas vazia. As nove aberturas de links comprovadas no relatório de reativação foram reaproveitadas; oito caminhos públicos também constam da navegação atual. Formulário dinâmico existente não foi recriado.

Resposta, histórico e entrega após reativação continuam dependentes de submissão legítima. Sem gravação fictícia ou mensagem de teste, não é correto declarar homologação integral.

## Publicação e encerramento

O relatório histórico de pacote separado pertence a fases antigas e não será utilizado para exigir Remix, rascunho ou novo laboratório: a regra atual é continuar neste projeto. Entretanto, uma publicação normal entrega a versão atual inteira, não só os trechos já aprovados de um relatório antigo. A versão atual possui os bloqueios acima e não recebeu autorização para publicar.

**A auditoria está encerrada com parecer negativo.** Não há tarefa automática de correção ou ativação programada após este atendimento. Nenhuma mudança de banco, credencial, permissão, endpoint, cron, configuração de produção, fluxo ou interface foi executada; apenas este relatório e o checklist foram registrados. Os impedimentos foram informados antes de qualquer ação de risco.