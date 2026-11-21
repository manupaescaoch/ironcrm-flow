# Clube de Indicações — retorno EVO OS → CRM

## Estado da entrega

CRM preparado na prévia. Nenhuma função implantada, SQL aplicado, credencial alterada ou publicação realizada nesta solicitação. O projeto EVO OS informado não está acessível às ferramentas deste workspace; consulta do snapshot recusada. Não foi possível verificar seu cálculo, fonte ABC EVO, sincronizador ou contrato atual de retorno. As etapas do EVO OS e a ativação real permanecem pendentes; isto não é uma integração ponta a ponta concluída.

## Responsabilidades

- EVO OS calcula 5% acumulativos por indicação elegível, verifica o segundo débito e a permanência ativa do indicado na ABC EVO, preserva seu histórico e comunica falhas. Não alterar cobranças como consequência deste contrato.
- CRM preserva nomes legados e vínculo manual por UUID, mostra apenas os percentuais oficiais recebidos e não calcula elegibilidade ou benefícios. Nenhum novo acesso administrativo ao OS é concedido.
- Indicações sem vínculo ficam pendentes; não resolver identidade pelo nome. O OS deve conciliar identidade ABC EVO no próprio projeto.

## Transporte candidato

Reusar a função existente `evo-os-formularios`, POST, com o mesmo `x-evo-token` / secret `EVO_FORMS_PAINEL_TOKEN`, apenas entre servidores. Não adicionar endpoint, URL inventada, novo segredo ou chamada do navegador ao EVO OS. A ação abaixo é independente de `tipo: indicacoes`; Cancelamento, NPS, `todos` e leitura comercial permanecem compatíveis.

```json
{
  "acao": "sincronizar_beneficios",
  "versao": 1,
  "sincronizacao_id": "UUID_NOVO_POR_EVENTO",
  "unidade_id": "UUID_DA_UNIDADE_NO_CRM",
  "status": "sucesso",
  "conferido_em": "2026-11-21T10:00:00-03:00",
  "valido_ate": "2026-11-22T10:00:00-03:00",
  "resultados": [{
    "indicador_lead_id": "UUID_DO_INDICADOR_NO_CRM",
    "percentual_vigente": 5,
    "percentual_futuro": 10,
    "indicados": [{
      "interacao_id": "UUID_DA_MATRICULA_COM_INDICACAO",
      "lead_indicado_id": "UUID_DO_INDICADO_NO_CRM",
      "status": "carencia",
      "percentual": 5
    }]
  }]
}
```

O exemplo é estrutural, não uma conferência real: totais vêm do OS e não são recalculados pelo CRM. `percentual_futuro` deve ser o total projetado oficial (vigente + benefícios em carência), não um incremento a somar na tela; confirmar essa semântica no OS antes da ativação. Totais não negativos em múltiplos de 5, sem teto comercial inventado. Situações: `elegivel` e `carencia` correspondem a 5%; `inativo` e `pendente_conferencia` a 0%. A carência não é comprovada pelo CRM: cabe ao OS verificar os débitos. `valido_ate` é obrigatório e definido pela origem, sem prazo de desatualização presumido no CRM.

Snapshot de sucesso deve ser completo por unidade e incluir todas as matrículas com vínculo consolidado. Limites: 500 indicadores, 500 indicados por indicador, 2000 indicações por evento. Unidade acima dos limites exige discutir paginação transacional antes de ativar — não dividir o snapshot arbitrariamente. Até lá, enviar falha `conferencia_incompleta`.

Falha da origem, com outro UUID de evento:

```json
{
  "acao": "sincronizar_beneficios",
  "versao": 1,
  "sincronizacao_id": "UUID_DO_EVENTO_DE_FALHA",
  "unidade_id": "UUID_DA_UNIDADE_NO_CRM",
  "status": "falha",
  "motivo": "abc_indisponivel"
}
```

Motivos aceitos: `abc_indisponivel`, `identidade_pendente`, `conferencia_incompleta`, `erro_sincronizacao`. Não enviar erros livres, dados bancários, documentos ou chaves. Uma falha preserva o último sucesso. Se a comunicação nem chegar ao CRM, registrar a falha no OS e manter o evento para retry. O CRM identifica vencimento pela validade do último sucesso.

## Persistência e segurança

- Candidato SQL em `recebimento.sql`, fora do histórico automático de migrations: tabela de snapshots append-only, leitura por vínculo de unidade ou papel admin do servidor, restrição adicional do aceite/sessão e nenhuma escrita por funcionários ou admins.
- RPC executável somente pelo serviço, valida unidade ativa, matrícula/indicado/indicador por identidade e unidade, snapshot completo, datas e ordem. Serialização por unidade; ID idêntico+conteúdo idêntico responde `duplicada: true`; ID reaproveitado com outro conteúdo dá 409. Conferência antiga/mesmo horário novo ID recusada (400), sem substituir a atual.
- Função valida schema fechado, autentica antes de escrever e registra cada tentativa na tabela central `integracao_requisicoes` (retenção já existente de 90 dias), sem payload, chave ou dados dos alunos. Snapshots de benefícios não são apagados por essa limpeza.
- Retries da origem devem manter UUID, datas e corpo original, com espera progressiva. Não repetir 400/409 sem corrigir a causa. Não criar outro job no CRM.
- Navegador consulta apenas o banco do CRM; chave por usuário/unidade; último sucesso e última tentativa lidos separadamente; período comercial não recorta benefício vigente. Botão consulta somente o espelho, sem disparar ABC EVO, mensagens ou cobrança.

## Ativação pendente

1. No projeto EVO OS, inspecionar o Clube existente e adequar este candidato ao contrato real, confirmar identidade das unidades e semântica dos totais, regras de segundo débito/ativo e validade. Reusar sincronizador existente se houver.
2. Resolver cobertura comercial de Aflitos/Santa Cruz: leitura atual só mapeia Boa Viagem/Madalena/Setúbal. Não alterar o legado de Cancelamento/NPS incidentalmente. O recebimento candidato aceita UUID de qualquer unidade ativa, mas isso não fornece ao OS a origem ausente.
3. Aplicar SQL pelo fluxo de migração, implantar somente a atualização da função existente e ativar retorno no OS de forma coordenada. Nunca implantar função antes do SQL.
4. Homologar chave correta/ausente/errada, UUIDs reais conciliados, carência, ativo/inativo, reenvio, falha, dados vencidos, dois perfis e duas unidades; conferir leitura de volta no CRM. Não usar cobrança ou mensagens como teste.
5. Publicar a página apenas após essa homologação e autorização.

## Verificação realizada

- 10 testes Bun: origem preservada, consulta dos percentuais oficiais, isolamento, ausência, vencimento e falha.
- 18 testes Deno: autenticação, payload/status/5%, auditoria sem dados privados, erros e regressões Cancelamento/NPS/indicações.
- 9 testes PostgreSQL isolado (PGlite): persistência real local, idempotência, conflitos, eventos antigos, vínculo/unidade, snapshot completo, falha sem apagar sucesso, RLS/aceite e histórico imutável.
- Navegador com sessão real: página em Aflitos e Boa Viagem (43 registros comerciais na última), busca, consulta, computador/celular sem overflow e sem erros de execução observados. Trocar unidade mantém a navegação existente para Dashboard; voltar a `/indicacoes` exibe a unidade selecionada.
- Retorno oficial ensaiado com transporte fictício somente no navegador: 5% vigente, 10% futuro, indicação em carência 5%. Sem gravação real. Não comprova ABC EVO nem integração real OS→CRM.
- Compilação automática sem erros. Logo do cabeçalho não resolveu no ambiente de teste; preexistente e fora do escopo.