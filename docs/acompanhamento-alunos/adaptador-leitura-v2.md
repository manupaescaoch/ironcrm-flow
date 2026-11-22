# Acompanhamento — preparação de leitura v2.0

## Continuação — 22/11/2026, 12:14 UTC

Núcleo de composição E1/E3 e whitelist E4 implementados localmente, sem transporte ou alteração de produção. **26 testes novos/58 asserções aprovados**, lint e compilação OK; os 77 testes anteriores não foram repetidos. O usuário confirmou que cliente/consentimento/catálogo ainda não estão homologados. Resultados, limites e configuração indispensável no OS: [composicao-e-oauth-pendencias.md](composicao-e-oauth-pendencias.md). As seções abaixo são evidências históricas das etapas anteriores; não afirmam integração real.

## Retomada — 22/11/2026, 12:08 UTC

### Resultados

- O snapshot atual do EVO OS ficou acessível nesta etapa, somente leitura. Foram conferidos o leitor `abcevo-sync/acompanhamento`, a ação local `acompanhamento`, a RPC `student_birthdays`, os helpers `studentBirthdays`/`studentFollowup`, a RPC `frequencia_ausentes_geo` e o endpoint `comparison-local`. Nenhum banco do OS foi consultado com credenciais da cópia.
- **OAuth: descoberta pública hospedada respondeu HTTP 200**, sem autenticação ou credencial. Publica autorização por código, renovação e PKCE S256, além dos campos de emissor, autorização, token, JWKS e registro. Isso confirma disponibilidade dos metadados, **não** cliente CRM registrado, consentimento, concessão, revogação ou aceitação do token em E1–E5. Nenhum cliente foi registrado e nenhum token do OS foi obtido.
- O código MCP do OS exige token OAuth com identidade do cliente; existe uma página de consentimento. O texto desta página ainda descreve acesso ao Financeiro, não o contrato de Acompanhamento. Sua adequação deve ocorrer no OS antes de um consentimento de acompanhamento; não foi alterada por este projeto. A conexão MCP de chat não é transporte OAuth do aplicativo CRM e não foi usada como atalho.
- Não existe App User Connector EVO OS no catálogo disponível. Não foi criado conector ABC, provedor OAuth paralelo, sessão compartilhada ou proxy genérico.
- **E1:** formato da foto, unidade, registros técnicos, whitelist, limites de páginas e ação somente leitura conferidos contra o código original. Seu normalizador existente permanece; outras ações de `abcevo-sync` continuam proibidas.
- **E2:** implementada conversão do payload bruto da RPC existente para aluno normalizado, preservando IDs decimais, regra OS de telefone brasileiro, ocorrência anual e 29/02→28/02 em ano não bissexto. Nascimento/telefone inválidos ficam null; contatos anuais omitidos ficam desconhecidos; confirmação de outro ano não confirma a próxima ocorrência. A RPC integral não é truncada em 200: filtragem e paginação de apresentação ainda cabem ao futuro leitor autenticado. Não são inferidas matrículas ou vínculos CRM por nome.
- **E3:** projeções, filtros e ordenação existentes conferidos contra o contrato; preparação de requisição e coletor paginado preservados. Ainda falta a composição de base ativa/contratos/entradas, usando helpers OS e evidência de foto consistente, no leitor autenticado.
- **E4:** formato real `rows/unitId/period/crm/chat/forms/stamps` e autorização independente de Comparativo conferidos no código original. A whitelist/composição de formulários por unidade e período ainda não está implementada; não se encaminha `forms.geral` nem agregados presumidos.
- **E5:** implementada conversão somente de agregados por região/faixa, validando janela móvel solicitada, referência e cobertura. `lista`, endereço, CEP individual, coordenadas e permissão de endereço são descartados; contagens protegidas permanecem null. A RPC não traz unidade no corpo: só o futuro transporte autorizado poderá comprovar o vínculo da resposta com a unidade solicitada.
- Transporte continua desligado e catálogo de vínculos CRM↔OS não foi presumido. As nove abas continuam com indisponibilidade, não zero inventado. **E0 permanece bloqueado**, inclusive Setúbal.

### Testes desta retomada

- **77 testes locais aprovados, zero falhas, 198 asserções, quatro arquivos**, incluindo dez novos casos dos formatos brutos E2/E5. Comando: `bun test src/lib/acompanhamentoAlunosContrato.bun.test.ts src/lib/acompanhamentoAlunosLeitura.bun.test.ts src/lib/acompanhamentoAlunosTeste.bun.test.ts docs/acompanhamento-alunos/delegacao-preparo.bun.test.ts`.
- Cobertura local: IDs seguros, unidade cruzada, dados inválidos, 2.501 aniversariantes sem truncagem, ano da ocorrência, desconhecido versus pendente, minimização geográfica, proteção de grupos pequenos, janela/cobertura divergentes, limites E1–E5, paginação, cancelamento, fontes parciais/antigas, pedidos proibidos e E0.
- Lint dos dois arquivos alterados: aprovado. A consulta pública de metadados OAuth foi a única verificação HTTP do OS nesta etapa; nenhuma consulta de alunos, consentimento, renovação ou negativa com token delegado foi exercitada.
- Não foi repetida a revisão visual já concluída; nenhuma página, hook ou estilo foi alterado. **Testes com dependências sintéticas não comprovam integração, isolamento ou permissões reais do OS.**

### Bloqueios restantes

1. Cliente CRM/origem/callback aprovados no provedor OS, consentimento de acompanhamento correto, concessão por pessoa e prova de aceitação/revogação em cada leitor. Os metadados públicos não comprovam registro de cliente. Alterar cliente, armazenamento de concessões ou hospedagem neste backend compartilhado requer autorização específica; a proibição de alterar produção foi respeitada.
2. Catálogo autorizado CRM↔OS por UUID, interseção de unidades e direitos atuais dos dois sistemas. O snapshot não contém sessões operacionais autorizadas ou dados oficiais para homologar esse catálogo; nenhuma correspondência nominal foi criada.
3. Composição integral E1/E2/E3, whitelist agregada E4, vinculação autenticada E5, cursores seguros e atualização por referência/foto. Conversores puros não conectam as nove abas.
4. Leitura real ponta a ponta, isolamento por unidade, perfis reais e atualização dos indicadores **não realizados** por falta de concessão e transporte homologados. Permanecem pendências, não resultados aprovados.
5. E0: homologar pureza, filial/data, IDs, schema e cobertura separadamente. Contratos status 3, treinos legados, identidade de professores, filas/respostas individuais e reservas continuam sem cobertura confirmada.

Não houve publicação, implantação, alteração de produção, migração, gravação de alunos, acesso a credenciais reais do OS, nova integração ou execução de automação.

## Registro histórico da preparação anterior

21/11/2026. **Parcial: adaptador interno preparado, conexão delegada real bloqueada.** Apenas no caminho de teste existente, no projeto atual; sem publicação, ambiente adicional, alterações de banco/permissões ou expansão do laboratório operacional.

## Atualização após recebimento do contrato — 21/11/2026, 21:45 UTC

O documento oficial foi recebido e preservado em `contrato-os-v2.md`. As seções anteriores abaixo são registro da preparação anterior: **o contrato não está mais ausente**. Suas evidências de HTTP e contagens são do OS e datadas; não foram reexecutadas aqui e não comprovam acesso do CRM.

### Resultado desta etapa

- Inventário declarativo E1–E5: caminhos relativos fixos, projeções E3 mínimas, ordenação estável e limites. Não contém host, token, conexão, fetch ou endpoint hospedado novo. Pedidos arbitrários, sincronização, RPC de confirmação e E0 são recusados.
- E1: apenas `acompanhamento`, até 10 unidades sem duplicatas. E2: somente `student_birthdays`. E3: páginas até 1.000, unidade obrigatória, contratos 1/4/5, presença válida e janelas explícitas para entradas/logs. E4: até 3 unidades/16 períodos. E5: dias 7/14/21/30; somente pedido preparado, **repasse da resposta geográfica não implementado**.
- Matriz de candidatos por aba baseada no contrato: Central E1/E2/E3; Renovações E3; Frequência E3/E5; Treinos e Vencidos E1/E3; Aniversariantes E2; Experiência E4; Comercial CRM primeiro/E4; Operação E3. Matriz documental não é catálogo de cobertura habilitada. E0 permanece fora, inclusive Setúbal.
- Validação do DTO lógico de aluno/acompanhamento e metadados v2: IDs compostos, decimais sem perda de precisão, matrículas múltiplas, professor sem ID, fonte/data/cobertura/completude e paginação. Campos pessoais fora da whitelist são descartados; nascimento/telefone/contato anual removidos de listagens gerais. Estes validadores recebem **DTO já normalizado**, não fotos remotas E1/E2/E3/E4/E5 brutas.
- Envelope visual passou a exigir metadados v2 e leitor compatível com a aba. Indicadores de fonte antiga/incompleta ficam null; nenhuma métrica é inferida dos registros de uma página. Catálogo CRM↔OS ainda ausente: o limite visual exige identidade de unidade coincidente e não pode habilitar mapeamentos por nome. Um futuro tradutor no servidor deverá comparar ambas as identidades após catálogo oficial.
- Coletor paginado com callback injetável: erro, referência de foto divergente ou limite sem término descartam tudo. Não executa rede e ainda depende de evidência uniforme da foto antes/depois da leitura real.
- Transporte de produção continua ausente. Não implementados consentimento OAuth, emissão/armazenamento criptografado de tokens, cursor assinado, rate limit, permissões de servidor ou validação remota: descrever/preparar contrato não equivale a autenticar.

### Testes realizados

- **49 testes aprovados, 0 falhas, 127 asserções, 3 arquivos**. Dados sintéticos em memória; sem rede, cadastros, mudanças de papéis ou automações.
- Testes cobrem limites E1/E3/E4/E5, ações proibidas, unidades, datas/calendário, decimais, minimização, metadados, cobertura parcial, IDs, estado desconhecido, paginação com 2.501 registros, erro intermediário, troca de foto, cursores, cancelamento e falhas sanitizadas.
- Lint dos quatro arquivos de contrato/leitura/testes: aprovado. Build automático: **OK** após correção de composição dos validadores e estreitamento de tipos; os erros intermediários não persistem.
- Navegador com sessão CRM legítima existente, desktop 1280×1800: nove abas e atualização manual permanecem indisponíveis; captura inspecionada, sem overflow horizontal e sem erros JS. Barreira bloqueou cinco tentativas externas de métodos não classificados como leitura na inicialização compartilhada. Nenhuma escrita foi permitida nem transporte OS configurado.
- Não homologados: dados preenchidos pela UI, delegação/perfis reais OS, negativas remotas, E0 ou integrações ABC. Não há alegação de leitura integrada ponta a ponta.

### Bloqueios e próximos passos indispensáveis

1. Disponibilizar mecanismo OAuth delegado realmente hospedado do OS, registro/consentimento CRM e comprovar tokens aceitos pelos leitores; autorização explícita antes de qualquer configuração real. Nunca copiar sessão ou reutilizar chave de indicações/administrativa.
2. Obter catálogo autorizado CRM↔OS por UUID e código dos helpers existentes de frequência/renovação/aniversário/técnico, além das amostras estruturais sanitizadas e metadados de completude. O documento não fornece os UUIDs nem os helpers executáveis; não mapear por aliases.
3. Implementar tradutores de payloads brutos, composição real das nove abas e whitelist agregada E4/E5 no servidor autorizado. Faltam filtros, cálculos OS reutilizáveis, prova de foto, cursor opaco vinculado à concessão e reavaliação de direitos a cada leitura. Não encaminhar `forms.geral` ou lista geográfica nominal.
4. E0 só após comprovar ausência de efeitos do POST preview, filial/data, schema, IDs, completude e atualização de Setúbal; sem chamada nesta etapa. Status 3, treinos legados, professor identificado, respostas/filas individuais e reservas permanecem indisponíveis.

Banco, autenticação hospedada, permissões, integrações, dados e automações preservados; nenhum novo ambiente, laboratório ampliado ou publicação.

## Registro anterior — anterior ao recebimento do contrato

## Evidência e cobertura

- Nova tentativa de checkout somente leitura de EVO OS recusada: nenhum projeto correspondente acessível neste workspace. O contrato E1–E5/E0 não foi encontrado nos documentos/código disponíveis nem na especificação anterior. Isso não prova ausência dos leitores no OS.
- Solicitado contrato v2.0 sem dados pessoais ou credenciais. Não atribuídas abas a E1–E5 por suposição; todas as nove permanecem indisponíveis até cobertura comprovada.
- E0 permanece excluído do catálogo executável. Sua avaliação futura exige homologação e identidade oficial de Setúbal, sem copiar o mapeamento do contrato de indicações.

## Preparado

- Adaptador com transporte injetável e catálogo restrito a E1–E5. O catálogo atual é vazio e nenhum transporte está configurado: zero consultas remotas ao OS.
- Envelope **interno de apresentação**, não um formato declarado do contrato remoto: unidade, aba, leitor, data da fonte nullable, parcialidade explícita, métricas nullable, registros por identidade, células e cursor. O futuro leitor deve transformar o payload oficial para esse envelope.
- Validação rejeita unidade/aba/leitor divergentes, identidades duplicadas, colunas incompatíveis, métricas desconhecidas e cursor imediatamente repetido. Campos ausentes continuam indisponíveis; zero só é exibido se fornecido, sem calcular totais a partir da página.
- Nove abas ligadas ao limite interno: carregamento, indisponibilidade, falha recuperável, registros/indicadores, atualização manual e paginação por cursor preparada. Não habilitados filtros ou contatos de aniversário sem contrato.
- Escopo por usuário/unidade/aba/cursor; aborta e descarta respostas antigas na troca/desmontagem. Sem armazenamento persistente de dados pessoais e sem cache de ações.

## Autenticação delegada — contrato indispensável

O transporte futuro deve chamar um leitor no servidor CRM, autenticado pela sessão CRM legítima. Esse leitor deve verificar os papéis persistidos, unidade autorizada e demais gates existentes antes de delegar ao OS; o OS também deve validar a delegação e seu escopo. Identificador do usuário no pedido interno é chave de isolamento, **não prova de autorização**.

Ainda faltam mecanismo oficial de delegação (emissor, destinatário, claims/escopos, validade, revogação e validação), leitores/métodos/destinos fixos, campos e identidade de unidade/aluno, limites/paginação, atualização/completude e erros. Não encaminhar o JWT CRM diretamente ao OS como substituto do protocolo. Não usar a chave de indicações, credencial Marketing, chave pública ou serviço privilegiado como fallback. Não criados tokens próprios, secrets, provedor OAuth, endpoint hospedado nem alterações de autenticação nesta entrega.

## Testes e bloqueios

**14 testes Bun aprovados, zero falhas, 42 asserções, dois arquivos**: catálogo ausente, falta de cobertura, E0 bloqueado, zero versus indisponibilidade, escopo divergente/incompleto, duplicação, cursor, cancelamento e erro sanitizado. Fixtures são envelopes sintéticos em memória, não dados do OS e não prova de permissões, cobertura, normalização remota ou integração real.

Prévia com sessão legítima disponível: nove abas e atualização manual verificadas no estado indisponível; desktop 1280×1800, tablet 768×1024 e celular 390×844 sem overflow do documento, com tabelas/abas roláveis. Capturas desktop/celular inspecionadas; mensagem vazia no celular continua dentro de tabela com rolagem interna, não uma lista de alunos reais. Zero erros JavaScript. Barreira interceptou cinco requisições externas de funções/métodos não classificados como leitura durante a inicialização compartilhada, antes de alcançarem destino; nenhuma escrita remota foi permitida, sem afirmar ausência de tentativas dos componentes existentes. Nenhum transporte OS configurado. Build automático **OK**. Não exercitados dados preenchidos/paginação pela UI, troca real de unidade durante resposta OS nem autenticação/permissões delegadas reais: esses pontos dependem do contrato.

- Bloqueado: reutilizar implementações E1–E5, autenticação delegada e mapeamento das nove abas sem contrato acessível.
- Bloqueado: E0 para Setúbal antes de homologação explícita.
- Bloqueado: teste real de permissões/integração sem sessões autorizadas e condições seguras comprovadas; não executar gravações ou notificações.
- Próximo passo: receber contrato oficial sem segredos ou permitir acesso somente leitura ao código OS; então implementar a tradução exata e a delegação aprovada. Nenhum Remix exigido ou criado.