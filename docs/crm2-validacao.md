# EVO CLUB CRM 2.0 — validação da prévia

## Entrega
- Entrada `/design-system-teste`, botões “Testar CRM 2.0” e “Voltar ao visual original”; ativação direta com `?visual=crm2` em qualquer página, inclusive login.
- Preferência somente na sessão da aba. Navegar e recarregar preserva o teste; retorno elimina a preferência. Contexto novo abre no original. Não há configuração visual gravada no servidor.
- Tema centralizado, inclusive janelas Radix: Inter local, azul #315CFF, preto #05070D, fundo #F2F1ED, superfícies claras, raio zero, bordas finas, sem sombras decorativas ou gradientes; estados semânticos preservados.
- Conteúdo desktop usa 90% da área após menu; espaçamentos 8/12/20px, cartões e tabelas compactos, números destacados. Dashboard preserva fontes e cálculos; metas primeiro, indicadores depois, taxas/funil/diagnóstico. Em desktop intermediário os seis indicadores ocupam duas linhas para evitar palavras cortadas.
- Componentes, rotas e ações existentes reutilizados; apenas a entrada de teste foi acrescentada. Dashboards aposentados não foram reativados. Nenhuma biblioteca de dashboards adicional.

## Evidência
- Compilação automática: OK.
- Testes ativos invocados por caminhos explícitos: **179 aprovados**, zero falhas, incluindo cinco testes novos da preferência/navegação visual e regressões comerciais/permissões. A execução genérica `bun test src` também encontrou arquivos arquivados incompletos em `docs/frontend-package/preserved-current`; apresentou 201 aprovados, 22 falhas e dois erros nesses artefatos históricos (helpers ausentes). Não alterados para não reescrever evidência histórica.
- Sessão real já autorizada de administrador geral, Boa Viagem; sem criação ou alteração de contas. **26 caminhos × 3 tamanhos (1280, 768 e 390px)**: ausência de transbordamento horizontal de página e cartões com raio zero. `/financeiro` mantém redirecionamento existente para Contas a Pagar.
- Cobertura: Dashboard, CRM, Kanban, Clube de Indicações, Comissões, Operação, Operacional, Tarefas, Equipe, Escala, Reuniões, Cancelamentos, NPS Respostas, Anamneses, Estoque, Financeiro, Contas a Pagar, Folha, Ajuda de Custo, Segurança e PI, Dashboard Operacional, Usuários, Backups, Automações, EVO OPS e Dashboard NPS.
- Fluxo central: original → entrada de teste → ativar → Dashboard → navegar para Clube → retornar ao original; recarga e contexto independente confirmados.
- Menu móvel aberto e janela de vinculação real conferidos por imagem. Janela em 390px: x=7,8, largura=374,4, dentro da tela; fechada sem confirmação. Ajustado menu para não ficar encoberto pela barra de teste.
- Zero erros de execução nas duas rodadas de cobertura. Nenhuma escrita de tabelas solicitada durante a validação (proteção do transporte contra gravações permaneceu sem ocorrências). Nenhum dado fictício de negócio fornecido às telas.

## Limites e pendências
- Tema aplicado globalmente, mas a inspeção humana não cobriu cada subpágina, gráfico, menu contextual, aba e estado condicional. Aprovação visual final e revisão desses estados permanecem necessárias; não declarar homologação exaustiva.
- Login e formulários públicos herdam o tema quando ativado, mas seus fluxos de envio não foram exercitados para evitar alterações reais. Importações, pagamentos, envios, exclusões e confirmações não foram acionados.
- Sessão comercial limitada não disponível nesta etapa; permissões não foram alteradas nem novamente homologadas em perfis reais distintos. Testes de regras existentes passaram.
- O logo existente falhou no carregamento também no visual original; ativo não substituído nesta mudança. Revisar a origem do ativo separadamente antes de aprovação final.
- A identidade segue o guia fornecido e o reaproveitamento shadcn; não houve inspeção ou alteração do projeto EVO OS.
- Percentuais de redução de espaços não foram medidos como comparação global de todas as páginas; foram implementados espaçamentos explícitos e largura de 90% medida no Dashboard.
- **Não publicado e não incorporado como padrão**. Banco, funções, integrações, credenciais, permissões e cálculos não foram modificados.

## Reversão
“Voltar ao visual original” remove o atributo de tema e a preferência da sessão imediatamente, sem reverter dados ou autenticação. O visual original continua padrão para quem não ativar o teste.