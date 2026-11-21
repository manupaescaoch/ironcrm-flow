# Contrato de conexão EVO OS → EVO CRM — 21/11/2026

## Configurado e validado no CRM

- Chave compartilhada exclusiva salva pelo formulário seguro como `EVO_CRM_INDICACOES_EXPORT_KEY`, com opção de geração forte; valor não lido, exibido ou copiado para arquivos.
- Escopo salvo e validado para os três slugs aceitos pelo código: `setubal,boa_viagem,madalena`. O campo do servidor é `EVO_CRM_INDICACOES_EXPORT_UNIDADES`.
- Somente a função existente `evo-os-formularios` implantada. Nenhuma outra integração, função ou frontend publicado. A ação antiga de push de benefícios permanece aposentada (410), sem reativação de escrita financeira.
- A exportação exige evidência humana expressa persistida, com usuário/identidades/unidade consistentes e matrícula; não basta nome ou carimbo antigo. IDs ABC sempre ausentes/não verificados.

## Endpoint e autenticação

**Função:** `evo-os-formularios`.
**Método:** `POST`.
**Caminho do serviço:** `/functions/v1/evo-os-formularios`.
**Cabeçalho:** `x-evo-token`, cujo valor vem exclusivamente de `EVO_CRM_INDICACOES_EXPORT_KEY` no servidor OS.
**Content-Type:** `application/json`.

O host é o do serviço do CRM, não o domínio do frontend nem a página `/indicacoes`. Reaproveitar somente o endereço completo já cadastrado no OS para leitura de Formulários, se existir; não reaproveitar a chave. Caso o endereço ainda não esteja cadastrado, obtê-lo na configuração da função no Lovable Cloud e salvá-lo privadamente no OS. Não inventar host, encaminhador ou rota do aplicativo. Este contrato não reproduz endereços internos da infraestrutura.

**Secret esperado no destino OS:** `EVO_CRM_INDICACOES_EXPORT_KEY`, contendo a mesma chave gerada no formulário seguro do CRM. O nome sugerido para armazenar privadamente o endereço completo no OS é `EVO_CRM_INDICACOES_EXPORT_URL`; não se afirma que esse campo já exista no OS.

A chamada hospedada foi validada sem outro cabeçalho de autenticação. Não enviar a chave ao navegador, URL/querystring ou logs; não usar chave de Marketing, Formulários ou Benefícios como fallback. O token de exportação não abre NPS/Cancelamento nem permite publicação/cálculo de benefícios.

## Pedido

```json
{
  "acao": "exportar_indicacoes_confirmadas",
  "unidade": "setubal",
  "periodo_inicio": "2026-01-01",
  "periodo_fim": "2026-11-21"
}
```

Uma unidade por pedido (`setubal`, `boa_viagem` ou `madalena`), intervalo inclusivo máximo de 366 dias pelo horário de Recife. Datas filtram `data_interacao`; vínculo posterior de um legado exige que o consumidor releia o período histórico pertinente, não apenas o dia atual. Paginação das leituras é interna; resposta contém o conjunto completo do período solicitado. Identidade estável de registro é `interacao_id`; consumidor pode deduplicar por essa chave sem gravar descontos no CRM.

## Resposta mínima

Objeto v1 com unidade, identificador da unidade, período, fuso, data da leitura, `total_indicacoes`, `indicacoes[]` e `identidade_abc: nao_verificada`.

Cada item contém `interacao_id`, `unidade_id`, `lead_indicado_id`, `indicador_lead_id`, `data_interacao`, `data_matricula`, `vinculada_em`, `status_conciliacao: vinculada`, `indicador_abc_id: null`, `indicado_abc_id: null`, `identidade_abc: nao_verificada`.

Não exporta os 150 pendentes, nomes, telefones, email, texto antigo ou anotações de evidência. Não calcula ou exporta percentuais, cobranças, segundo débito ou elegibilidade ABC. OS deve obter a identificação e evidência ABC oficialmente, sem associação automática por nome/telefone.

Hoje as três respostas autenticadas têm `indicacoes: []` e `total_indicacoes: 0`: **zero vínculos comerciais exportáveis**, não desconto 0% ou conferência realizada.

## Erros

401 sem chave/chave errada/chave de outra área. 400 contrato/unidade inválidos. 403 unidade ativa não autorizada pelo escopo do servidor. 503 consulta indisponível. Não converter erro em sincronização bem-sucedida ou benefício zero. Auditoria central registra status/resultado sem credenciais nem payload pessoal.

## Testes e limites

- 46 testes locais aprovados: 27 Deno (exportação, isolamento, contrato legado e aposentadoria do push) + 19 Bun (evidência humana e regras locais).
- 11 verificações hospedadas: três unidades 200/vazias; sem chave, errada, Formulários, Benefícios e Comercial = 401; unidade fora do contrato = 400; chave de exportação tentando ler NPS = 401; push aposentado com chave de Formulários = 410.
- Marketing: chave fictícia apenas no teste isolado recusada; nenhum secret de Marketing real identificado neste CRM para teste cruzado hospedado. Não declarar chave real de Marketing homologada.
- Nove chamadas da ação de exportação confirmadas na auditoria central: três 200, uma 400 e cinco 401. Não foram registrados valores de chave ou dados pessoais.
- Depois das chamadas: 150 registros antigos intactos, 150 pendentes, zero vinculados, zero evidências novas. Build automático OK. Nenhuma confirmação humana automática, alteração de cobrança ou publicação.

## Pendências para o OS

1. Salvar a mesma chave no servidor OS pelo canal seguro e configurar o endereço completo da função existente. Esta sessão não configura o outro projeto nem garante que a chave foi copiada.
2. Implementar/homologar o consumidor OS com pedido acima e tratamento de erros, somente leitura; teste realizado aqui valida o serviço CRM, não uma chamada iniciada pelo OS.
3. Equipe comercial confirmar vínculos legítimos e OS obter identidades ABC oficiais; não criar exemplos reais para preencher exportação. Sem vínculos confirmados, retorno vazio é correto.
4. Conferências e cálculos permanecem no OS. A ausência de sessão comercial autorizada para homologar a interface continua uma pendência independente; frontend não foi publicado.