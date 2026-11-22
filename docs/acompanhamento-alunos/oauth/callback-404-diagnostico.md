# Callback OAuth: diagnóstico e proposta para aprovação

## Resultado
Em 22/11/2026, o domínio oficial está conectado, é primário e tem DNS de roteamento correto. Tanto `/` quanto `/oauth/evo-os/callback` entregam HTTP **200** e o mesmo arquivo da aplicação. O **404 é a tela do roteador React**, não uma falha HTTP/DNS ou de fallback da hospedagem.

O JavaScript publicado não contém `/oauth/evo-os/callback`; contém a tela `Page not found`. No projeto atual a rota já está declarada em `src/App.tsx`, fora dos gates de login e antes da rota curinga, com `EvoOsOAuthCallback`. **Não há correção funcional adicional necessária no código atual. Falta publicar uma versão que contenha o callback.** Não criar `_redirects` nem relaxar validações.

## Testes restritos executados
- Domínio oficial: callback abre e recarrega com HTTP 200, mas exibe 404; problema reproduzido no navegador.
- Prévia local: callback direto e recarga exibem “Autorização indisponível”, sem 404.
- Prévia: query sintética removida; a origem não oficial impede envio. Não foi usado código OAuth real.
- Prévia: “Voltar ao CRM” abre `/login`, com campo de senha presente.
- Prévia: `/oauth/evo-os/rota-inexistente` continua exibindo 404; a rota curinga não foi ampliada.
- Zero erros JavaScript nas duas verificações. Todas as funções e pedidos não GET/HEAD foram bloqueados preventivamente; duas requisições POST de inicialização do site publicado foram abortadas. Nenhuma chamada OAuth, concessão, consulta de alunos ou escrita foi executada.
- Os **26 testes locais anteriores não foram repetidos**. Estes ensaios não homologam autorização ou integração real. Nenhuma compilação manual foi executada, pois nenhum código funcional foi alterado.

## Segurança preservada
Componente existente mantido byte a byte: origem oficial exata; limpeza da query; rejeição de parâmetros duplicados/incompatíveis; exigência de sessão antes do relay; apenas código/state/erro enviados ao servidor. Verificações de state de uso único, expiração, vínculo usuário/sessão/unidade, PKCE S256, emissor e cifra permanecem no servidor, sem alterações ou execução nesta auditoria. Nenhuma credencial foi lida ou copiada. E0 continua intocado; cadastro OAuth e ativação não foram executados.

## Publicar somente essa correção?
**Não pelo botão/ferramenta normal com o projeto no estado atual.** A publicação captura o estado completo do frontend, sem seletor de arquivo, trecho ou rota. Publicar agora incluiria também CRM 2.0 global, logos/login, ajustes de componentes, seletor/papéis e gates, Escala, Clube de Indicações, central de automações e páginas/adaptadores de teste, além de arquivos públicos WASM. Rotas DEV continuam sujeitas aos guards existentes; arquivos públicos não têm essa proteção.

A referência local `origin/_agent-publish` aponta para `199c53be` (20/11/2026 18:50 UTC); o código auditado é `5240ba6b`. Há **192 arquivos diferentes** entre essas referências, incluindo **99 entradas em src/public sem testes ou AGENTS**. A referência local não prova sozinha o SHA exato que está servido: as ferramentas disponíveis confirmam publicação/domínio, não retornam o commit implantado. Portanto o inventário abaixo é exato **contra essa referência local**, mas não deve ser apresentado como lista certificada do delta da implantação atual.

Mudanças de funções e migrações no inventário são histórico de código, não autorização nem necessidade de reimplantar backend; esta correção requer somente frontend. Não executar migrações, implantar funções ou alterar configuração/flags.

## Pacote mínimo necessário (proposta, não aplicado)
1. No frontend publicado verificado, adicionar **somente** o import e a declaração da rota em `src/App.tsx`.
2. Adicionar `src/pages/EvoOsOAuthCallback.tsx` **idêntico ao componente atual** (48 linhas), sem alterar seus verificadores.
3. Nenhuma nova dependência, CSS, banco, função, permissão, segredo, cliente OAuth, concessão ou E0.

O patch documental `callback-correcao-minima.patch` foi preparado contra a referência local `199c53be`; não foi aplicado ao projeto ou à produção. Não substituir `App.tsx` inteiro: levar somente esses dois trechos e a página. Antes de uma publicação restrita, comprovar a base publicada exata e preparar/revisar um estado publicável contendo só esse delta, preservando o trabalho atual. **Esse estado mínimo ainda não foi montado ou homologado**, e não exige criar novo ambiente nesta etapa.

## Aprovação indispensável
Escolher entre autorizar o pacote completo atual após sua revisão própria, ou autorizar a preparação do pacote mínimo sobre uma base publicada verificável. Até essa decisão, **não publicar**. Após publicação especificamente aprovada, verificar apenas callback direto/recarga no domínio oficial e ausência de chamadas sem parâmetros; não iniciar concessão ou registrar cliente.

## Alterações desta auditoria
Somente roadmap, este relatório e patch documental; nenhum arquivo de aplicação foi modificado.

## Inventário completo contra a referência local
Capturado antes de adicionar os documentos desta auditoria, com nomes e status Git; A = adicionado, M = modificado.

```text
A	.lovable/plan/gestão-operacional-diagnóstico-e-plano-de-unificação-2026-11-21.md
M	bun.lock
A	docs/acompanhamento-alunos/adaptador-leitura-v2.md
A	docs/acompanhamento-alunos/auditoria-e-lacunas.md
A	docs/acompanhamento-alunos/composicao-e-oauth-pendencias.md
A	docs/acompanhamento-alunos/contrato-os-v2.md
A	docs/acompanhamento-alunos/delegacao-preparo.bun.test.ts
A	docs/acompanhamento-alunos/delegacao-preparo.ts
A	docs/acompanhamento-alunos/oauth/armazenamento-candidato.sql
A	docs/acompanhamento-alunos/oauth/armazenamento.bun.test.ts
A	docs/acompanhamento-alunos/oauth/cadastro.ts
A	docs/acompanhamento-alunos/oauth/contrato-retorno.md
A	docs/acompanhamento-alunos/oauth/handler.ts
A	docs/acompanhamento-alunos/oauth/oficial-v1-resultados.md
A	docs/acompanhamento-alunos/oauth/protocolo.bun.test.ts
A	docs/acompanhamento-alunos/oauth/protocolo.ts
A	docs/clube-indicacoes/candidato-push-aposentado.md
A	docs/clube-indicacoes/conciliacao-assistida.md
A	docs/clube-indicacoes/conciliacao-evidencia.bun.test.ts
A	docs/clube-indicacoes/conciliacao-evidencia.sql
A	docs/clube-indicacoes/conexao-os.md
A	docs/clube-indicacoes/contrato.md
A	docs/clube-indicacoes/exportacao-confirmada.md
A	docs/clube-indicacoes/protecoes-consolidadas.bun.test.ts
A	docs/clube-indicacoes/protecoes-legadas.fixture.sql
A	docs/clube-indicacoes/recebimento.bun.test.ts
A	docs/clube-indicacoes/recebimento.sql
A	docs/crm2-identidade-oficial.md
A	docs/crm2-revisao-final.md
A	docs/crm2-validacao.md
A	docs/escala-isolamento-unidade.md
A	docs/gestao-operacional/ambiente-hospedado-isolamento.md
A	docs/gestao-operacional/continuidade-projeto-atual.md
A	docs/gestao-operacional/diagnostico-unificacao.md
A	docs/gestao-operacional/fase2-homologacao-funcional.md
A	docs/gestao-operacional/fase3-paridade-complementar.md
A	docs/gestao-operacional/fase3-resultados.md
A	docs/gestao-operacional/validacao-versao-isolada.md
A	docs/indicacoes-evo-os.md
A	drizzle/migrations/0066_paginas_somente_admin_geral.sql
A	drizzle/migrations/0067_migration.sql
A	drizzle/migrations/0068_indicacao_confirmacao_evidencia.sql
A	drizzle/migrations/0069_acompanhamento_oauth_servidor.sql
A	drizzle/migrations/meta/0066_snapshot.json
A	drizzle/migrations/meta/0067_snapshot.json
A	drizzle/migrations/meta/0068_snapshot.json
A	drizzle/migrations/meta/0069_snapshot.json
M	drizzle/migrations/meta/_journal.json
M	package.json
A	public/wasm/initdb.wasm
A	public/wasm/pglite.data
A	public/wasm/pglite.wasm
M	roadmap.md
M	src/AGENTS.md
M	src/App.tsx
A	src/assets/evo-crm-logo-novo.png.asset.json
A	src/assets/evo-login-logo.png.asset.json
A	src/assets/evo-logo-original-restaurado.png.asset.json
A	src/components/ClubeIndicacoesBeneficios.tsx
M	src/components/Layout.tsx
A	src/components/auth/FalhaPapel.tsx
M	src/components/cancelamentos/CancelamentosDashboard.tsx
M	src/components/comissoes/ComissaoTable.tsx
M	src/components/comissoes/ComissoesFilters.tsx
M	src/components/contas-pagar/ContaFormFields.tsx
M	src/components/contas-pagar/ContasFiltros.tsx
M	src/components/contas-pagar/NovaContaModal.tsx
M	src/components/contas-pagar/PeriodoSelector.tsx
M	src/components/cronograma/CronogramaTab.tsx
M	src/components/cronograma/FuncionariosTab.tsx
M	src/components/dashboard/DashboardHeader.tsx
M	src/components/dashboard/DateRangeFilter.tsx
A	src/components/dashboard/EditarMetasUnidadeDialog.tsx
M	src/components/dashboard/FunilComercialCard.tsx
M	src/components/dashboard/MetaVsRealizadoCard.tsx
M	src/components/escala/ImportarImagemModal.tsx
M	src/components/escala/ImportarTextoModal.tsx
M	src/components/lead/StatusTaxaExperimental.tsx
A	src/components/operacional/CronogramaSemanaConsulta.tsx
M	src/components/operacional/FormularioOrigemDialog.tsx
M	src/components/operacional/OperacionalDashboard.tsx
A	src/components/operacional/OperacionalDetalheConsulta.tsx
A	src/components/operacional/OperacionalItensConsulta.tsx
A	src/components/operacional/OperacionalKanbanLaboratorio.tsx
A	src/components/operacional/OperacionalLabComplementos.tsx
M	src/components/operacional/PendenciasAlertasCard.tsx
M	src/components/reunioes/NovaReuniao.tsx
M	src/components/reunioes/ReunioesHistorico.tsx
M	src/components/seguranca/TermoPropriedadeGate.tsx
M	src/components/tarefas/TarefaCard.tsx
M	src/components/tarefas/TarefaModal.tsx
M	src/components/tarefas/TarefasCalendario.tsx
M	src/components/tarefas/TarefasFilters.tsx
M	src/components/tarefas/TarefasKanban.tsx
M	src/components/tarefas/TarefasLista.tsx
M	src/components/ui/card.tsx
M	src/components/ui/kpi-card.tsx
M	src/components/ui/rich-text-editor.tsx
M	src/components/ui/scroll-area.tsx
M	src/components/ui/sonner.tsx
M	src/components/ui/table.tsx
M	src/contexts/AuthContext.tsx
M	src/contexts/UnidadeContext.tsx
A	src/hooks/useAcompanhamentoLeitura.ts
A	src/hooks/useAdminGeral.ts
A	src/hooks/useGestaoOperacionalTeste.ts
M	src/hooks/useOperacionalDashboard.ts
M	src/hooks/useOpsGestao.ts
M	src/index.css
M	src/integrations/supabase/types.ts
A	src/lib/acompanhamentoAlunosComposicao.bun.test.ts
A	src/lib/acompanhamentoAlunosComposicao.ts
A	src/lib/acompanhamentoAlunosContrato.bun.test.ts
A	src/lib/acompanhamentoAlunosContrato.ts
A	src/lib/acompanhamentoAlunosLeitura.bun.test.ts
A	src/lib/acompanhamentoAlunosLeitura.ts
A	src/lib/acompanhamentoAlunosTeste.bun.test.ts
A	src/lib/acompanhamentoAlunosTeste.ts
A	src/lib/assetUrl.ts
A	src/lib/clubeIndicacoes.bun.test.ts
A	src/lib/clubeIndicacoes.ts
A	src/lib/escalaUnidade.bun.test.ts
A	src/lib/escalaUnidade.ts
A	src/lib/escalaUnidadeRls.bun.test.ts
A	src/lib/gestaoOperacionalFase3.bun.test.ts
A	src/lib/gestaoOperacionalLaboratorio.bun.test.ts
A	src/lib/gestaoOperacionalLaboratorio.ts
A	src/lib/gestaoOperacionalLaboratorioBrowser.ts
A	src/lib/gestaoOperacionalParidade.bun.test.ts
A	src/lib/gestaoOperacionalTeste.bun.test.ts
A	src/lib/gestaoOperacionalTeste.ts
A	src/lib/indicacoes.bun.test.ts
A	src/lib/indicacoes.ts
A	src/lib/operacionalEscopoRelatorios.bun.test.ts
A	src/lib/operacionalEscopoRelatorios.ts
A	src/lib/operacionalLabContratos.ts
A	src/lib/operacionalOcorrencia.bun.test.ts
A	src/lib/operacionalOcorrencia.ts
A	src/lib/paginasAdminGeral.bun.test.ts
A	src/lib/paginasAdminGeral.ts
M	src/lib/paginasPermitidas.bun.test.ts
A	src/lib/papelUsuario.bun.test.ts
A	src/lib/papelUsuario.ts
M	src/main.tsx
A	src/pages/AcompanhamentoAlunosTeste.tsx
M	src/pages/AdminUsers.tsx
M	src/pages/Anamneses.tsx
M	src/pages/CRM.tsx
M	src/pages/Cancelamentos.tsx
M	src/pages/Comissoes.tsx
A	src/pages/DesignSystemTeste.tsx
M	src/pages/Escala.tsx
M	src/pages/EstoqueInterno.tsx
A	src/pages/EvoOsOAuthCallback.tsx
M	src/pages/ForgotPassword.tsx
A	src/pages/GestaoOperacionalLaboratorio.tsx
A	src/pages/GestaoOperacionalTeste.tsx
M	src/pages/Indicacoes.tsx
M	src/pages/Kanban.tsx
M	src/pages/Login.tsx
M	src/pages/NpsDashboard.tsx
M	src/pages/NpsRespostas.tsx
M	src/pages/ResetPassword.tsx
A	src/pages/admin/CentralAutomacoes.tsx
M	src/pages/admin/CronogramaAutomacoes.tsx
M	src/pages/admin/WhatsAppComercial.tsx
M	src/pages/configuracoes/TelegramIntegracao.tsx
M	supabase/functions/AGENTS.md
A	supabase/functions/_shared/acompanhamentoOAuth.ts
A	supabase/functions/_shared/acompanhamentoOSContrato.bun.test.ts
A	supabase/functions/_shared/acompanhamentoOSContrato.ts
A	supabase/functions/acompanhamento-oauth/index.ts
A	supabase/functions/clube-indicacoes-consulta/contrato.ts
A	supabase/functions/clube-indicacoes-consulta/contrato_test.ts
A	supabase/functions/clube-indicacoes-consulta/index.ts
M	supabase/functions/create-user/index.ts
M	supabase/functions/daily-crm-backup/index.ts
M	supabase/functions/delete-user/index.ts
A	supabase/functions/evo-os-formularios/beneficios.ts
A	supabase/functions/evo-os-formularios/beneficios_test.ts
A	supabase/functions/evo-os-formularios/exportacaoIndicacoes.ts
A	supabase/functions/evo-os-formularios/exportacaoIndicacoes_test.ts
M	supabase/functions/evo-os-formularios/index.ts
M	supabase/functions/evo-os-formularios/index_test.ts
M	supabase/functions/telegram-admin/index.ts
M	supabase/functions/telegram-convites-whatsapp/index.ts
M	supabase/functions/update-uppercase-fields/index.ts
M	supabase/functions/update-user-name/index.ts
M	supabase/functions/update-user-password/index.ts
M	supabase/functions/update-user-phone/index.ts
M	supabase/functions/update-user-role/index.ts
M	supabase/functions/update-user-unidades/index.ts
```
