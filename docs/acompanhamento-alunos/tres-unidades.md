# Gestão de Alunos — três unidades

22/11/2026. Escopo API Key ampliado para Setúbal, Boa Viagem e Madalena pelo catálogo oficial existente. Servidor mantém validação de usuário ativo, sessão persistida, papéis, páginas, unidade e termo antes e depois da leitura. Nenhum direito CRM é concedido pela autorização do EVO OS.

- `acompanhamento-oauth` implantado; chave, controles de ativação, ES256 e endpoints preservados.
- Página existente e redirecionamento `/acompanhamento-alunos` → `/gestao-alunos` preservados, assim como título/menu, cinco abas e mapa de calor.
- Componente já remonta por usuário/unidade; pedidos atrasados são abortados e descartados. Não foi necessária alteração de apresentação.
- Somente testes novos de escopo executados: 7 aprovados, 66 asserções; incluem os cinco seletores por unidade, negação sem permissão CRM, deduplicação, revogação e unidade não mapeada. Testes antigos ajustados ao escopo atual, sem repetir sua execução.
- Navegador com sessão injetada: três unidades, cinco seletores por unidade, redirecionamento, filtro de busca reiniciado e ausência de registros da unidade anterior. Transporte CRM interceptado com respostas sintéticas; zero consultas reais OS, zero erros JavaScript. Compilação automática OK.
- **Dados reais de Boa Viagem/Madalena não homologados:** sessão injetada não contém `session_id`; não foi contornada nem substituída. Conferência conectada exige sessão válida no navegador do usuário, selecionando cada unidade e abrindo as cinco abas.

Nenhum dado de aluno alterado, chave criada ou interface publicada. Implantação de função compartilhada não equivale à publicação da página.