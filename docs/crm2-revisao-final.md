# Revisão visual CRM 2.0 — 21/11/2026

## Resultado
Revisão realizada exclusivamente na prévia, com sessão real já autorizada de administrador geral e dados existentes de Boa Viagem. Original continua padrão; nada publicado. Acessibilidade completa ainda **não homologada**.

## Cobertura e comparação
- 26 caminhos, nos visuais original e CRM 2.0, em 1280×1800, 768×1024 e 390×844: 156 combinações de apresentação.
- Dashboard, CRM, Kanban, Clube de Indicações, Comissões, Operação, Operacional, Tarefas, Equipe, Escala, Reuniões, Cancelamentos, NPS Respostas, Anamneses, Estoque, Financeiro, Contas a Pagar, Folha, Ajuda de Custo, Segurança e PI, Dashboard Operacional, Usuários, Backups, Automações, EVO OPS e Dashboard NPS.
- Nenhuma perda de rótulos de ações, filtros, campos ou títulos detectada na comparação das páginas em desktop. Isso não certifica todas as informações de cada registro ou estados ocultos.
- Sem transbordamento horizontal do documento em tablet/celular; tabelas largas e Kanban continuam com rolagem interna necessária para acessar todas as colunas.
- Tema Inter, cores principais, raio zero e ausência de gradientes conferidos; zero erros de execução e zero tentativas de escrita de tabelas durante as rodadas concluídas.

## Problemas corrigidos
1. Cabeçalhos CRM, Comissões, Escala, Usuários e Estoque comprimiam títulos em colunas estreitas no celular: ações e títulos agora quebram em linhas completas somente no teste.
2. Funil comercial cortava nomes das etapas e descrições: etapas reorganizadas em duas linhas com textos completos, sem modificar valores ou fórmulas.
3. Tabelas comerciais com muitas colunas estreitavam nomes: largura mínima visual e rolagem interna preservam identificação legível.
4. Contraste insuficiente de textos azuis em fundos claros, avisos, badges de pagamento e estados de calendário: tokens semânticos escurecidos, transparências decorativas de texto removidas; vermelho/verde/âmbar mantêm significado, não são todos substituídos por azul.
5. Transparência e pulsação reduziam legibilidade em estados e avisos: tratamento visual corrigido, sem habilitar botões bloqueados ou alterar carregamento.
6. Últimos sete badges com texto branco sobre rosa claro em Tarefas receberam fundo primário sólido; essa última correção foi aplicada após a rodada completa e ainda requer novo scan específico.
7. Áreas de toque móveis ampliadas para 40px nos controles comuns, mantendo componentes e ações existentes.

## Testes
- **179 testes ativos aprovados**, zero falhas (29 arquivos executados incluindo dependências das suítes); regras comerciais e seleção visual preservadas.
- Axe WCAG A/AA aplicado às áreas principais das 26 páginas. Na última rodada completa, **25 de 26 páginas sem apontamentos de contraste**; Tarefas apresentou os sete badges descritos acima, posteriormente corrigidos em CSS, sem confirmação de novo scan.
- Inspeção de imagens confirmou cabeçalhos CRM/Comissões e textos do funil corrigidos.
- A rodada adicional de modais, erro induzido, vazio e confirmação não terminou dentro da janela disponível; não declarada como aprovada. A revisão anterior havia conferido menu e janela de vínculo, mas não substitui esta lacuna.
- Compilação automática deve ser conferida na prévia; os arquivos de observabilidade não trouxeram novo registro nesta etapa, portanto não foi afirmado novo resultado de compilação.

## Pendências antes de aprovação final
- Apontamentos de acessibilidade anteriores em várias páginas: botões/links sem nome acessível, seletores sem nome, campos sem rótulo em Reuniões/Anamneses e regiões roláveis sem foco em Comissões/Tarefas. Não resolvidos por esta mudança exclusivamente visual; exigem revisão semântica dos controles, sem alterar permissões ou operações.
- Logo existente não carrega também no original; não substituído para evitar mudança fora do modo isolado.
- Homologar todos os modais, menus contextuais, teclado, mensagens de erro/vazio/carregamento e confirmação de ações, sem operações reais. Não acionados pagamentos, importações, recalcular comissões, envios ou vínculos.
- Sessão comercial limitada não disponível; nenhuma conta criada, privilégio elevado ou permissão modificada.
- Usuário ainda precisa aprovar o visual; não substituir original nem publicar automaticamente.

## Preservação
Somente CSS condicionado ao modo de teste e atributos de apresentação em páginas existentes foram alterados. Nenhuma modificação de banco, migração, função, integração, credencial, autenticação, permissão, cálculo, automação ou registro.