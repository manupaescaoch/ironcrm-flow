# Risco residual: consulta de papéis (has_role)

- **O que é:** um usuário logado consegue perguntar ao servidor se outra pessoa tem determinado papel (sim/não).
- **Gravidade:** média/baixa. Não revela dados pessoais, não concede acesso e exige o identificador interno da outra pessoa, que não é exibido a usuários comuns.
- **Por que não foi alterado:** a mesma checagem é usada por dezenas de regras de acesso do banco e funções do servidor. Restringi-la sem comprovar cada chamador poderia bloquear acessos legítimos.
- **Contenções já ativas:** a outra consulta de papéis (`get_user_role`) só responde sobre o próprio usuário ou para admins; a listagem de usuários mostra só colegas das unidades em comum, sem telefone ou notas.
- **Caminho para eliminar:** criar uma versão interna usada pelas regras de acesso e restringir a versão exposta, depois de testar cada chamador.
