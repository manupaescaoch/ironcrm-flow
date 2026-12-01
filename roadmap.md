# Roadmap

## NPS — divisão dos convites em dois turnos — 01/12/2026
- [x] Preparar regra pura: 50% da lista do dia às 10h e 50% às 15h Recife, somente no Comercial da unidade; total ímpar atribui um aluno a mais às 10h, sem repetir identidades.
- [x] Preservar calendário aprovado, pausas, confirmação manual e ausência de retroativos; nenhum envio, ativação ou alteração de agendamento.
- [x] Envio automático ativado só em Setúbal (01/12): cards no Comercial às 10h/15h nas datas de dezembro (24 e 31 bloqueados), base CRM de matriculados ativos ≥7 dias, sem repetir no mês e sem recuperar o turno das 10h de hoje.
- [ ] Prioridade "dias sem treinar" e lembrete de 72h: sem fonte de frequência no CRM; não inferidos.

## FU Coordenador Setúbal — limpeza e envio — 27/11/2026
- [x] Retirados 20 FU anteriores a 23/11 via cancelamento administrativo, com motivo/estado anterior e histórico preservados; zero confirmação de contato. Dispensa recusada pelo validador sem alteração, não foram inventados registros técnicos.
- [x] Enviados 18 avisos desta semana somente ao COORDENADOR de Setúbal (17 com prazo de 23–26/11 e um de sábado 21/11 pertencente à segunda seguinte), sem exigir coordenador vinculado. Telegram aceitou 18 mensagens únicas no grupo correto; zero confirmações/conclusões. Execução manual restrita a Setúbal, 21 testes aprovados e 20 agendas preservadas.
- [x] Releitura confirma zero anteriores pendentes, 18 desta semana e 52 futuros preservados (fim de semana pertence à segunda seguinte); página Operação autenticada abre. Sem publicação ou mudanças de agendamento; aceitação Telegram não testada porque nenhum envio foi efetuado.

## Pausa FU e confirmações — 27/11/2026
- [x] Pausar envios de FU e confirmações experimentais em Boa Viagem/Madalena no servidor; configuração conferida por unidade, Setúbal não pausado, históricos/retencão e 20 agendas (19 ativas) preservados.
- [x] 48 testes isolados aprovados sem mensagens; sete serviços afetados implantados, avisos comerciais desligados sem remover proteção Z-API. Sem publicação ou disparos reais.

## Separação aviso e confirmação — 23/11/2026 07:18 UTC
- [x] Auditar emissores/callbacks: nenhum bloqueio coletivo Telegram/PI encontrado nos emissores; corrigida avaliação de aptidão do aviso versus confirmação individual.
- [x] 32 testes isolados aprovados (4 executor, 2 comerciais, 5 callback, 21 regras), com envio somente a capturadores fictícios; sem mensagens reais ou ativação.
- [x] Reavaliar: Ausentes apta para autorização; aviso de aniversário preparado, rotina completa aguarda confirmação segura; Renovações sem prova e Treinos parcial bloqueados. Comercial BV/Madalena aguarda liberação explícita; FU existentes preservados.
- [ ] Botões individuais hospedados Matriculados/Técnico/Gerente: falta revisão de conta ativa/PI segundo requisito atual; não impede emissor nem autoriza nova ativação completa.

## Homologação Enviado de Aniversariantes — 23/11/2026 07:13 UTC
- [x] Preparar candidato da RPC existente, reutilizando papéis Comercial/Recepção, identidade Telegram e termo_situacao dos FU; SQL fora das migrações, sem implantação.
- [x] Testar PostgreSQL local e callbacks com dados fictícios, incluindo identidade/unidade/PI e duas confirmações concorrentes; sem mensagens ou registros reais.
- [x] Informar homologação isolada, não produção; demais réguas/agendas/ativação preservadas.
- [ ] Aplicação da confirmação em produção: ainda sem autorização específica; a revisão de separação não autoriza migração. Depois verificar função/ACL hospedadas sem confirmações reais.

## Preparação operacional das três rotinas — 23/11/2026 07:03 UTC
- [x] Registrar conferência real informada: 9 aprovadas, 0 divergentes, 3 Treinos inconclusivas.
- [x] Conferir destinos, permissões, horários, duplicidade e cortes sem retroativos; 40 testes aprovados; proteções implantadas somente em retencao-rotinas, recusa 401 confirmada sem credencial.
- [x] Entregar aptidão: Ausentes preparada para autorização; Renovações sem prova de não renovação e Aniversariantes com permissões/telefone pendentes. 18 agendas (17 ativas), 0 agendas/ativações/execuções de retenção; sem mensagens/publicação.
- [x] Tratamento sem telefone aprovado em 23/11 07:11 UTC: manter aviso manual no Comercial sem Abrir; consultar cadastro e confirmar Enviado somente após realizar contato. Rotina continua desligada.
- [ ] Renovações: depende de prova de não renovação fornecida pela origem, sem inferências.
- [ ] Aniversariantes: revisão da confirmação por conta ativa/perfil autorizado pendente para outra etapa; sem alterações de permissões nesta preparação.

## Tela sem cobertura — 23/11/2026
- [x] Tratar ausência de cobertura e integração desligada na leitura direta como resultado indisponível HTTP 200, mantendo recusas de acesso, limites e falhas reais; função implantada.
- [x] Validar 43 testes, unidade fora do catálogo e cobertura ausente na origem; navegador autenticado com resposta controlada mostra Gestão de Alunos/Aflitos e Dados ainda indisponíveis, zero erros JS. Sem ativação, envio ou publicação.

## Conferência de Ausentes — 23/11/2026 06:45 UTC
- [x] Revisar somente Ausentes: referência/dias/cobertura da lista individual, sem comparar datas geográficas a campos ausentes no serviço; ausência explícita permanece inconclusiva.
- [x] Validar 41 testes de comparação/leitores e implantar somente retencao-conferencia; identificadores, campos, janela e cobertura preservados; Treinos parcial permanece inconclusivo.
- [x] Conferência real executada pelo administrador: resultado informado em 23/11 07:03 UTC, 9 aprovadas / 0 divergentes / 3 inconclusivas (Treinos); não representa reexecução pelo agente.

## Rotinas de retenção desligadas — 23/11/2026
- [x] Homologar 12 leituras de serviço (unidade, paginação, duplicidade, cobertura).
- [x] Implantar Renovações, Ausentes, Treinos e Aniversariantes desligadas, com proteção contra repetição e Enviado no aniversário.
- [x] Comparação real informada pelo administrador: Renovações, Ausentes e Aniversariantes aprovadas nas três unidades; Treinos inconclusivo por cobertura parcial.
- [ ] Renovações D+1: a fonte não comprova contrato vencido sem renovação.
- [ ] Botão Abrir do aniversário: a fonte não fornece telefone confiável.
- [ ] Treinos: cobertura parcial no EVO OS (informada na mensagem).
- [ ] Ativação e agendamentos: aguardam aprovação explícita.

## Consumidor OS com Secret administrativo — 22/11/2026 23:32 UTC
- [x] Preparar consumidor server-only com EVO_OS_SERVICE_API_KEY, Bearer e modo service, sem sessão/fallback e com escopo das três unidades; módulo interno não conectado às agendas ou abas.
- [x] Validar contrato, cobertura, paginação independente, limites e falhas com fixtures isoladas: 45 testes aprovados, incluindo preservação das cinco abas; nenhuma consulta operacional.
- [ ] Homologar 12 leituras reais e comparar com integração existente: aguarda cadastro administrativo do Secret; nenhuma ativação automática.
- [x] Documentar procedimento Settings → Secrets e preservar abas, agendas, FU e credenciais atuais; Secret ausente na consulta protegida de nomes, leituras reais 0/12.

## Receptor seguro de credencial OS — pedido de 22/11/2026 23:28 UTC
- [x] Consultar documentação oficial: secrets disponíveis para leitura em execução, sem API documentada de gravação pelo servidor da aplicação.
- [x] Documentar procedimento administrativo oficialmente suportado e sua incompatibilidade com entrega sem navegador; nenhuma chave solicitada ou emitida.
- [x] Receptor automático abandonado pelo pedido de 23:32 UTC; usar exclusivamente Settings → Secrets, sem criar endpoint receptor.
- [x] Substituir proposta de emissão direta por cadastro administrativo autorizado; nenhuma emissão real nesta etapa, segundo fator permanece no OS.
- [x] Preservar integração, credenciais, 18 agendas, cinco abas e FU; nenhuma função implantada, automação ativada, mensagem enviada ou publicação.

## Emissão segura OS → CRM — pedido de 22/11/2026 23:25 UTC
- [x] Revalidar emissor administrativo existente, segundo fator e escopo de serviço sem executar emissão.
- [x] Identificar procedimento de segundo fator na tela API direta EVO CRM do OS; o botão de geração dessa tela é da chave pessoal legada e não deve ser utilizado nesta etapa.
- [x] Conferir armazenamento protegido: EVO_OS_SERVICE_API_KEY ausente; nenhuma ferramenta disponível comprova entrega direta OS → cofre CRM sem trânsito do valor pelo navegador ou argumentos do agente.
- [ ] Autorizar e emitir: bloqueado pela falta de ponte autenticada entre a sessão OS com MFA, o emissor servidor e uma operação autorizada de gravação no cofre CRM; interrompido antes da emissão.
- [ ] Confirmar primeira leitura em modo service: depende da emissão e armazenamento; nenhuma consulta com sessão pessoal ou administrativa executada.
- [x] Registrar procedimento e recurso faltante no relatório existente; integração, agendas, abas e FU sem alterações, nenhuma ativação, mensagem ou publicação.

## Leitura automática EVO OS — 22/11/2026 23:23 UTC
- [x] Inspecionar leitor e emissão no snapshot OS ff6e0414: geração no servidor, cadastro protegido por sessão administrativa persistida e MFA; modo serviço independente dos leitores pessoais.
- [x] Conferir nomes de secrets CRM e ferramentas: credencial de serviço não configurada; conexão chamada EVO OS é Telegram, e MCP não anuncia emissão de credenciais.
- [ ] Emitir e guardar credencial: bloqueado por ausência de sessão administrativa OS com MFA e de entrega direta comprovada ao cofre CRM; não emitir chave que não possa ser armazenada com segurança.
- [ ] Homologar 12 combinações, isolamento, cobertura, paginação e falhas: depende da emissão/armazenamento; nenhuma leitura conectada executada nesta etapa.
- [ ] Preparar quatro automações após homologação: Renovações/Treinos/Aniversariantes têm preparações anteriores; Ausentes +7 sem preparação localizada; não ativar nem conectar agendamentos enquanto a leitura estiver bloqueada.
- [x] Registrar evidências e bloqueios em docs/acompanhamento-alunos/leitura-servico-bloqueio-2026-11-22.md; sem alterações funcionais, credenciais, agendas, FU, mensagens ou publicação.

## Auditoria geral e publicação definitiva — 22/11/2026
- [x] Reutilizar evidências e conferir domínio: login abre, quatro páginas principais navegam, cinco abas abrem nas três unidades; zero erros JS. Arquivo Cf4MXxo3 ainda não contém Configurações.
- [x] Conferir segurança básica sem achados, 17 agendas ativas/1 inativa, supressão Z-API BV/Madalena ativa e avisos false; 46 programações Madalena ativas. Sem mutações/disparos.
- [ ] Concluir análise aprofundada de segurança: aguardando resultado solicitado; revogação da credencial histórica não comprovada.
- [ ] Publicação definitiva e confirmação: aguarda análise de segurança; dados de alunos retornam 401 na sessão de conferência, sem comprovar defeito da API Key. Não repetir publicação enquanto a anterior estiver pendente.

## Menu publicado — 22/11/2026
- [x] Comparar arquivo publicado e menu atual: agrupamentos já presentes; Configurações ausente em ambos.
- [x] Acrescentar Configurações usando o destino administrativo existente, sem novas páginas ou permissões.
- [x] Validar menu autenticado, grupos Financeiro/Gerencial e navegação Tarefas/Operacional/Configurações; compilação OK.
- [x] Solicitar publicação autorizada em ironclub-app.com; implantação agendada.
- [ ] Confirmar atualização no domínio: depende de a implantação agendada terminar; não solicitar outra publicação.

## Desbloquear confirmação Comercial BV/Madalena — 22/11/2026 21:37 UTC
- [x] Conferir identidades: Madalena tem um vínculo ativo pela mesma identidade Telegram/recepção; BV não tem vínculo comercial inequívoco. Sem nomes/telefones/grants inventados.
- [x] Implantar sobrecarga service-only comercial de oito argumentos e integrá-la ao webhook; assinatura CRM/Setúbal preservada. Permissões corrigidas sem trocar papéis.
- [x] Validar 13 testes SQL locais/29 asserções, isolamento de ativação por unidade e encaminhamento de identidade; checagem/implantação aceitas. Avisos false e grupos/agendas relidos, zero mensagens.
- [x] Entregar docs/fu-comercial-permissoes-2026-11-22.md; próximo agendamento 23/11 09h/10h30 Recife, sem avisos novos enquanto desligado.
- [ ] Ativar BV: falta vínculo comercial confiável da equipe.
- [ ] Ativar Madalena: falta homologação completa com permissões reais/situação PI e mensagem original; zero originais disponíveis, sem testes reais autorizados.

## Correções prioritárias pré-publicação — 22/11/2026 21:33 UTC
- [x] Corrigir falha fechada das páginas permitidas e descartar leituras de sessão anterior; cinco testes novos/14 asserções e navegador falha → recuperação real aprovados; compilação OK.
- [x] Conferir preparação Comercial BV/Madalena; avisos false/corte preservados, confirmação não contempla recepção, sem ampliar papéis/ativar/repetir testes.
- [x] Disponibilizar roteiro das cinco abas pela sessão legítima do administrador; integração preservada, sem repetir 401 da sessão interna.
- [x] Classificar 18 agendas sem valores; preparar sequência de rotação segura com autorização separada, sem modificar credenciais/agendas.
- [x] Entregar docs/correcoes-prioritarias-pre-publicacao-2026-11-22.md; sem publicação ou alterações de alunos.
- [ ] Prontidão Comercial: depende de aprovação da autorização específica de confirmação para a equipe existente e homologação legítima; não alterar papéis globais.
- [ ] Dados reais Gestão de Alunos: aguarda conferência pela sessão normal do administrador nas três unidades.
- [ ] Rotação: aguarda autorização separada e confirmação de consumidores externos/literais; não expor valores ou ativar agendas.

## Concluir pendências FU — 22/11/2026 21:23 UTC
- [x] Implementar/implantar Comercial individual BV/Madalena Abrir/Enviado fcc, reserva por FU e RPC existente; proteção Z-API/Setúbal preservadas. Avisos false por perfil comercial incompatível com RPC atual.
- [x] Implantar responsáveis verificados/padrão Nina técnico/gerencial; nome ausente bloqueia antes da claim. Callbacks preservados e regressões de dependências alteradas aprovadas.
- [x] Resposta 21:28 UTC: COORDENADOR singular; três títulos reais confirmados, guarda rejeita plural/outros sem mudar grupos.
- [x] Verificar fonte OS existente; sessão humana não comprova leitura de serviço, contrato/cobertura/reserva não homologados. D+1 false e nenhuma agenda nova.
- [x] Validar lotes sobrepostos 18/26 e 5 após singular (não somar), Deno check, quatro consultas HTTP 200/zero envio e config relida; docs/fu-pendencias-conclusao-2026-11-22.md. NÃO APTO; sem novas ativações/publicação/envios.
- [ ] Ativar Comercial: bloqueado pela equipe moderator não coberta pela RPC admin/user existente e confirmação/eligibilidade sem homologação; não ampliar permissões sem aprovação.
- [ ] Homologar técnico/gerencial plenamente: faltam responsáveis inequívocos e confirmação legítima dos callbacks; grupos singulares corretos.
- [ ] Operacionalizar Renovação/Treinos/Retenção/Aniversários: leitura de serviço/cobertura/contrato/persistência não comprovados; nenhuma sessão humana inventada para cron.

## Auditoria final pré-publicação — 22/11/2026 21:16 UTC
- [x] Conferir 42 caminhos com sessão autorizada; zero branco/404/erros JS, desktop 1718×580 e celular 390×844. Páginas antigas preservadas; consultas Folha/Ajuda/anamnese inicialmente retidas foram validadas após inspeção e abriram sem alertas.
- [x] Abrir cinco abas nas três unidades; nove mapas reais HTTP 401, sem cobertura. Datas 25/10–21/11, 16–21/11 e 01–30/10 confirmadas. Grupos/status salvos, 45 programações Madalena e pausa vazia relidos; sem envio/submissão.
- [x] Reaproveitar auditoria FU e testes aprovados; detectar tratamento permissivo do erro de restrição de páginas e registrar riscos estáticos sessão/Folha. Nenhuma correção funcional de baixo risco necessária; segurança não alterada sem aprovação específica.
- [x] Entregar docs/auditoria-pre-publicacao-2026-11-22.md com tabela por módulo/oito respostas: APTO PARA PUBLICAR NÃO. Bloqueios: restrição de páginas em erro, OS real não homologado, FU incompletos e credencial histórica sem resolução comprovada. Auditoria encerrada; nenhuma publicação/ativação.

## Auditoria final e ativação condicionada de FU — 22/11/2026 21:03 UTC
- [x] Conferir código, grupos reais, fontes, cron/headers, confirmações e responsáveis sem disparos; 45 programações Madalena ativas e pausa vazia preservadas. Identificar Comercial sem botões e técnico sem coordenador vinculado, com homologação individual gerencial pendente.
- [x] Implantar somente os dois endpoints comerciais e salvar proteção BV/Madalena: Z-API D+ bloqueado, destino COMERCIAL Telegram, notificações false, início 23/11. Setúbal e demais famílias preservados; zero novas ativações integrais de mensagem.
- [x] Confirmar por quatro chamadas autenticadas HTTP 200/zero envios e releitura da configuração; cinco testes novos e seis do arquivo ajustado aprovados, tipos/build OK; tabela de 51 linhas em docs/fu-auditoria-final-2026-11-22.md. Zero envios/publicação.
- [ ] Liberar avisos Comercial BV/Madalena: bloqueado por ausência de botões/confirmador Telegram específico e aviso individual com dados obrigatórios; não remover proteção Z-API como fallback.
- [ ] Homologar FU técnico/gerencial individual: faltam responsáveis técnicos por unidade, responsável gerencial Madalena, resolução de destino técnico singular/plural e evidência de execução/botões; agendas antigas não foram suspensas nem reativadas.
- [ ] Ativar Renovação/Treinos/Aniversários/Retenção: faltam provas oficiais/cobertura e consumo de serviço, persistência/reservas reais, conexão a horários/callbacks e modelo/destino Retenção; D+1 real segue false. Autorização condicional recebida não supre os impedimentos.

## FU Técnico — Treinos a vencer — preparação — 22/11/2026
- [x] Preparar segunda-feira 08h21 Recife, período segunda–domingo, lista consolidada paginada por unidade e partes numeradas, sem conectar a rotinas ativas.
- [x] 18 testes novos e 21 regressões atuais aprovados (139 asserções); formato inspecionado com aluno fictício e três grupos COORDENADORES conectados conferidos por leitura. Nenhuma consulta de alunos ou entrega real.
- [x] Documentar impedimentos em docs/acompanhamento-alunos/fu-treinos-vencer-preparacao.md; desligado, sem cron real, implantação, publicação ou alteração de outras automações.
- [ ] Ativação: depende de autorização específica, adaptação do agendamento existente para 08h21, consumo automático autorizado/cobertura integral, reserva/registro de partes persistidos e definição para segunda-feira feriado.

## FU Aniversariantes — preparação Nina — 22/11/2026
- [x] Preparar 14h30 Recife, aniversariantes do dia, aviso individual, Abrir/Enviado e confirmação injetável sem automação ativa ou registro no webhook.
- [x] 14 testes / 31 asserções simulados aprovados; três grupos COMERCIAL conectados conferidos por leitura; impedimentos em docs/acompanhamento-alunos/fu-aniversario-nina-preparacao.md. Sem implantação/publicação/envios.
- [ ] Persistência real/ativação: dependem de escritor atômico de aniversário nas tarefas existentes, consumo automático autorizado, integração ao webhook/agendamento e resolução da janela diária versus fins de semana/feriados; nenhuma dessas operações foi ativada.

## Frequência por horário — períodos encerrados — 22/11/2026
- [x] Corrigir apenas datas Recife, seleção de período e cobertura parcial da aba; preservar autenticação/endpoints/demais abas. 25 testes / 103 asserções e compilação OK.
- [x] Executar três leituras reais de Setúbal: 25/10–21/11, 16–21/11 e 01–30/10; todas HTTP 401 sem cobertura, datas/estado visual conferidos. Relatório docs/acompanhamento-alunos/horario-periodos-encerrados.md; sem publicação.
- [ ] Confirmar cobertura e mapa reais: depende de sessão aceita no consumidor existente; não alterar autenticação nem apresentar respostas simuladas como reais.

## FU Renovação — preparação — 22/11/2026
- [x] Preparar seis etapas por contrato/unidade, textos, destinos e bloqueios conservadores em planejador puro; sem gravações/agendas/envios reais.
- [x] Exibir régua e status na aba Renovações; 28 testes novos + 10 regressões (142 asserções), navegador autenticado nas três unidades com respostas OS fictícias, desktop/celular sem erros ou overflow.
- [x] Conferir nove grupos conectados por leitura e documentar impedimentos em docs/acompanhamento-alunos/regua-renovacao-preparacao.md; D+1 e disparos reais desligados, sem implantação/publicação.
- [ ] Execução operacional: depende de evidência oficial contrato/renovação/cobertura/telefone e autorização específica para persistência/reserva atômica nas tarefas existentes e conexão ao agendamento; não inferir ausência de renovação. D+1 bloqueado até comprovação OS.

## FU Comercial — grupos Boa Viagem/Madalena — 22/11/2026
- [x] Preparar bloqueio Z-API apenas FU Comercial nas duas unidades e direcionamento Telegram unitário/idempotente no agendamento existente; preservar Setúbal e outras famílias. Configuração default-off não inserida.
- [x] Validar regras novas sem mensagens/alterações reais: 6 testes Deno e tipos aprovados; grupos COMERCIAL conectados nas duas unidades. Documentação em docs/fu-comercial-grupos-preparacao.md.
- [x] Autorização condicionada posterior de 22/11 21:03: implantados sender/digest e proteção Z-API nas duas unidades; notificações Telegram seguem false por falta de botões/confirmador no aviso preparado. Ver auditoria final; sem disparos ou mudança de Setúbal.

## Operação Comercial — cards FU — 22/11/2026
- [x] Organizar FU Comercial, FU Matriculados, FU Coordenador e FU Gerente; manter os três fluxos existentes e consultar somente tarefas técnicas reais via acesso autenticado/RLS da unidade, sem criar registros.
- [x] Validar apenas filtro novo e apresentação: 5 testes; sessão autenticada confirma 68/8/20 pendências do coordenador em Setúbal/Boa Viagem/Madalena, cliques dos quatro cards, computador/celular sem overflow ou erros JS. Leitura indisponível não aparece como zero; sem alterações de servidor/publicação.

## Exportação de indicações — cobertura contratual — 22/11/2026
- [x] Corrigir somente evo-os-formularios: leitura completa após paginação/contagem exata, registros únicos e recontagem verificadas; erros/truncamento/cobertura incerta retornam 503 sem declaração. 31 regressões Deno aprovadas.
- [x] Implantar somente evo-os-formularios e validar endpoint real nas três unidades: HTTP 200, leitura completa, zero vínculos exportáveis no período 23/11/2025–22/11/2026. 150 pendentes intactos (30/43/77), zero evidências novas; 22 regressões de conciliação aprovadas e três proteções instaladas ativas. Orientações em docs/clube-indicacoes/cobertura-contratual.md; sem frontend/financeiro/IDs ABC fictícios.

## Madalena — reativação de formulários — 22/11/2026
- [x] Reativar 45 programações de encerramentos/Relatório Diário pausadas em 12/11 e remover pausa de novas respostas aos grupos; releitura confirma 30 encerramentos de turno, 5 gerenciais e 10 relatórios. Preservadas 170 grades antigas inativas, cancelamento já ativo e filas históricas.
- [x] Nove links existentes abrem na prévia e no domínio publicado, sem inativo/404/erro JS; zero submissões ou notificações de teste. Sem alteração/publicação de interface.
- [ ] Validar gravação/entrega integral após reativação: aguarda próxima resposta legítima; não inserir resposta fictícia nem enviar notificações reais como teste.

## Gestão de Alunos — desempenho — 22/11/2026
- [x] Diagnosticar cache ausente fora da montagem e consultas antigas mantidas ao trocar aba; logs existentes confirmam HTTP 200 sem duração mensurável.
- [x] Implementar cache de 60s em memória por usuário/unidade/aba/filtros/cursor, deduplicação/cancelamento, leitura apenas ativa e paginação progressiva por cursor do mapa; Atualizar ignora cache.
- [x] Validar mudanças novas: 5 testes/23 asserções, navegador com transporte fictício (800ms) mostra primeira exibição 1,618s e retorno 0,074s, sem nova consulta; navegação durante leitura e separação de unidade verificadas, zero erros JS, compilação OK. Sem publicação ou consultas reais.
- [ ] Medir antes/depois real: sessão disponível não contém session_id; logs existentes não têm duração por pedido. Não contornar autenticação nem apresentar tempos controlados como desempenho EVO OS.

## Gestão de Alunos — três unidades — 22/11/2026
- [x] Ampliar apenas o escopo API Key para os três pares oficiais, preservando permissões servidor, página, cinco seletores e mapa de calor.
- [x] Validar escopo novo: 7 testes/66 asserções; navegador nas três unidades confirma cinco seletores, filtros reiniciados e registros separados com transporte fictício, zero consultas OS e erros JS. Consumidor existente implantado, compilação OK; interface não publicada.
- [ ] Conferir dados reais de Boa Viagem/Madalena: depende de sessão válida com session_id; não contornar a autenticação.

## Gestão Operacional — plano de homologação da unificação — 22/11/2026
- [x] Preparar plano com barreira de isolamento hospedado, matriz de persistência/arquivos/recorrência/formulários/lote/integrações/permissões, critérios de aprovação e reversão; nenhuma execução ou criação de ambiente autorizada.
- [ ] Executar homologação hospedada: bloqueada por isolamento completo, sessões por perfil e destinos de teste não comprovados; depende de revisão explícita de escopo. Preservar páginas e acessos antigos, sem ampliar laboratório ou publicar.

## Acompanhamento — conclusão e rota definitiva — 22/11/2026 19:06 UTC
- [x] Verificar a sessão disponível sem consultar alunos: token injetado não contém session_id; não mintar/contornar autenticação.
- [x] Corrigir a rota antiga com redirecionamento sem DEV, reutilizar a página com cinco abas e navegação definitiva /acompanhamento-alunos na prévia.
- [x] Preparar liberação de Boa Viagem/Madalena pelo catálogo existente e registrar requisitos em docs/acompanhamento-alunos/conclusao-rota-definitiva.md; bloqueio Setúbal vigente preservado.
- [x] Verificar redirecionamento e cinco abas com sessão injetada, desktop/celular sem overflow, bloqueando transporte OS; compilação OK. Sem repetir testes de autenticação ou publicar.
- [ ] Confirmar resposta real em Setúbal: aguarda sessão válida do navegador do usuário, pois a sessão disponível ao agente não contém session_id. Boa Viagem/Madalena aguardam aprovação OS e autorização de ampliação do escopo CRM.

## Acompanhamento — API Key candidata — 22/11/2026
- [x] Preparar autenticação exclusivamente servidor com EVO_OS_API_KEY, contrato v2, cinco seletores e Setúbal; preservar ES256 para reversão e bloquear nova ativação por padrão.
- [x] Validar cabeçalhos, identidade, conta ativa, sessão, unidade e bloqueios: 17 testes/97 asserções locais aprovados, incluindo consumidor completo com transporte fictício; compilação automática OK. Configuração/limites em docs/acompanhamento-alunos/api-key-candidata.md. Zero consultas reais, alterações de Secrets, implantação ou publicação.
- [ ] Implantação e teste conectado: aguardam autorização posterior e credencial pelo canal seguro; nenhuma ativação/publicação nesta etapa.

## Acompanhamento — cinco seletores diretos v2 — 22/11/2026
- [x] Conectar as cinco abas existentes ao consumidor servidor e normalizar contrato OS 190f106a, filtros/paginação e disponibilidade, sem reconstruir OAuth v1/ES256/permissões.
- [x] 10 testes novos/57 asserções, Deno check, compilação automática e Chromium com sessão legítima/respostas sintéticas em Setúbal aprovados; desktop/celular, filtros e paginação. Zero consultas OS reais, conexão/E0 desligados, sem publicação/implantação. Relatório docs/acompanhamento-alunos/cinco-abas-diretas-v2.md.
- [x] Implantar exclusivamente acompanhamento-oauth com os cinco seletores mediante autorização de 22/11/2026 17:38 UTC; implantação aceita e GET hospedado retorna 405, sem leitura. Nenhuma alteração visual, SQL, credencial, flag ou E0.
- [ ] Autenticação operacional: bloqueada pela falta de acesso seguro à comparação da chave/kid/issuer/audience configurados com o cadastro privado OS. Ferramentas CRM listam apenas nomes de secrets; snapshot OS não inclui registros. Não há ação de diagnóstico sem leitura no consumidor atual. Não comprovada a aceitação ES256 operacional; nenhum teste local aprovado repetido.
- [ ] Teste conectado: após verificação segura da autenticação, exige autorização específica de liberação/consulta nos dois lados; conexão preservada sem habilitação nesta etapa.

## Gestão Operacional — comandos originais em teste — 22/11/2026
- [x] Reutilizar interfaces/callbacks originais em Comandos na página de teste, sem ampliar laboratório; persistência recusada pelo cliente herdado, sem tabelas, funções ou integrações novas.
- [x] Corrigir Ver respostas: leitura paginada por usuário/formulário/unidade autorizada; originais preservados, gravações/integrações/storage bloqueados no contexto de teste.
- [x] 11 testes novos/21 asserções; navegador admin com registros sintéticos verifica criar/editar/concluir recusados, respostas lidas e construtor sem serviço externo; zero tentativas de escrita operacional e erros JS na rodada final, compilação OK. Relatório docs/gestao-operacional/unificacao-comandos-originais.md.
- [ ] Homologar persistência/comandos, arquivos, recorrência, integrações e perfis reais: bloqueado por ausência de contexto hospedado isolado/sessões autorizadas; não criar ambientes adicionais. Navegação antiga somente pode ser eliminada depois dessa homologação e aprovação. Sem publicação.

## API direta v2 — unidades assinadas — 22/11/2026
- [x] Incluir `unit_ids` derivadas das permissões CRM com catálogo oficial por UUID e sujeito estável autenticado; preservar ES256, OAuth v1, E2/E5 e bloqueios.
- [x] 25 testes/97 asserções aprovados; verificador oficial OS aceita assinatura sintética E2/E5 e rejeita adulteração, Deno check aprovado; endpoint alcançável com HTTP 400 sem token/dados reais.
- [ ] Teste real entre servidores: exige implantação autorizada da correção, confirmação da pública/kid/iss/aud no OS e liberação controlada; Secrets existem mas valores/correspondência não foram verificados. Sem implantação/publicação/ativação nesta etapa.

## API direta v2 — cadastro manual ES256 — 22/11/2026
- [x] Substituir saída privada do gerador por procedimento local Mac: memória → clipboard → formulário seguro; somente pública/kid/RFC 7638 retornam. Nenhuma geração operacional executada.
- [x] Preparar instruções de cadastro e testes sintéticos direcionados reutilizando o assinante existente; sem alteração em funções, produção ou Secrets nesta etapa.
- [ ] Cadastro operacional e homologação real: dependem da geração no Mac do responsável, inserção manual da privada/kid, cadastro público OS, vínculos oficiais e aprovação posterior de implantação/ativação. Integração desligada e E0 bloqueado.

## Callback OAuth — pacote mínimo candidato — 22/11/2026 12:54 UTC
- [x] Identificar artefatos JS/CSS publicados por SHA-256; fonte/commit exato continuam não comprovados pelas ferramentas disponíveis, sem presumir equivalência com origin/_agent-publish.
- [x] Reutilizar patch mínimo, corrigir marcador de fim de arquivo e aplicar sem rejeições sobre referência local em /tmp; somente App.tsx (+2 linhas) e EvoOsOAuthCallback.tsx (byte a byte idêntico), sem modificar aplicação atual.
- [x] Nove cenários restritos + recarga no harness isolado: direto, sessão ausente, duplicatas/state/code/error, code+error, campos ausentes e rota inexistente; zero rede real/invocações/erros. Testes sintéticos não homologam pacote integral nem OAuth real; 26 testes anteriores não repetidos.
- [ ] Comprovar correspondência da fonte com a implantação atual e validar pacote integral sobre essa base: bloqueio de publicação mínima; candidato não é estado publicável do projeto e nenhuma aprovação de publicação solicitada.

## Callback OAuth — diagnóstico restrito — 22/11/2026 12:50 UTC
- [x] Domínio conectado e HTTP 200; aplicativo publicado exibe 404 e não contém o callback. Prévia reconhece rota, recarga, limpeza de query e retorno ao login; rota inexistente mantém 404, sem erros JS ou chamadas OAuth.
- [x] Inventariar diferenças contra referência local de publicação e preparar patch mínimo documental, sem modificar código funcional, produção, cadastro, concessões ou E0; 26 testes anteriores não repetidos.
- [ ] Disponibilizar callback no domínio oficial: aguarda aprovação de pacote de publicação; publicação normal captura o projeto inteiro, não permite selecionar apenas a rota. Referência local não certifica SHA exato da implantação atual.

## Acompanhamento — contrato OAuth v1.0 oficial — 22/11/2026 12:38 UTC
- [x] Snapshot OS v1.0 e descoberta auditados; callback publicado mostra 404 apesar do HTTP 200. Cliente não registrado.
- [x] Protocolo reutilizado e função acompanhamento-oauth hospedados; migração 0069 aplicada e chave exclusiva protegida. Cinco tabelas vazias/default-off, sem vínculos automáticos.
- [x] Consumidor exclusivo de Aniversariantes/agregados parciais de Frequência implementado; E0/demais leitores bloqueados, 26 testes locais/59 asserções aprovados. HTTP hospedado confirma 401 sem sessão persistida; concessão real não testada.
- [x] Resultados e limites em docs/acompanhamento-alunos/oauth/oficial-v1-resultados.md; frontend/adapter não publicados/ativados. Cadastro automático continua candidato local.
- [ ] Homologar callback/concessão/leitura: exige publicação autorizada do retorno, cadastro/administração OS/CRM, pares oficiais usuário/unidade e sessão legítima com session_id; metadados de Frequência e revogação OS permanecem pendentes.

## Acompanhamento — retorno OAuth — 22/11/2026
- [x] Retorno https://ironclub-app.com/oauth/evo-os/callback reservado na prévia; candidato servidor/SQL fora da implantação, state único/PKCE/sessão/cifra preparados; relay desativado.
- [x] Cadastro automático candidato e contrato docs/acompanhamento-alunos/oauth/contrato-retorno.md preparados; cliente não registrado, consentimento financeiro recusado.
- [x] 19 testes novos locais aprovados/44 asserções, lint e compilação OK; navegador verificou retorno inativo/query removida/navegação/celular, sem concessão real.
- [ ] Homologação hospedada: depende de configuração mínima do OS, vínculos oficiais, armazenamento/segredo exclusivo e liberação específica do candidato servidor; nenhuma mudança de produção autorizada por esta preparação.

## Acompanhamento — composição pendente — 22/11/2026 12:14 UTC
- [x] Entregar configuração indispensável no EVO OS para cliente/consentimento/catálogo, conforme confirmação de 12:16 UTC de que não estão homologados; docs/acompanhamento-alunos/composicao-e-oauth-pendencias.md, sem tokens/chaves compartilhados.
- [x] Núcleo puro E1/E3 e whitelist E4 implementados com unidade/período/foto estável, sem ativação remota ou mudanças nos leitores originais. Composição final E2/E5/envelopes das nove abas depende dos bloqueios abaixo.
- [x] Conferir evidências disponíveis de OAuth/vínculos; usuário confirmou ausência de homologação, código de consentimento OS usa texto Financeiro e CRM não possui armazenamento específico localizado; nenhuma credencial lida ou cliente registrado.
- [x] Executar somente 26 testes novos/58 asserções: aprovados, lint e compilação OK; 77 anteriores não repetidos. Relatório de resultados/configuração/bloqueios entregue; E0, produção e publicação preservados.
- [ ] Leitura real das nove abas: bloqueada por cliente/consentimento/concessão/catálogo não homologados e ausência de transporte/callback/armazenamento servidor/cursor autorizado; não é permitido contornar ou alterar produção para validar.

## Acompanhamento — retomada sem publicação — 22/11/2026 12:08 UTC
- [x] Auditar OAuth e leitores no snapshot atual do OS; descoberta pública OAuth HTTP 200 com código/refresh/PKCE S256, sem credenciais da cópia, dados de alunos ou alterações hospedadas.
- [x] Completar conversores brutos E2/E5 no adaptador existente; 77 testes locais/198 asserções aprovados e lint OK; E0 e transporte desligados. Resultados em docs/acompanhamento-alunos/adaptador-leitura-v2.md.
- [ ] Homologar OAuth e leitura real das nove abas: bloqueado por cliente/consentimento/concessão OS e catálogo CRM↔OS não homologados; composição integral E1/E3 e whitelist E4 ainda pendentes. Sem simular integração real, alterar produção ou criar ambiente.

## Acompanhamento — validação do contrato anexado — 22/11/2026
- [x] Correções anteriores de catálogo explícito, fuso Recife, cobertura e atualização preservadas; transporte e E0 desligados. Complementação E2/E5 registrada na retomada acima.
- [x] Candidato de delegação preparado sem configurar provedores, credenciais ou produção; testes sintéticos separados de integração real.
- [x] Regressões anteriores (67 testes) preservadas e ampliadas para 77; nove abas já verificadas indisponíveis na etapa anterior, sem nova alegação de leitura real. Relatório atualizado na retomada.

## Acompanhamento — contrato recebido — 21/11/2026
- [x] Adequar preparação ao inventário E1–E5 e validar DTO lógico v2, minimização, limites e cobertura; 49 testes/127 asserções sem rede, lint aprovado, build OK, nove abas/atualização indisponíveis no navegador, zero erros JS; E0 e transporte desligados.
- [x] Entregar resultado em docs/acompanhamento-alunos/adaptador-leitura-v2.md e preservar contrato-os-v2.md; sem mudanças hospedadas/publicação.
- [ ] Ativar leitura real e compor nove abas: depende de OAuth delegado homologado, catálogo CRM↔OS por UUID, helpers OS e payloads sanitizados/completude; tradutores brutos E1–E5, whitelist E4/E5 e autorização por requisição ainda pendentes. E0 exige prova de pureza/filial/data/schema e segue bloqueado.

## Acompanhamento — adaptador de leitura — 21/11/2026
- [x] Preparar limite interno de leitura, normalização e isolamento por usuário/unidade/aba/página, sem presumir o formato remoto ou habilitar E0.
- [x] Conectar nove abas aos estados de leitura, atualização e paginação preparada; 14 testes locais/42 asserções, nove abas/atualização na UI indisponível em três tamanhos, zero erros JS e build OK. Transporte OS ausente; barreira bloqueou cinco chamadas externas da inicialização compartilhada.
- [ ] Reutilizar E1–E5 e autenticação delegada reais: contrato v2.0 recebido; dependências remanescentes detalhadas na seção acima. Não reutilizar chave de indicações nem ativar destino presumido.
- [x] Entregar resultados e limites em docs/acompanhamento-alunos/adaptador-leitura-v2.md; sem gravações, publicação ou ampliação do laboratório operacional. Delegação, cobertura E1–E5 e E0 continuam não homologados; testes em memória não os comprovam.

## Continuidade no projeto atual — 21/11/2026
- [x] Manter CRM 2.0 como identidade oficial; não criar Remix/rascunhos/ambientes nem ampliar laboratório. Orientação anterior de criar cópia retirada.
- [x] Consolidar correções seguras já entregues e separar pendências de homologação real em docs/gestao-operacional/continuidade-projeto-atual.md; sem testes remotos, alterações funcionais ou publicação nesta etapa.
- [ ] Homologação real de comandos, perfis, arquivos e integrações: suspensa por ausência de isolamento comprovado/sessões autorizadas; não bloqueia desenvolvimento seguro no projeto atual e não autoriza criar ambiente.

## CRM 2.0 — identidade oficial — 21/11/2026
- [x] Restauração anterior 7f15b785 preservada; tokens/layout globais, alternância removida e parâmetros sem efeito, regras/serviços intactos.
- [x] 247 testes ativos aprovados; build automático OK; 26 páginas × três tamanhos, login desconectado/menu móvel, zero erros JS/escritas; docs/crm2-identidade-oficial.md. Incorporado na principal sem publicação externa.

## Gestão Operacional — Fase 3 — 21/11/2026
- [x] Prioridade hospedada: inventário/documentação auditados; três rascunhos com banco próprio, mas secrets/serviços reais compartilhados inviabilizam homologação segura. Sem expandir laboratório/criar cópia/publicar; docs/gestao-operacional/ambiente-hospedado-isolamento.md.
- [ ] Comprovar cinco limites e testar originais: homologação suspensa, sem ambiente independente comprovadamente isolado. Criar Remix ou ambiente adicional está fora do escopo por decisão de 21/11/2026; essa pendência não bloqueia correções seguras no projeto atual.
- [x] Continuação local: arquivos binários por ocorrência, campos/validadores técnico/gerencial e lote transacional; 61 testes e duas rodadas de navegador aprovados, zero envios/escritas remotas/erros JS; relatório docs/gestao-operacional/fase3-paridade-complementar.md. Sem publicação.
- [x] Reproduzir e unificar conclusão modal/Kanban somente no laboratório, com recorrência atômica e idempotente; confirmação com alvo explícito.
- [x] Separar evidências/histórico por ocorrência local; consulta por execução existente e contexto geral sem atribuir datas presumidas.
- [x] Validar comandos locais/navegação das três origens e Kanban original com adaptador local; 67 testes, zero erros JS/chamadas proibidas, build OK; relatório docs/gestao-operacional/fase3-resultados.md. Sem publicação.
- [ ] Homologar paridade integral e detalhe com múltiplas execuções: campos/lote/cancelamento/arquivos/FU/equipe e transporte preenchido permanecem não homologados; comandos reais dependem do ambiente seguro abaixo.
- [ ] Homologar autorização/integrações reais: depende de ambiente hospedado isolado e sessões legítimas operacionais; laboratório não comprova permissões reais.

## Acompanhamento de Alunos — 21/11/2026
- [x] Auditar fontes locais e acesso ao EVO OS: snapshot e busca recusados; contrato de indicações existente não cobre acompanhamento.
- [x] Preparar estrutura isolada das nove abas, vinculada ao seletor global, sem dados fictícios, chamadas não contratadas ou gravações.
- [x] Validar nove abas, troca real de BV/Madalena/Setúbal (sessão admin), teclado, desktop/tablet/celular e retorno ao original; 34 testes aprovados, zero erros JS/chamadas OS/ABC, build OK. Relatório docs/acompanhamento-alunos/auditoria-e-lacunas.md; sem publicação.
- [ ] Consumir dados reais/homologar ações e permissões: depende dos contratos oficiais EVO OS (identidades, unidades, campos, indicadores, paginação e autenticação) e persistência de contatos aprovada; não adaptar o OS neste projeto.

## Gestão Operacional — Fase 2 — 21/11/2026
- [x] Correção de compatibilidade: arquivos do engine em public/wasm, carregados por URL somente após montagem no navegador; sem importação de binários WASM no código-fonte.
- [x] Preparar laboratório PostgreSQL local descartável, com dados fictícios e sem adaptador de gravação de produção; consulta e páginas originais preservadas.
- [x] Validar ciclo local completo, checklist independente, evidência textual, histórico e recorrência manual idempotente; sem chamadas de notificação/automação.
- [x] Auditar cinco unidades/paridade; desktop/tablet/celular, Axe dos estados amostrados sem apontamentos, 87 testes e build OK; zero erros JS/chamadas proibidas na rodada final.
- [x] Entregar docs/gestao-operacional/fase2-homologacao-funcional.md; consulta aprovada continua funcional, sem publicar.
- [ ] Homologar perfis operacionais reais e comandos hospedados: bloqueado por sessões legítimas indisponíveis e ambiente hospedado independente com esquema/políticas/storage/agendas verificados ainda ausente; laboratório não comprova RLS real.
- [ ] Homologar paridade integral: depende de contrato aprovado de conclusão/recorrência e evidências por ocorrência, além de mapeamentos oficiais de Aflitos/Santa Cruz; grupos ausentes descritos no relatório.

## CRM 2.0 — conclusão das pendências — 21/11/2026
- [x] Auditar relatório e capturar 26 páginas: contraste sem apontamentos; nomes acessíveis, campos de data e rolagem com teclado ainda pendentes.
- [x] Logomarca oficial substituída e identidade global aprovada/incorporada; preservadas melhorias de foco e responsividade. O modo original foi aposentado conforme aprovação posterior; ver docs/crm2-identidade-oficial.md.
- [ ] Revisão semântica dos controles/estados ainda não exercitados: não declarada integralmente homologada pelo scan amostrado; somente apresentação, sem operações remotas.
- [ ] Validar modais, menus, filtros e estados sem gravações; executar regressões e entregar relatório final sem publicação.

## Escala — isolamento pelo seletor global — 21/11/2026
- [x] Diagnosticar filtro local “Todas”, leituras sem unidade e corridas; RLS atual já restringe pelas unidades autorizadas e preserva acesso admin.
- [x] Corrigir consultas, exportação, formulários e importações para a unidade global; descartar retornos antigos; troca permanece em /escala; sem alteração de registros/permissões.
- [x] Validar sessão admin: Boa Viagem 31/Madalena 66/Setúbal 0, URL e resposta atrasada, zero escritas/erros; 26 testes aprovados e build OK. RLS auditada e testada localmente; perfil limitado hospedado não homologado. Relatório docs/escala-isolamento-unidade.md; sem publicação.

## Gestão Operacional unificada — 21/11/2026
- [x] Auditar /tarefas e /operacional: componentes, fontes, relações, permissões instaladas, automações e consumidores; diagnóstico e plano preparados antes da implementação, sem mutações ou disparos.
- [x] Plano aprovado; preparada rota de teste de consulta em CRM 2.0 com Hoje, Tarefas, Cronograma, Rotinas e Relatórios, preservando páginas originais e bloqueando mutações.
- [x] Validar consulta: 46 testes, sessão admin real, cinco abas desktop/tablet/celular, três unidades, detalhes, relatórios e falha 503 recuperável; zero escritas/erros JS, build OK; relatório docs/gestao-operacional/validacao-versao-isolada.md.
- [ ] Homologação de perfis limitados e comandos: depende de sessões reais autorizadas e banco de teste comprovadamente isolado para gravações; versão entregue somente consulta, sem publicar ou substituir rotas.

## Visual CRM 2.0 — 21/11/2026
- [x] Revisão final 18:53: 26 páginas × dois visuais × três tamanhos; corrigidos cabeçalhos móveis, funil e contraste; 179 testes aprovados, zero escritas/erros nas rodadas concluídas; relatório docs/crm2-revisao-final.md; sem publicar.
- [x] Aprovação visual e troca de logo concluídas em etapas posteriores; CRM 2.0 oficial incorporado, imagens decodificadas sem falhas e Axe sem violações no conteúdo amostrado. Homologação exaustiva de modais/estados continua pendente, sem bloquear identidade aprovada.
- [x] Tema isolado por sessão, entrada /design-system-teste, ?visual=crm2 e retorno ao original; componentes reaproveitados sem alterações de dados/regras.
- [x] Tokens, fonte local, densidade e hierarquia globais; preservados dashboards descontinuados e funções existentes.
- [x] 26 caminhos × 390px/768px/desktop sem overflow; sessão admin real, navegação/menu/janela/retorno, zero escritas/erros; 179 testes ativos aprovados, compilação OK; relatório docs/crm2-validacao.md; sem publicar.
- [x] Aprovação visual final recebida e incorporação como padrão concluída; sem autorização de publicação externa. Registros anteriores de tema isolado são históricos, não instruções atuais.

## Clube de Indicações — 21/11/2026
- [x] Pedido 15:40: chave/escopo salvos pelo formulário seguro, configuração validada; implantada apenas evo-os-formularios; 46 testes locais e 11 verificações hospedadas, zero exportados nas três unidades e 150 pendentes intactos. Contrato em docs/clube-indicacoes/conexao-os.md; sem publicar frontend.
- [ ] Conectar consumidor OS: copiar a chave pelo canal seguro para o servidor OS, configurar o endereço existente de evo-os-formularios e homologar consumo no OS; sem credencial de Marketing real disponível no CRM para teste cruzado hospedado.
- [x] Pedido 15:34: sessão injetada é admin; 57 testes aprovados, tela real nas três unidades, falhas locais recuperáveis/mobile, zero mutações comerciais; exportação sem chave/escopo; resultado ainda não apto para publicação.
- [ ] Homologação comercial do Clube: requer sessão comercial real previamente autorizada, sem criação/impersonação/elevação; somente admin disponível em 21/11 15:34 UTC.
- [x] Pedido 15:26: progresso por unidade e evidência humana imutável com usuário/data do servidor; migração aditiva 0068 aplicada, 30 testes aprovados e consultas reais nas três unidades, diálogo/celular verificados sem salvar; 150 pendentes preservados e sem publicação.
- [x] Pedido 15:19: cobertura real 30 Setúbal/43 BV/77 Madalena, zero vínculos e zero IDs ABC; exportação exclusiva preparada na função existente, filtro e confirmação humana; 43 testes e tela real sem salvar/publicar. Relatório em docs/clube-indicacoes/exportacao-confirmada.md.
- [ ] Identidades ABC e consumo OS: dependem de fonte oficial com IDs verificáveis para ambas as pontas e configuração exclusiva de exportação; nunca conciliar por nome.
- [x] Pedido 14:57: contrato oficial fornecido; implementar leitor único autenticado com chave exclusiva EVO_OS_INDICACOES_KEY, destino fixo e escopo validado, reaproveitando a seção comercial.
- [ ] Homologar retorno oficial positivo: EVO_OS_INDICACOES_KEY agora configurada, mas OS retorna 401; depende de corrigir chave exclusiva pelo campo seguro e importar/publicar conferência no EVO OS.
- [x] Revalidar pedido de 14:51 UTC sem retrabalho: OS segue inacessível e secret exclusivo não localizado; ajustar ausência de conferência, confirmar 150 legados, RLS, 19 testes e tela real admin/celular sem mock/publicação.
- [x] Auditar disponibilidade do OS/Marketing: snapshot OS recusado; nenhuma conexão CRM→OS Marketing localizada no código ou nomes de secrets disponíveis.
- [x] Substituir leitura do espelho candidato por apresentação bloqueada, sem chave própria criada nem chamadas/mock; estados, carência explícita e stale >48h/ABC não confirmado.
- [x] Validar tela real admin, filtro local de unidade, busca, computador/celular e 150 legados; 19 testes e RLS real consultada. Nenhuma gravação/publicação.
- [x] Preparar candidato do retorno autenticado na função existente, histórico imutável e falhas centrais, sem alterar cobranças; SQL ainda não aplicado.
- [x] Renomear página e mostrar benefícios somente leitura, busca e sincronização por unidade na prévia.
- [x] Testar regras, isolamento e página: 37 testes, sessão real sem gravações e retorno fictício; sem publicação.
- [x] Adequar ao contrato confirmado pelo usuário às 14:57; snapshot OS continua inacessível, sem alegar inspeção do código remoto.
- [x] Cálculo e conferência ABC EVO no EVO OS informados como implementados pelo usuário; não verificados neste workspace.
- [x] Leitor server-to-server habilitado e implantado; validar recusa real 401, unidades não mapeadas e tela admin/celular; candidato push/SQL anterior continua aposentado.

## Aviso de propriedade intelectual — 20/11/2026
- [x] Aviso obrigatório (Boa Viagem e Madalena), aceite registrado no servidor, bloqueio no backend por unidade, painel do administrador geral (só Emanuel), testes na prévia.
- [x] Encerramento coletivo das sessões (uma vez, auditado, sessões antigas sem acesso) e botão no painel; testado só com funcionário fictício.
- [x] Avisos no Telegram ao administrador geral para cada aceite e unidade completa, sem duplicar, com novas tentativas.
- [ ] Publicar, ligar o aviso para todos e encerrar as sessões — ver "Aprovação final" abaixo.

## Preparação final sem publicar — 07/11/2026
- [x] Conclusão de FU com permissões de funcionário real (teste revertido): concluir grava 1, sem duplicar; outra unidade recusada.
- [x] notify-resumo-semanal-crm só aceita a credencial de automação (deploy-19); recusas 401 hospedadas.
- [x] Sequência da publicação conjunta, testes e reversão em docs/fase6-automacoes/publicacao-conjunta-sequencia.md.
- [ ] Rodadas naturais de 07/11 (resumo 08h, rotina 18h) e backup completo — dependem do horário.
- [ ] Publicação conjunta + implantação de send-task-whatsapp — depende de autorização e das rodadas acima.

## Finalização de segurança — 06/11/2026
- [x] Prioridade atual: proposta mínima da dupla registrada em docs/fase6-automacoes/tarefas-rotinas-proposta.md; OPS já recebe ID, rotina não. Preservar permissões por operação dos cinco perfis; não impor vínculo novo nem escolher primeiro nome. Sem testes, dados, frontend, banco, segredos, envios ou implantação; três candidatos não reavaliados.
- [ ] Desbloquear dupla: recuperar detalhamento existente dos vínculos ambíguos e comprovar identidade única/permissões; rotina indistinguível exige autorização separada para transmitir ID no consumidor, fora do escopo atual.
- [x] Próximas três funções: reutilizados mapeamento e três testes isolados de package/ (3 aprovados, rede fictícia). Nenhuma implantada; consumidores externos/credenciais não confirmados bloqueiam notify-resumo-semanal-pergunta, send-formulario-lembretes e retry-anamneses-pendentes. Agenda do retry permanece inativa; 13 anteriores intactas. Registro em proximas-tres-resultado.md.
- [ ] Liberar as três próximas funções — depende de confirmar consumidores externos e suas credenciais; configuração conhecida do cron inativo do retry é compatível, mas não comprova outros consumidores. Não reativar agenda.
- [x] Funções 12/13: anamnese e encerramento implantadas individualmente após testes isolados; duas regressões e quatro recusas hospedadas 401, sem chamadas autorizadas/mensagens. Fontes/SHA e pendências em deploy-12/resultado.md e deploy-13/resultado.md; demais funções/banco/segredos/frontend/publicação intactos.
- [x] Continuação autorizada: nove candidatas avaliadas somente pelos levantamentos; nenhuma adicional elegível para implantação/desativação. Bloqueios por função em docs/fase6-automacoes/finalizacao-09-pendentes.md; teste fictício existente do formulário aprovado, sem chamadas hospedadas ou frontend/dados/segredos/publicação.
- [x] Implantar individualmente send-cronograma-messages, presenca-experimental-telegram e compatibilização de daily-crm-backup; três testes fictícios e seis recusas 401/403; fontes/hashes preservados, oito anteriores não reimplantadas.
- [ ] Duas críticas do app restantes: ops-notify-task e send-task-whatsapp dependem de vínculo/identidade dos destinatários e resolução de rotina sem ID; anamnese e encerramento concluídas, uso natural ainda pendente.
- [x] Avaliar quatro candidatas à desativação: nenhuma removida, ausência de consumidores externos não confirmada.
- [ ] notify-rotinas-diarias: confirmar consumidor externo do literal antes de retirar autorização fixa; candidato sem senha já preparado, versão ativa não alterada.
- [x] Verificar evidência natural: cronograma pós-deploy concluiu sem atividades; backup de hoje sem arquivos apesar de submissão SQL, sem chamadas autorizadas.
- [ ] Confirmar próximo backup natural (07/11 02:00 Recife), presença pós-deploy, login comum e demais automações essenciais; sem disparos manuais.
- [x] Comparar frontend com base publicada mais pacote aprovado: apenas dois gerados diferem; 11/11 artefatos intactos, zero alterações nesta etapa, Enviado/FC-2A.1 fora do pacote, não publicado.

## Encerramento notify-task-deadlines e preparação Recepção — 05/11/2026
- [x] Confirmar exclusão da conta técnica: consulta somente leitura em auth.users retornou zero contas para o endereço autorizado; nenhuma conta recriada ou usuário real alterado.
- [x] Registrar resultado e limites em docs/fase6-automacoes/encerramento-primeira-correcao.md; reutilizar evidências anteriores, sem nova chamada à função.
- [ ] Comprovar recusa da sessão/token antigo — bloqueado porque o artefato da sessão técnica não está mais disponível neste ambiente; exclusão não comprova invalidação imediata de JWT em todos os consumidores.
- [x] Conferir candidato send-confirmacao-recepcao contra fonte local preservada: apenas import/helper de autenticação mudam; 46 testes existentes reutilizados, sem reexecução.
- [ ] Autorizar implantação isolada de send-confirmacao-recepcao — exige confirmação dos consumidores externos e aceitação explícita da reversão por fonte local não comprovadamente idêntica à hospedada. Nenhuma implantação nesta etapa.

## Preparação final frontend — 05/11/2026
- [x] Paginar sete loaders de indicadores sem alterar cálculos; seis regressões novas aprovadas (2.501 registros, falha de página, corte e escopo). Os 79 testes anteriores não foram repetidos.
- [x] Extrair patches aprovados contra origin/_agent-publish em docs/frontend-package; aplicação local sem conflitos, excluindo funções/migrações/permissões e outras frentes.
- [x] Verificar prévia: drafts.create é suportado, porém parte do projeto inteiro; nenhum rascunho criado. Deve receber candidato isolado e confirmar banco de teste próprio antes de qualquer homologação.
- [ ] Homologação final da prévia: rascunho “Homologação frontend Fases 2–4” criado em 05/11 09:50 UTC; banco de teste ainda em preparação. Trabalho delegado ao rascunho: montar exclusivamente oito patches/três adições sobre baseline publicado, comprovar isolamento de dados/automações antes de fixtures e homologar cinco perfis/duas unidades/celular/totais. Interromper se houver fallback para produção ou isolamento não comprovado; nenhuma homologação aprovada até resultado do rascunho. Não publicar/aceitar nem alterar funções/migrations/permissões/segredos/agendas; Enviado/FC-2A.1 bloqueados.

## Homologação frontend Fases 2–4 — 05/11/2026
- [ ] Liberação final: consulta às superfícies hospedadas confirmou apenas o projeto principal, sem rascunho isolado disponível. Homologação hospedada não executada nem simulada; requer ambiente com base de teste isolada, cinco perfis e duas unidades fictícias. Não repetir os 79 testes aprovados. Totais de períodos extensos e pacote por trechos exclusivamente aprovados continuam pendentes; não publicar ou liberar Enviado/FC-2A.1.
- [x] Homologação final: remover somente a chamada de geração no carregamento do Dashboard; reprodução anterior mostrou 10 chamadas, após correção nenhuma chamada de função no carregamento/períodos. 78 regressões existentes + 1 teste novo aprovados. Cinco perfis, duas unidades, 30 combinações tela/perfil, cinco trocas A→B e cinco navegações móveis concluídas com transporte fictício.
- [x] Persistência fictícia: cinco perfis editaram nome, PATCH validou unidade e linha retornada foi relida após recarga; filtro CRM Últimos 7 dias sobreviveu à recarga. Dashboard: últimos 7 dias, mês atual, mês anterior e personalizado sem invocar funções. Não certifica RLS/auth/persistência hospedados.
- [x] Reutilizar 60 testes existentes; 18 regressões novas de acesso aprovadas (78 total). Chromium com login/transporte fictícios: admin, recepção, comercial, coordenador, gerente e perfil ausente; 30 combinações tela/perfil, CRM preenchido e troca A→B, sem rede de produção.
- [x] Reproduzir perfil ausente montando Executivo/Usuários; corrigir somente os três gates restritos de App.tsx e confirmar mesma reprodução sem montagem privilegiada. Build automático OK.
- [x] Candidatos à publicação: filtros/listas/edição básica CRM–Kanban–LeadDetail, indicadores Executivo/Comissões/Operacional e menu/gates; não dependem das 20 funções preparadas. Enviado/FC-2A.1 permanecem desligados; nenhuma função ou configuração alterada.
- [x] Preparar matriz: CRM/Comissões para cinco perfis; Executivo para admin/coordenador/gerente; Dashboard Operacional e Usuários para admin; testar perfil ausente e unidade não permitida. Contas fictícias existem somente no transporte interceptado, não no auth hospedado.
- [ ] Homologação hospedada de permissões e persistência — requer ambiente isolado com contas dos cinco perfis e duas unidades, sem dados reais; criação de contas/banco não autorizada nesta etapa.
- [ ] Publicação — depende de homologação hospedada do pacote e autorização: publicar o checkout inteiro incluiria outras frentes. Patches isolados em docs/frontend-package; corte de linhas corrigido localmente. Nenhum processo agendado ou função alterado.

## Mapeamento final dos agendamentos — 05/11/2026
- [x] Integrar os 19 endpoints e o backup fora de supabase/functions; 46 testes fictícios aprovados, fontes implantáveis inalteradas, reversão local preservada sem afirmar identidade com versões hospedadas.
- [x] Ler cron.job e emissores SQL sem executar automações; identificar 15 agendas ativas, 1 inativa e 4 emissores por trigger.
- [x] Conferir candidato e executar 10 testes fictícios; documentar incompatibilidade de exports, correções ainda não integradas e mapa em docs/fase6-automacoes/mapeamento-final.md.
- [ ] Implantação/rotação — bloqueadas por autorização específica, versão hospedada para reversão, credencial literal do retry comercial e consumidores externos não confirmados; backup e resumo aposentado compatibilizados no pacote local.

## Fase 2 — filtros, cadastros e persistência
- [x] Investigar CRM/Kanban/detalhe e reproduzir filtros/busca/zero-row/concorrência com dados fictícios; não alegar cobertura exaustiva.
- [x] Corrigir somente falhas reproduzidas; 27 Bun e fluxo Chromium de filtros/cadastro/arquivamento/recarga aprovados, unidade escopada.
- [x] Entregar relatório em docs/fase2-filtros-persistencia.md; sem migrações/RLS/publicação/dados reais, preservando Fase 1 e áreas excluídas. Persistência/perfis reais e caminhos não reproduzidos permanecem não certificados.

## Fase 1F — implantação controlada
- [x] Export atual concluído e disponível conforme confirmação do usuário em 04/11 16:03 UTC; arquivo não inspecionado.
- [ ] Validar recuperação do export em destino isolado — não executado; usuário aceitou risco residual em 04/11 16:02 UTC, mantendo export disponível como condição obrigatória.
- [x] Reconfirmar quatro definições SQL originais e ACLs preservadas localmente; candidatos servidor bloqueiam por padrão sem lista autorizada.
- [x] Consolidar checklist final: arquivos/endpoints, bloqueio servidor candidato, recuperação, ordem, verificações e interrupções; implantação segue bloqueada.
- [x] Documentar limites de verificação do backup e alternativa isolada de recuperação — snapshot não verificável pelas ferramentas; export/destino dependem do usuário.
- [x] Preparar bloqueio servidor default-off e lista explícita de contas de teste, além de JWT/papel/unidade; 16 testes novos + 5 regressões Deno e 3 Bun aprovados, sem produção.
- [x] Revisar plano final com impacto Telegram e reversão; nenhuma execução em produção autorizada pela aprovação de escopo.
- [x] Ler autorização, consultar definições/ACLs e trigger instalados, preservar snapshot e conferir flag desligada (3 testes aprovados).
- [x] Registrar backup informado pelo usuário: 04/11/2026 04:49:58 UTC; recuperabilidade não ensaiada.
- [x] Aplicar somente seis funções aprovadas (0047) e implantar dois endpoints default-off — export confirmado pelo usuário, originais/ACLs revalidados.
- [x] Validar transporte hospedado sem escrita: 401 sem JWT válido e 403 com sessão válida nos dois endpoints; estrutura/ACLs/trigger preservados, logs sem erro observado; 24 testes locais passaram. Autorização SQL hospedada com fixture permanece fora da liberação.
- [ ] Preparar/publicar liberação restrita — depende de usuários autorizados e nova autorização específica; interface permanece desligada.

## Fase 1E — preparação isolada, sem produção
- [x] Incluir moderator exclusivamente em confirmações Recepção com unidade, preservando demais permissões; candidatos CRM/Telegram corrigem vínculo direto em serviço sem modificar helper/RLS.
- [x] Preparar ativação padrão desligada compatível com produção e lista explícita de usuários de teste.
- [x] Restaurar estrutura pública real sem registros pessoais; testar SQL, JWT assinado, interface com transporte local, concorrência, persistência e regressões. Auth hospedado/PostgREST completos e dispositivos reais permanecem não certificados.
- [x] Entregar arquivos, candidatos, matriz, evidências, riscos, planos de publicação e reversão no relatório da Fase 1E.
- [ ] Implantação/publicação: proibida até aprovação explícita; nova preparação pode exigir homologação do transporte hospedado e liberação dos usuários de teste.

## Auditoria de abertura, confirmação e indicadores FU — 04/11/2026
- [x] Fase 1D: aviso comercial corrigido, SQL/endpoints candidatos fora da implantação, Enviado CRM com ativação somente desenvolvimento inativa, 90 Bun + 93 Deno, 70 verificações SQL e quatro ensaios navegador aprovados. Lint direcionado sem erros (um aviso legado Fast Refresh), tipagem candidata Deno e build automático OK. Nenhuma produção alterada.
- [ ] Fase 1D implantação: depende de aprovação posterior; Fase 1E autorizou moderator em candidatos isolados, mas produção permanece intacta; validar transporte hospedado antes de liberar usuários de teste.
- [x] Fase 1C: 147 testes (84 Bun + 63 Deno), 33 verificações SQL isoladas e três ensaios de navegador aprovados; metadados atuais consultados somente leitura; relatório entregue com lint global reprovado e lacuna comercial reproduzida. Sem código funcional, implantação, publicação ou escrita de produção.
- [x] Implementação isolada das propostas autorizada na Fase 1D; Zod/lint relevante resolvidos, concorrência SQL CRM × Telegram e handler local aprovados. Implantação e fixture completo seguem pendentes na Fase 1D.
- [x] Fase 1B: contato vinculado à identidade, confirmação comercial com atualização condicional/releitura, Operação lendo tarefas persistidas, detalhe por ID e falhas visuais Telegram contidas; 84 Bun + 31 Deno aprovados e novos ensaios Chromium com transporte fictício.
- [ ] Homologar Fase 1B em versão real e implantar/publicar somente após aprovação. Confirmação web das tarefas internas e transação comercial+histórico exigem proposta separada; permissões reais por perfil e concorrência SQL não certificadas nesta fase.
- [x] Auditar tela, confirmação, Telegram, permissões e consultas somente leitura; reproduzir contato anterior em Técnico/Gerência, telefone inválido e sucesso falso comercial com transporte fictício; 47 testes existentes aprovados. Concorrência SQL e dispositivos reais não homologados.
- [x] Entregar diagnóstico com matriz, causas comprovadas, limitações e propostas; nenhum arquivo funcional ou registro real alterado.
- [x] Aplicar correções de código autorizadas na Fase 1B; preservadas regras, históricos, grupos, permissões e FC-2A.1. Limitações e proposta complementar no relatório.

## Cancelamento — remoção da pergunta de autorização de contato
- [x] Remover perguntas e linhas de autorização, preservando histórico e preferências; 3 testes Deno, 72 Bun e fluxo de 14 etapas com envio interceptado aprovados.
- [ ] Implantar função e publicar após nova aprovação; pedido anterior não executado. Nenhum dado real ou grupo alterado.

## Auditoria real de todos os follow-ups — 03/11/2026
- [x] Conferir agendadores, gatilhos, execução HTTP, tarefas e logs por etapa/unidade, sem chamadas que enviem ou alterem dados.
- [x] Reexecutar simulações isoladas: 56 Deno + 11 Bun aprovados; distinguir produção, testes, confirmação e conclusão.
- [x] Entregar matriz, falhas e propostas; HTTP 400 comercial (triggered_at) e Recepção (time), Comercial Aflitos desconectado e coordenadores sem vínculo; nenhuma correção adicional.
- [ ] Corrigir pedidos cron comercial/Recepção e decidir tratamento da fila vencida — depende de aprovação específica, não autoriza reenvios.
- [ ] Confirmar próximo ciclo automático gerencial pós-correção — depende de 04/11 às 08:00 Recife; não antecipar nem enviar testes.

## Correção gerencial aprovada — 03/11/2026
- [x] Desativar somente o emissor legado G+7/G+30, preservando históricos, agendador e demais rotinas.
- [x] Testar avisos individuais, isolamento de falhas, autorização, idempotência e confirmação independente: 24 Deno, 11 Bun e 3 suítes SQL isoladas aprovados.
- [x] Implantar somente notify-resumo-gestao-operacional; diagnóstico autorizado por cron em dry_run retornou 200 e resumo_gerencial_legado_desativado, sem envios/gravações.
- [x] Entregar evidências e limitações: agendador 08:00 preservado; próximo ciclo automático ainda não ocorreu e não foi antecipado.

## FC-2A.1 — interrompida pelo usuário; fora da publicação
- [ ] Apresentar opções reais de usuários EVO OPS por unidade; nenhuma vinculação automática.
- [ ] Completar endpoint autenticado e operações atômicas candidatas, apenas em ambiente isolado.
- [ ] Integrar e testar os 17 escritores, Telegram/REAG e recuperação sem rede real.
- [ ] Ampliar testes dos triggers inversos, RLS, escopo, concorrência e idempotência.
- [ ] Preparar indicadores de ciclos preservando os 13 campos e histórico inconclusivo.
- [ ] Entregar homologação, bloqueios e proposta gradual; nenhuma produção/piloto/mensagem autorizada.

## FC-2A.1 — diagnóstico e proposta, sem implementação
- [x] Mapear caminhos de escrita, consumidores, permissões e 19 triggers instalados; identificar diferença entre REAG real ao lead e aviso à recepção descrito.
- [x] Entregar relatório técnico e plano de schema, compatibilidade, implantação, rollback e testes, sem código/migração/implantação.
- [x] Preparar candidato aditivo e dispatcher inativo com inventário de 17 fronteiras de escrita; 29 testes bloqueiam piloto incompleto. Chamadores ainda não conectados, sem ativação.
- [x] Identificar EVO OPS como canal; aviso idempotente ensaiado com conta sintética, sem alterar REAG. Destinatário real não vinculado nas unidades.
- [x] Ensaiar os 19 triggers instalados com rede inerte: 45 asserções SQL/concorrência e 58 regressões do resumo passaram; evidências preservadas.
- [ ] Vincular responsável real da recepção — depende de escolha/vínculo de usuário autorizado por unidade; não inventar destino.
- [ ] Conectar e homologar todos os chamadores + análises de novos ciclos — depende de preparação complementar do endpoint autenticado/criação-edição e resolução dos comportamentos legados descritos no relatório; não autoriza piloto.
- [x] Apresentar resultados parciais e bloqueios; migração produção/piloto/mensagens continuam proibidos e exigem aprovação específica posterior, sem backfill ou FC-2B.

## Falha de tempo excedido na página Telegram
- [x] Limitar chamadas externas sem repetir envios e tratar falhas de carregamento na tela.
- [x] Quatro testes passaram; página autenticada permanece visível sob 504 simulado e conexão real confirmou Conectado sem erros; implantados health/admin/send.

## FC-2A — experimentais operacionais somente analíticos
- [x] Validar fontes e ciclos; false histórico é padrão, falta conclusiva exige resposta por slot e ambiguidades ficam em revisão.
- [x] Adicionar objeto operacional independente com contagens, revisão, pendências e taxa conservadora; preservar os 13 campos antigos.
- [x] Executar 58 testes e SQL independente de outubro/novembro, analisar os 71 pendentes antigos, implantar somente resumo e entregar relatório; 13 campos idênticos, taxa indisponível por revisão.

## FC-1 — segurança e clareza do resumo comercial
- [x] Proteger motivos livres somente na resposta e preservar todos os cálculos existentes.
- [x] Validar marco técnico e fechamentos explícitos; adicionar metadados/indicador separado, sem mudanças de dados.
- [x] Testar e comparar outubro/novembro antes/depois com SQL independente; implantar somente a função e entregar relatório (28 testes únicos, 12 requisições reais; campos antigos idênticos).
- [ ] Aplicar máximo de 366 dias — depende de confirmação dos períodos dos consumidores externos e aprovação de eventual impacto; comportamento atual preservado.

## Auditoria de consistência do funil comercial — somente leitura
- [x] Conciliar outubro e novembro entre função publicada e consultas independentes; auditar histórico, unidades, origens, datas e segurança (200/400/401 reais; 12 testes existentes; sem escrita em dados).
- [x] Entregar diagnóstico, evidências, limitações e correções recomendadas, sem implementar alterações; relatório de 02/11/2026 salvo em Files.

## Datas de conversão/perda e resumo comercial
- [x] Adicionar trigger independente sem backfill e exigir motivo de perda na lista atual.
- [x] Implementar funil-comercial-resumo com token existente e somente agregados; testar e implantar (12 testes + SQL isolado; endpoint real 200/400/401).

## FU Fase 2.2B — preparação da transição pós-matrícula
- [x] Inventariar legados e matriz de substituição sem mudar Operação ou mensagens.
- [x] Implementar configuração de serviço por unidade/família e homologação obrigatória, inicialmente em observação.
- [x] Integrar decisão por ciclo e histórico, preservando conversão comercial e registros anteriores.
- [x] Testar LEGADO/OBSERVAÇÃO e NOVO isolado, regressões sem envios reais; entregar relatório com limites.
- [ ] Ativar NOVO — depende de homologação e aprovação explícita; fora desta etapa.

## FU Fase 2.2A — controle de contatos em observação
- [x] Diagnosticar evidências e identidade existentes; preservar segurança e fluxos legados.
- [x] Implementar elegibilidade, reserva atômica e histórico central mínimo, com configuração por fluxo/unidade inicialmente em observação.
- [x] Integrar contatos automáticos e confirmações manuais/presenciais sem contar avisos internos.
- [x] Validar intervalos, concorrência, histórico e regressões sem envios reais; implantar observação e entregar relatório.
- [ ] Ativar bloqueios efetivos — depende de aprovação após análise da observação; fora da ativação desta etapa.

## FU Fase 2.1 — P01 e P02
- [x] Restringir os três endpoints por identidade, perfil e unidade, preservando chamadas legítimas do agendador.
- [x] Registrar REAG por experimental antes do envio, com reserva atômica, estado rastreável e bloqueio de tentativas ambíguas.
- [x] Validar segurança, banco e regressões isoladas sem mensagens reais; aplicar correções e entregar relatório (86 testes + ensaio SQL).

## FU Matriculados — boas-vindas Comercial
- [x] Reutilizar matrícula, tarefas e Telegram existentes com geração única e sem retroativos/renovações.
- [x] Avisar Comercial por unidade e confirmar envio manual com autorização, histórico e edição original.
- [x] Validar geração, destino, idempotência e callbacks sem disparos de teste à produção: banco isolado, 23 Deno, 17 Bun, página autenticada e automação instalada em modo sem envio.
- [ ] Homologar Abrir/Enviado no Telegram real — depende de matrícula nova elegível ou autorização de teste controlado; Comercial Aflitos ainda não conectado.

## FU gerencial M+30 — experiência do aluno
- [x] Adaptar estrutura existente sem duplicar acompanhamento e preservar outros FUs.
- [x] Integrar avisos individuais GERENTE e confirmação Abrir/Enviado com autorização por unidade.
- [x] Registrar acompanhamento e histórico, presencial, conflitos e reclamações vinculadas ao aluno.
- [x] Validar geração, idempotência, permissões e botões simulados sem disparos indevidos à produção.
- [ ] Homologar clique real no Telegram e conclusão real pelo gerente — depende de nova matrícula elegível ou autorização de teste controlado; nenhum disparo de teste feito.

## FU técnico do Coordenador Geral — Fase 1
- [x] Atualizar textos, botões Abrir/Enviado e confirmação manual separada da conclusão, com histórico e bloqueio de lembretes confirmados.
- [x] Validar callbacks simulados, duplicidade concorrente, permissões e edição da mensagem sem novos disparos na produção.
- [x] Analisar matrícula efetiva, tarefas/histórico, grupos e agendador existentes.
- [x] Implementar geração idempotente M+7/M+21 e registro técnico nas tarefas existentes.
- [x] Integrar avisos individuais no Telegram da unidade e links WhatsApp manuais.
- [x] Validar regras em banco fictício, permissões simuladas e formulário; abrir Tarefas com login real e informar limites.
- [ ] Homologar botões reais no Telegram e conclusão real por coordenador — depende de matrícula nova elegível ou autorização de teste controlado; exemplo anterior enviado a Boa Viagem, mas não valida os novos botões.

- [x] Bloquear temporariamente Folha de Pagamentos e Ajuda de Custo para todos exceto administradores, sem alterar dados financeiros.

- [x] Separar os dados de pagamento dos avisos de cobrança no Telegram para facilitar copiar e colar.

- [x] Conferir callback OAuth BTG real — função publicada respondeu 400 para pedido sem state; autorização e troca do código usam o mesmo retorno. URL disponível no botão Copiar retorno para o BTG; consentimento real ainda depende das credenciais e cadastro no banco.

- [ ] Conectar DDA do BTG ao Contas a Pagar por unidade — implementar cadastro/consentimento e consulta; concluir após credenciais do aplicativo BTG, autorização real e validação dos boletos importados.

- [x] Corrigir visibilidade e controles da lista de FU de matriculados na Operação.

- [x] Ajustar FU de matriculados e pendentes para dias úteis, com fins de semana transferidos para a semana seguinte sem duplicidade.

- [x] Enviar os follow-ups a realizar aos gerentes pelo Telegram de segunda a sexta.

- [x] Gestão da Rede: separar a meta mensal em Meta Mínima e Supermeta
- [x] Cronograma: campos Prioridade e Setor na nova atividade, edição, edição rápida, edição em lote e detalhes (auditoria já coberta pelo histórico da atividade)
- [x] Formulários operacionais: unidades renomeadas para Madalena, Boa Viagem e Setúbal, com Setúbal habilitado em todos os formulários
- [ ] Etapa 11 EVO OPS: API Hermes (Edge Function segura)
- [ ] Corrigir instância operacional da Z-API (assinatura vencida) para envios automáticos de encerramento

- [ ] Usuário cria bot no BotFather e fornece token; salvar como TELEGRAM_BOT_TOKEN e testar conexão na página Telegram

## Folha – experiência mensal (pedido 29/10)
- [x] Seletor de ano + meses Jan–Dez, status aberta/fechada, rolagem no celular
- [x] Abrir em aba Folha no mês atual, tabela de conferência (PC) e cartões (celular)
- [x] "Preparar folha de [mês]": revisar ativos, criar só lançamentos ausentes, sem copiar variáveis
- [x] Fluxo destacado: preparar → lançar → conferir → fechar → Clara
- [x] Aviso de edições não salvas ao trocar mês/ano/unidade
- [x] Validar com dados fictícios simulados
- [ ] Publicar — aguardando aprovação da interface

## Ajuda de Custo (pedido 29/10)
- [x] Página, menu, cálculo, preparar, fechar próprio, lotes por parcela (preview + pacote pendente)
- [ ] Aplicar banco/função e publicar — aguardando aprovação de Emanuel
- [x] Fase 3 — indicadores (dev concluída; publicação pendente da homologação final)

## Fase 1 EVO Intelligence — integração CRM → EVO Chat
- [x] Diagnóstico técnico (IDs das unidades, UUID de Setúbal, consolidado do painel-comercial, qualidade dos dados) e plano.
- [x] Implementar endpoint somente leitura de indicadores e cruzamento (aprovado; implantado só evochat-crm-indicadores).
- [x] Validar por unidade com dados reais (0 divergências vs SQL independente, out/nov, 3 unidades); sem publicar.
- [x] Aplicar ajustes da aprovação (cruzamento com todos os candidatos, histórico individual, 3 classes de matrícula, qualidade com null+motivo, recortes Recife/20h, chave EVO_CHAT_CRM_TOKEN, limites) e validar com SQL independente por unidade.
- [ ] Chamada real com EVO_CHAT_CRM_TOKEN — depende de configurar a mesma chave no EVO Chat.

## Carregamento rápido (cache local) — pedido 19/11
- [x] Auditar fontes: telas leem só o banco do CRM; EVO Chat e EVO OS enviam dados (sem leitura externa nem sincronização periódica a migrar); ABC EVO não existe no projeto.
- [x] Cache local por usuário/unidade/período no Painel, com chave liga/desliga no servidor, aviso de atualização, "Atualizar agora" limitado e último retrato em falhas.
- [x] Menos leituras repetidas (menu lateral, avisos, login, unidades) e páginas longas lidas em paralelo.
- [x] Paridade dos números com cache ligado x desligado (3 unidades x 4 períodos) e medição antes/depois.
- [ ] Lista "Visão do período" com Todo Período desenha milhares de linhas (~2 s na Madalena) — paginar a lista depende de aprovação, muda o jeito de ver.
- [ ] Levar o cache para outras telas (Operação, CRM, Executivo) — só depois de aprovar o Painel; Operação exige cuidado com FU.
- [x] Publicado em 20/11.

## Registro das chamadas do EVO Chat (pedido 19/11)
- [x] Tabela única de registros das integrações (admin lê, servidor grava, sem chaves), limpeza diária de 90 dias.
- [x] Registrar cada chamada da evochat-crm-indicadores sem mudar autenticação nem respostas; implantar só essa função.
- [x] Testes reais: sem chave, chave errada, indicadores e cruzamento registrados no banco.


## Local First — conclusão (pedido 20/11)
- [x] Levantar páginas com consulta externa no carregamento: só Conexões WhatsApp, WhatsApp Comercial, Integração Telegram e lista de grupos do construtor de formulários.
- [x] Status dos chips e do bot guardado no banco (último estado válido, 5 min) com "verificar agora" limitado e registro na tabela única de auditoria.
- [x] Cache entre páginas para sino de avisos, perfil, acesso à Folha, pessoas da unidade e grupos do WhatsApp.
- [x] Cache local na Gestão Operacional (chave por tela ligada), paridade conferida.
- [x] Medição antes/depois e relatório por página.
- [x] Publicado em 20/11 após testes com gerente não administrador.

## Rodada final de desempenho antes de publicar (pedido 20/11)
- [x] Gestão Operacional: 67 → 3 leituras por carregamento, paridade conferida em 1.200 comparações.
- [x] Dashboard Operacional: mesmas 13 leituras, agora simultâneas; textos idênticos nos 9 filtros.
- [x] Ajuda de Custo: 20 medições confirmam variação do ambiente, sem regressão real.
- [x] Integrações: intervalo mínimo, uma consulta por vez por canal e espera progressiva em falhas.
- [x] Medições (20 por cenário, p50/p95, 1ª visita x seguintes, trocas de unidade/período/filtro).
- [x] Segurança: limpeza ao sair, isolamento do cache, compatibilidade com o site publicado.
- [x] Relatório final com recomendação de publicação.
- [x] Publicado em 20/11; validação e medições no site publicado (relatório de publicação).

## Aprovação final do aviso de propriedade intelectual (pedido 20/11)
- [x] Só a conta do Emanuel (pelo identificador) fica fora do aviso e controla a central; outros administradores não alteram termo, aceites nem configurações.
- [x] Aviso de lead duplicado sem nome/unidade/telefone de lead que a pessoa não pode ver (também no servidor).
- [x] Remover só usuários e registros fictícios dos testes.
- [x] Ativação única pronta (liga o aviso, encerra sessões uma vez, avisa no Telegram).
- [ ] Publicar e, logo depois, ativar o aviso — aguarda autorização do usuário para publicar.
- [x] Telegram ao Emanuel: ativação, desconectados por unidade, aceites, recusas, pendentes, acessos não autorizados, tentativas de contornar, extração suspeita (sem suspender ninguém).
- [x] Nenhuma atualização futura repete o encerramento coletivo; sem prazo; texto do termo intacto.
- [x] Repetir todos os testes de segurança e o do Telegram em modo teste; relatório; aguardar autorização para publicar.

## Rotação do Client Token Z-API (20/11)
- [x] Trocar só ZAPI_COMERCIAL_CLIENT_TOKEN pelo campo seguro (salvo 2x).
- [ ] Validar conexão comercial: Z-API recusa ("Instance not found") desde a troca — aguarda o usuário conferir o token ativo no painel Z-API.
- [ ] ZAPI_CLIENT_TOKEN e ZAPI_OPERACIONAL_CLIENT_TOKEN (não usados): manter ou apagar — aguarda decisão.

- [x] Ausentes ativada em 23/11/2026: agendamento semanal segunda 09h Recife (job retencao-ausentes-seg-09h).
- [x] Aniversariantes ativada (diário 14h30 Recife) e FU Comercial BV/Madalena liberado no Telegram em 23/11/2026.

- Conferência EVO: Setúbal ativa; Boa Viagem e Madalena aguardam as chaves (DNS + chave secreta) dessas unidades.
