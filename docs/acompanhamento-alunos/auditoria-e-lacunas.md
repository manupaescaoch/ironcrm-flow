# Acompanhamento de Alunos — auditoria e preparação isolada

Data: 21/11/2026. Fonte: solicitação anexada pelo usuário.

## Resultado

**Parcial; não homologado e não pronto para publicação.** A estrutura de nove abas pode ser revisada no teste, mas não existe contrato comprovado que permita consumir os dados operacionais solicitados. Nenhum aluno, indicador, sincronização ou contato foi inventado. Travessões significam indisponibilidade, nunca zero.

## Auditoria antes da implementação

- Tentativa de snapshot read-only do EVO OS recusada por falta de acesso; busca por EVO também não retornou projetos acessíveis. Isso não prova que o projeto ou seus endpoints não existam.
- Inspecionados os contratos e consumidores locais em `supabase/functions`, `src/lib` e documentação existente. O leitor `clube-indicacoes-consulta` consulta exclusivamente benefícios publicados; não oferece nascimento, frequência, treino, avaliação ou catálogo de alunos ativos.
- `evo-os-formularios` exporta formulários e indicações CRM → OS; não é uma fonte OS → CRM de acompanhamento. `evo-os-transacoes` recebe informações bancárias, sem compatibilidade com este escopo. Nenhum desses serviços foi alterado ou chamado nesta etapa.
- Dados de anamnese e leads do CRM não substituem o cadastro ABC EVO e não comprovam atividade operacional. Nenhum cruzamento por nome/telefone foi proposto.
- O mapeamento de três unidades no contrato de indicações é exclusivo daquele contrato; não comprova cobertura do acompanhamento, especialmente para Aflitos/Santa Cruz.

## Matriz das nove abas

| Aba | Fonte/campos necessários no OS | Situação comprovável no CRM |
| --- | --- | --- |
| Central de ações | Identidade estável; objetivos e prioridades oficiais; chaves para deduplicação; alertas | Contrato não disponível |
| Renovações | Matrícula/plano, vencimento, urgência e elegibilidade já calculadas | Contrato não disponível |
| Frequência e retenção | Presenças, última visita, período, classificação e alertas oficiais | Contrato não disponível |
| Treinos e avaliações | Identidade do treino/avaliação, prazo, estado e responsável | Contrato não disponível |
| Vencidos por professor | Definição oficial de vencido; vínculo professor/aluno; prazo | Contrato não disponível; significado de vencido não presumido |
| Aniversariantes | Identificador estável do aluno, nome, nascimento, telefone, unidade e matrícula ativa | Contrato não disponível |
| Experiência | Indicadores e períodos oficiais, identidade, situações | Contrato não disponível; não substituído por NPS local |
| Comercial | Ações e indicadores oficiais; correspondência segura com CRM | Contrato não disponível; FU existentes intocados |
| Operação | Ações e indicadores oficiais; identidades sem duplicar tarefas | Contrato não disponível; Gestão Operacional intocada |

**Zero das nove abas com dados reais consumidos nesta entrega.** Não é uma contagem da cobertura disponível no OS, que permanece não verificada.

## Implementado com segurança

- Rota nova exclusivamente de desenvolvimento: `/design-system-teste/acompanhamento-alunos?visual=crm2`; entrada na página de testes, sem reorganizar o menu ou alterar rotas originais.
- Nove abas, indicadores indisponíveis, tabelas adaptáveis e dependências explícitas. Filtros de aniversário inativos enquanto faltam os dados; sem botão de envio ou confirmação falsa.
- Tema/token CRM 2.0 existente; retorno ao original preservado. Unidade global autorizada controla todas as abas; troca de unidade/usuário desmonta o conteúdo anterior e reinicia a aba.
- Reutilizado gate autenticado e restrição da página CRM somente para a estrutura vazia; não define uma nova autorização de acesso aos dados OS.
- Sem serviço novo, chave, rede OS, conexão ABC, banco, persistência, automação ou dado fictício. Sem calcular indicadores do OS.

## Necessidade de documentação/adaptação no EVO OS

Solicitado ao usuário contrato oficial ou exemplos sem dados pessoais/segredos contendo: endereço fixo e método por recurso; autenticação/escopos; identificadores de aluno, matrícula e unidade; tipos/nullability dos campos; indicadores e períodos; paginação/cursor e limites; data da fonte e cobertura/completude; erros e estados parciais/desatualizados; capacidade de leitura sem mutações.

Não reutilizar chave exclusiva de indicações para outro recurso sem autorização explícita do contrato. Não criar destino público ou adivinhar caminhos. A adaptação no EVO OS deve ocorrer naquele projeto somente após confirmar essas lacunas.

## Aniversários e ações — bloqueios funcionais

Pendentes até identidade oficial e persistência segura aprovada: Hoje/Próximos 7 dias/Mês atual para apenas ativos; responsável/data/ano com evidência no CRM; idempotência por aluno/unidade/ano; confirmação manual independente de abrir WhatsApp; permissões e histórico. O link deve apenas abrir a conversa com a mensagem exata do anexo, nunca enviar automaticamente. A mensagem não foi substituída nem ativada sem alunos reais verificados.

Também pendem deduplicação com objetivos do OS, cache por usuário/unidade/período sem armazenamento pessoal persistente no navegador e política oficial de stale; não aplicar arbitrariamente as 48h do Clube a este recurso.

## Validação

- 34 testes Bun aprovados: navegação restrita ao caminho novo em desenvolvimento, visual por sessão, restrições de páginas e regressões da Gestão Operacional. Zero falhas.
- Prévia Chromium: sem sessão direciona ao login; sessão legítima disponível (admin) abre a página. Todas as nove abas exibem indisponibilidade, sem falso zero; filtros de aniversário desativados.
- Seletor global real: Boa Viagem, Madalena e Setúbal mantêm a rota, atualizam a identificação de unidade e reiniciam a aba Central de ações. Não são medições de cobertura de alunos OS.
- Teclado ArrowRight seleciona Renovações. Desktop 1280×1800, tablet 768×1024 e celular 390×844; sem overflow da página; abas/tabelas com rolagem interna. Capturas visualmente inspecionadas. Retorno ao visual original remove o tema de teste.
- Zero erros JavaScript e zero chamadas OS/ABC no ensaio; build automático mais recente OK. Nenhuma ação de gravação foi executada. A sessão admin não homologa perfis limitados.

Homologação de dados reais, erros do OS, permissões server-side do leitor e contatos persistidos permanece bloqueada pelo contrato e pela ausência de leitor/persistência aprovados. Testes de interface vazia não certificam essa integração. Carregamento/erro do contexto de unidade usam estados existentes; falhas e estados parciais do OS não foram simulados como evidência de funcionamento real.

## Preservação

Não houve publicação, troca do visual padrão, alteração de dados, rotas originais, integrações, RLS, credenciais, automações, cobranças ou cadastros ABC EVO. Reversão da estrutura: retirar apenas a rota/entrada novas e os arquivos novos; o ajuste de navegação se restringe ao caminho novo em desenvolvimento.