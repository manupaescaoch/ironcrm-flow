# Acompanhamento — preparação de leitura v2.0

21/11/2026. **Parcial: adaptador interno preparado, conexão delegada real bloqueada.** Apenas no caminho de teste existente, no projeto atual; sem publicação, ambiente adicional, alterações de banco/permissões ou expansão do laboratório operacional.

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