export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      acompanhamento_oauth_concessoes: {
        Row: {
          cifra: string | null
          expira: string
          revogada_em: string | null
          unidade: string
          unidade_os: string
          usuario: string
          usuario_os: string
        }
        ComputedFields: never
        Insert: {
          cifra?: string | null
          expira: string
          revogada_em?: string | null
          unidade: string
          unidade_os: string
          usuario: string
          usuario_os: string
        }
        Update: {
          cifra?: string | null
          expira?: string
          revogada_em?: string | null
          unidade?: string
          unidade_os?: string
          usuario?: string
          usuario_os?: string
        }
        Relationships: []
      }
      acompanhamento_oauth_config: {
        Row: {
          callback_homologado: boolean
          client_id: string | null
          leitura_habilitada: boolean
          oauth_habilitado: boolean
          singleton: boolean
        }
        ComputedFields: never
        Insert: {
          callback_homologado?: boolean
          client_id?: string | null
          leitura_habilitada?: boolean
          oauth_habilitado?: boolean
          singleton?: boolean
        }
        Update: {
          callback_homologado?: boolean
          client_id?: string | null
          leitura_habilitada?: boolean
          oauth_habilitado?: boolean
          singleton?: boolean
        }
        Relationships: []
      }
      acompanhamento_oauth_estados: {
        Row: {
          consumido_em: string | null
          expira: string
          hash: string
          segredo: string
          sessao: string
          unidade: string
          usuario: string
        }
        ComputedFields: never
        Insert: {
          consumido_em?: string | null
          expira: string
          hash: string
          segredo: string
          sessao: string
          unidade: string
          usuario: string
        }
        Update: {
          consumido_em?: string | null
          expira?: string
          hash?: string
          segredo?: string
          sessao?: string
          unidade?: string
          usuario?: string
        }
        Relationships: []
      }
      acompanhamento_oauth_unidades: {
        Row: {
          aprovado_em: string
          aprovado_por: string
          ativo: boolean
          unidade_crm: string
          unidade_os: string
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string
          aprovado_por: string
          ativo?: boolean
          unidade_crm: string
          unidade_os: string
        }
        Update: {
          aprovado_em?: string
          aprovado_por?: string
          ativo?: boolean
          unidade_crm?: string
          unidade_os?: string
        }
        Relationships: [
          {
            foreignKeyName: "acompanhamento_oauth_unidades_unidade_crm_fkey"
            columns: ["unidade_crm"]
            isOneToOne: true
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      acompanhamento_oauth_usuarios: {
        Row: {
          aprovado_em: string
          aprovado_por: string
          ativo: boolean
          crm_user_ref: string
          usuario_crm: string
          usuario_os: string
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string
          aprovado_por: string
          ativo?: boolean
          crm_user_ref: string
          usuario_crm: string
          usuario_os: string
        }
        Update: {
          aprovado_em?: string
          aprovado_por?: string
          ativo?: boolean
          crm_user_ref?: string
          usuario_crm?: string
          usuario_os?: string
        }
        Relationships: []
      }
      agente_atendimentos: {
        Row: {
          agente_id: string
          aluno_id: string | null
          canal: string
          created_at: string
          dia_experimental: string | null
          experimental_solicitada: boolean
          horario_experimental: string | null
          horario_treino: string | null
          id: string
          lead_id: string | null
          nome: string | null
          objetivo: string | null
          plano_indicado: string | null
          primeira_interacao_at: string | null
          resumo_conversa: string | null
          status: string
          telefone: string | null
          ultima_interacao_at: string | null
          unidade_id: string
          unidade_interesse: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agente_id: string
          aluno_id?: string | null
          canal?: string
          created_at?: string
          dia_experimental?: string | null
          experimental_solicitada?: boolean
          horario_experimental?: string | null
          horario_treino?: string | null
          id?: string
          lead_id?: string | null
          nome?: string | null
          objetivo?: string | null
          plano_indicado?: string | null
          primeira_interacao_at?: string | null
          resumo_conversa?: string | null
          status?: string
          telefone?: string | null
          ultima_interacao_at?: string | null
          unidade_id: string
          unidade_interesse?: string | null
          updated_at?: string
        }
        Update: {
          agente_id?: string
          aluno_id?: string | null
          canal?: string
          created_at?: string
          dia_experimental?: string | null
          experimental_solicitada?: boolean
          horario_experimental?: string | null
          horario_treino?: string | null
          id?: string
          lead_id?: string | null
          nome?: string | null
          objetivo?: string | null
          plano_indicado?: string | null
          primeira_interacao_at?: string | null
          resumo_conversa?: string | null
          status?: string
          telefone?: string | null
          ultima_interacao_at?: string | null
          unidade_id?: string
          unidade_interesse?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agente_atendimentos_agente_id_fkey"
            columns: ["agente_id"]
            isOneToOne: false
            referencedRelation: "agentes_atendimento"
            referencedColumns: ["id"]
          },
        ]
      }
      agente_mensagens: {
        Row: {
          atendimento_id: string
          conteudo: string
          created_at: string
          external_message_id: string | null
          id: string
          role: string
          unidade_id: string
        }
        ComputedFields: never
        Insert: {
          atendimento_id: string
          conteudo: string
          created_at?: string
          external_message_id?: string | null
          id?: string
          role: string
          unidade_id: string
        }
        Update: {
          atendimento_id?: string
          conteudo?: string
          created_at?: string
          external_message_id?: string | null
          id?: string
          role?: string
          unidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agente_mensagens_atendimento_id_fkey"
            columns: ["atendimento_id"]
            isOneToOne: false
            referencedRelation: "agente_atendimentos"
            referencedColumns: ["id"]
          },
        ]
      }
      agentes_atendimento: {
        Row: {
          atualizado_por: string | null
          canal: string
          configuracao_experimental: NonNullable<Json>
          created_at: string
          criado_por: string | null
          descricao: string | null
          gatilho_ativacao: string | null
          id: string
          mensagem_inicial: string | null
          mensagem_pos_solicitacao: string | null
          nome: string
          prompt: string | null
          regras: NonNullable<Json>
          status: string
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          atualizado_por?: string | null
          canal?: string
          configuracao_experimental?: NonNullable<Json>
          created_at?: string
          criado_por?: string | null
          descricao?: string | null
          gatilho_ativacao?: string | null
          id?: string
          mensagem_inicial?: string | null
          mensagem_pos_solicitacao?: string | null
          nome?: string
          prompt?: string | null
          regras?: NonNullable<Json>
          status?: string
          unidade_id: string
          updated_at?: string
        }
        Update: {
          atualizado_por?: string | null
          canal?: string
          configuracao_experimental?: NonNullable<Json>
          created_at?: string
          criado_por?: string | null
          descricao?: string | null
          gatilho_ativacao?: string | null
          id?: string
          mensagem_inicial?: string | null
          mensagem_pos_solicitacao?: string | null
          nome?: string
          prompt?: string | null
          regras?: NonNullable<Json>
          status?: string
          unidade_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      agentes_atendimento_versoes: {
        Row: {
          agente_id: string
          configuracao_experimental: NonNullable<Json>
          created_at: string
          criado_por: string | null
          criado_por_nome: string | null
          descricao: string | null
          id: string
          mensagem_inicial: string | null
          mensagem_pos_solicitacao: string | null
          nome: string | null
          prompt: string | null
          regras: NonNullable<Json>
          status: string | null
          unidade_id: string
        }
        ComputedFields: never
        Insert: {
          agente_id: string
          configuracao_experimental?: NonNullable<Json>
          created_at?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          descricao?: string | null
          id?: string
          mensagem_inicial?: string | null
          mensagem_pos_solicitacao?: string | null
          nome?: string | null
          prompt?: string | null
          regras?: NonNullable<Json>
          status?: string | null
          unidade_id: string
        }
        Update: {
          agente_id?: string
          configuracao_experimental?: NonNullable<Json>
          created_at?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          descricao?: string | null
          id?: string
          mensagem_inicial?: string | null
          mensagem_pos_solicitacao?: string | null
          nome?: string | null
          prompt?: string | null
          regras?: NonNullable<Json>
          status?: string | null
          unidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agentes_atendimento_versoes_agente_id_fkey"
            columns: ["agente_id"]
            isOneToOne: false
            referencedRelation: "agentes_atendimento"
            referencedColumns: ["id"]
          },
        ]
      }
      anamneses_experimental: {
        Row: {
          condicao_saude_descricao: string | null
          created_at: string
          data_nascimento: string | null
          dias_semana: string | null
          frequencia_atual: string | null
          historico: string | null
          id: string
          lead_id: string
          lesao_descricao: string | null
          nome: string | null
          notificacao_tentativas: number
          notificacao_ultimo_erro: string | null
          notificado_em: string | null
          objetivo: string | null
          observacoes: string | null
          obstaculo: string | null
          preenchido_por: string | null
          preferencia_horario: string[] | null
          tem_condicao_saude: boolean | null
          tem_lesao: boolean | null
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          condicao_saude_descricao?: string | null
          created_at?: string
          data_nascimento?: string | null
          dias_semana?: string | null
          frequencia_atual?: string | null
          historico?: string | null
          id?: string
          lead_id: string
          lesao_descricao?: string | null
          nome?: string | null
          notificacao_tentativas?: number
          notificacao_ultimo_erro?: string | null
          notificado_em?: string | null
          objetivo?: string | null
          observacoes?: string | null
          obstaculo?: string | null
          preenchido_por?: string | null
          preferencia_horario?: string[] | null
          tem_condicao_saude?: boolean | null
          tem_lesao?: boolean | null
          unidade_id: string
          updated_at?: string
        }
        Update: {
          condicao_saude_descricao?: string | null
          created_at?: string
          data_nascimento?: string | null
          dias_semana?: string | null
          frequencia_atual?: string | null
          historico?: string | null
          id?: string
          lead_id?: string
          lesao_descricao?: string | null
          nome?: string | null
          notificacao_tentativas?: number
          notificacao_ultimo_erro?: string | null
          notificado_em?: string | null
          objetivo?: string | null
          observacoes?: string | null
          obstaculo?: string | null
          preenchido_por?: string | null
          preferencia_horario?: string[] | null
          tem_condicao_saude?: boolean | null
          tem_lesao?: boolean | null
          unidade_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      app_config: {
        Row: {
          chave: string
          created_at: string
          updated_at: string
          valor: string
        }
        ComputedFields: never
        Insert: {
          chave: string
          created_at?: string
          updated_at?: string
          valor: string
        }
        Update: {
          chave?: string
          created_at?: string
          updated_at?: string
          valor?: string
        }
        Relationships: []
      }
      btg_dda_conexoes: {
        Row: {
          atualizado_por: string | null
          cnpj: string
          conectado_em: string | null
          tokens_cifrados: string | null
          ultima_consulta_em: string | null
          ultimo_erro: string | null
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          atualizado_por?: string | null
          cnpj: string
          conectado_em?: string | null
          tokens_cifrados?: string | null
          ultima_consulta_em?: string | null
          ultimo_erro?: string | null
          unidade_id: string
          updated_at?: string
        }
        Update: {
          atualizado_por?: string | null
          cnpj?: string
          conectado_em?: string | null
          tokens_cifrados?: string | null
          ultima_consulta_em?: string | null
          ultimo_erro?: string | null
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "btg_dda_conexoes_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: true
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      btg_dda_oauth_estados: {
        Row: {
          cnpj: string
          consumido_em: string | null
          created_at: string
          expira_em: string
          id: string
          state_hash: string
          unidade_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cnpj: string
          consumido_em?: string | null
          created_at?: string
          expira_em: string
          id?: string
          state_hash: string
          unidade_id: string
          user_id: string
        }
        Update: {
          cnpj?: string
          consumido_em?: string | null
          created_at?: string
          expira_em?: string
          id?: string
          state_hash?: string
          unidade_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "btg_dda_oauth_estados_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      cancelamento_observacoes: {
        Row: {
          created_at: string
          id: string
          solicitacao_id: string
          texto: string
          user_id: string
          usuario_nome: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          solicitacao_id: string
          texto: string
          user_id?: string
          usuario_nome?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          solicitacao_id?: string
          texto?: string
          user_id?: string
          usuario_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cancelamento_observacoes_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "cancelamento_solicitacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      cancelamento_solicitacoes: {
        Row: {
          aceita_contato_antes: boolean | null
          aceita_contato_futuro: boolean | null
          acompanhamento: string | null
          created_at: string
          ddi: string
          detalhamento: string | null
          evitaria_saida: string | null
          evolucao: string | null
          fator_escolha: string | null
          id: string
          motivos: string[]
          nome: string
          nota: number | null
          plano: string | null
          pontos_positivos: string | null
          problemas: string[]
          proxima_escolha: string | null
          solucoes_retencao: string[]
          status: string
          telefone: string
          telegram_enviado: boolean
          unidade: string
          unidade_id: string | null
          updated_at: string
          vai_treinar_outro_local: string | null
        }
        ComputedFields: never
        Insert: {
          aceita_contato_antes?: boolean | null
          aceita_contato_futuro?: boolean | null
          acompanhamento?: string | null
          created_at?: string
          ddi?: string
          detalhamento?: string | null
          evitaria_saida?: string | null
          evolucao?: string | null
          fator_escolha?: string | null
          id?: string
          motivos?: string[]
          nome: string
          nota?: number | null
          plano?: string | null
          pontos_positivos?: string | null
          problemas?: string[]
          proxima_escolha?: string | null
          solucoes_retencao?: string[]
          status?: string
          telefone: string
          telegram_enviado?: boolean
          unidade: string
          unidade_id?: string | null
          updated_at?: string
          vai_treinar_outro_local?: string | null
        }
        Update: {
          aceita_contato_antes?: boolean | null
          aceita_contato_futuro?: boolean | null
          acompanhamento?: string | null
          created_at?: string
          ddi?: string
          detalhamento?: string | null
          evitaria_saida?: string | null
          evolucao?: string | null
          fator_escolha?: string | null
          id?: string
          motivos?: string[]
          nome?: string
          nota?: number | null
          plano?: string | null
          pontos_positivos?: string | null
          problemas?: string[]
          proxima_escolha?: string | null
          solucoes_retencao?: string[]
          status?: string
          telefone?: string
          telegram_enviado?: boolean
          unidade?: string
          unidade_id?: string | null
          updated_at?: string
          vai_treinar_outro_local?: string | null
        }
        Relationships: []
      }
      contas_pagar: {
        Row: {
          agencia: string | null
          aprovado_em: string | null
          aprovado_por_nome: string | null
          baixa_observacoes: string | null
          baixa_origem: string | null
          baixado_em: string | null
          baixado_por: string | null
          baixado_por_nome: string | null
          banco: string | null
          btg_dda_id: string | null
          cancelado_em: string | null
          cancelado_por_nome: string | null
          categoria: string | null
          categoria_oficial_id: string | null
          categoria_oficial_nome: string | null
          categoria_oficial_tipo: string | null
          centro_custo: string | null
          chave_nfe: string | null
          chave_pix: string | null
          codigo_barras: string | null
          codigo_pix: string | null
          competencia: string | null
          comprovante_url: string | null
          conciliacao_notificado_em: string | null
          conciliacao_status: string
          conciliacao_sugestoes: string[] | null
          conciliado_em: string | null
          conciliado_por_nome: string | null
          conferencia_status: string | null
          conferido_em: string | null
          conferido_por_nome: string | null
          conta_bancaria: string | null
          created_at: string
          created_by: string | null
          created_by_nome: string | null
          data_emissao: string | null
          data_pagamento: string | null
          data_pagamento_prevista: string | null
          data_vencimento: string
          deleted_at: string | null
          desconto: number
          descricao: string
          diferenca_classificacao: string | null
          documento_url: string | null
          documentos_fiscais: string[]
          favorecido: string | null
          forma_pagamento: string | null
          forma_pagamento_baixa: string | null
          fornecedor: string | null
          fornecedor_documento: string | null
          fornecedor_id: string | null
          fornecedor_validar: boolean
          id: string
          import_key: string | null
          juros: number
          linha_digitavel: string | null
          link_pagamento: string | null
          multa: number
          numero_fatura: string | null
          observacoes: string | null
          origem: string
          pagador_cnpj: string | null
          prioridade: string
          reagendado_em: string | null
          reagendado_por_nome: string | null
          recebido_em: string | null
          status: string
          telegram_remetente: string | null
          transacao_bancaria_id: string | null
          unidade_id: string
          updated_at: string
          valor: number
          valor_debitado: number | null
          valor_pago: number | null
        }
        ComputedFields: never
        Insert: {
          agencia?: string | null
          aprovado_em?: string | null
          aprovado_por_nome?: string | null
          baixa_observacoes?: string | null
          baixa_origem?: string | null
          baixado_em?: string | null
          baixado_por?: string | null
          baixado_por_nome?: string | null
          banco?: string | null
          btg_dda_id?: string | null
          cancelado_em?: string | null
          cancelado_por_nome?: string | null
          categoria?: string | null
          categoria_oficial_id?: string | null
          categoria_oficial_nome?: string | null
          categoria_oficial_tipo?: string | null
          centro_custo?: string | null
          chave_nfe?: string | null
          chave_pix?: string | null
          codigo_barras?: string | null
          codigo_pix?: string | null
          competencia?: string | null
          comprovante_url?: string | null
          conciliacao_notificado_em?: string | null
          conciliacao_status?: string
          conciliacao_sugestoes?: string[] | null
          conciliado_em?: string | null
          conciliado_por_nome?: string | null
          conferencia_status?: string | null
          conferido_em?: string | null
          conferido_por_nome?: string | null
          conta_bancaria?: string | null
          created_at?: string
          created_by?: string | null
          created_by_nome?: string | null
          data_emissao?: string | null
          data_pagamento?: string | null
          data_pagamento_prevista?: string | null
          data_vencimento: string
          deleted_at?: string | null
          desconto?: number
          descricao: string
          diferenca_classificacao?: string | null
          documento_url?: string | null
          documentos_fiscais?: string[]
          favorecido?: string | null
          forma_pagamento?: string | null
          forma_pagamento_baixa?: string | null
          fornecedor?: string | null
          fornecedor_documento?: string | null
          fornecedor_id?: string | null
          fornecedor_validar?: boolean
          id?: string
          import_key?: string | null
          juros?: number
          linha_digitavel?: string | null
          link_pagamento?: string | null
          multa?: number
          numero_fatura?: string | null
          observacoes?: string | null
          origem?: string
          pagador_cnpj?: string | null
          prioridade?: string
          reagendado_em?: string | null
          reagendado_por_nome?: string | null
          recebido_em?: string | null
          status?: string
          telegram_remetente?: string | null
          transacao_bancaria_id?: string | null
          unidade_id: string
          updated_at?: string
          valor: number
          valor_debitado?: number | null
          valor_pago?: number | null
        }
        Update: {
          agencia?: string | null
          aprovado_em?: string | null
          aprovado_por_nome?: string | null
          baixa_observacoes?: string | null
          baixa_origem?: string | null
          baixado_em?: string | null
          baixado_por?: string | null
          baixado_por_nome?: string | null
          banco?: string | null
          btg_dda_id?: string | null
          cancelado_em?: string | null
          cancelado_por_nome?: string | null
          categoria?: string | null
          categoria_oficial_id?: string | null
          categoria_oficial_nome?: string | null
          categoria_oficial_tipo?: string | null
          centro_custo?: string | null
          chave_nfe?: string | null
          chave_pix?: string | null
          codigo_barras?: string | null
          codigo_pix?: string | null
          competencia?: string | null
          comprovante_url?: string | null
          conciliacao_notificado_em?: string | null
          conciliacao_status?: string
          conciliacao_sugestoes?: string[] | null
          conciliado_em?: string | null
          conciliado_por_nome?: string | null
          conferencia_status?: string | null
          conferido_em?: string | null
          conferido_por_nome?: string | null
          conta_bancaria?: string | null
          created_at?: string
          created_by?: string | null
          created_by_nome?: string | null
          data_emissao?: string | null
          data_pagamento?: string | null
          data_pagamento_prevista?: string | null
          data_vencimento?: string
          deleted_at?: string | null
          desconto?: number
          descricao?: string
          diferenca_classificacao?: string | null
          documento_url?: string | null
          documentos_fiscais?: string[]
          favorecido?: string | null
          forma_pagamento?: string | null
          forma_pagamento_baixa?: string | null
          fornecedor?: string | null
          fornecedor_documento?: string | null
          fornecedor_id?: string | null
          fornecedor_validar?: boolean
          id?: string
          import_key?: string | null
          juros?: number
          linha_digitavel?: string | null
          link_pagamento?: string | null
          multa?: number
          numero_fatura?: string | null
          observacoes?: string | null
          origem?: string
          pagador_cnpj?: string | null
          prioridade?: string
          reagendado_em?: string | null
          reagendado_por_nome?: string | null
          recebido_em?: string | null
          status?: string
          telegram_remetente?: string | null
          transacao_bancaria_id?: string | null
          unidade_id?: string
          updated_at?: string
          valor?: number
          valor_debitado?: number | null
          valor_pago?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "contas_pagar_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      contas_pagar_assistente_consultas: {
        Row: {
          created_at: string
          erro: string | null
          filtros: Json | null
          id: string
          pergunta: string
          status: string
          telegram_chat_id: number
          telegram_message_id: number
          telegram_user_id: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          erro?: string | null
          filtros?: Json | null
          id?: string
          pergunta: string
          status?: string
          telegram_chat_id: number
          telegram_message_id: number
          telegram_user_id: number
          user_id?: string | null
        }
        Update: {
          created_at?: string
          erro?: string | null
          filtros?: Json | null
          id?: string
          pergunta?: string
          status?: string
          telegram_chat_id?: number
          telegram_message_id?: number
          telegram_user_id?: number
          user_id?: string | null
        }
        Relationships: []
      }
      contas_pagar_envios: {
        Row: {
          conta_id: string
          created_at: string
          erro_msg: string | null
          grupo_destino: string | null
          id: string
          instancia_id: string | null
          mensagem_enviada: string | null
          proxima_tentativa_em: string | null
          status: string
          tentativas: number
          tipo_envio: string
          ultima_tentativa_em: string | null
          unidade_id: string
          updated_at: string
          zapi_message_id: string | null
        }
        ComputedFields: never
        Insert: {
          conta_id: string
          created_at?: string
          erro_msg?: string | null
          grupo_destino?: string | null
          id?: string
          instancia_id?: string | null
          mensagem_enviada?: string | null
          proxima_tentativa_em?: string | null
          status?: string
          tentativas?: number
          tipo_envio: string
          ultima_tentativa_em?: string | null
          unidade_id: string
          updated_at?: string
          zapi_message_id?: string | null
        }
        Update: {
          conta_id?: string
          created_at?: string
          erro_msg?: string | null
          grupo_destino?: string | null
          id?: string
          instancia_id?: string | null
          mensagem_enviada?: string | null
          proxima_tentativa_em?: string | null
          status?: string
          tentativas?: number
          tipo_envio?: string
          ultima_tentativa_em?: string | null
          unidade_id?: string
          updated_at?: string
          zapi_message_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contas_pagar_envios_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "contas_pagar"
            referencedColumns: ["id"]
          },
        ]
      }
      contas_pagar_historico: {
        Row: {
          acao: string
          campo: string | null
          conta_id: string
          created_at: string
          id: string
          user_id: string | null
          user_nome: string | null
          valor_anterior: string | null
          valor_novo: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          campo?: string | null
          conta_id: string
          created_at?: string
          id?: string
          user_id?: string | null
          user_nome?: string | null
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Update: {
          acao?: string
          campo?: string | null
          conta_id?: string
          created_at?: string
          id?: string
          user_id?: string | null
          user_nome?: string | null
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contas_pagar_historico_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "contas_pagar"
            referencedColumns: ["id"]
          },
        ]
      }
      contas_pagar_telegram_docs: {
        Row: {
          conta_id: string | null
          created_at: string
          dados: Json | null
          erro: string | null
          file_id: string
          file_name: string | null
          id: string
          mime_type: string | null
          prompt_message_id: number | null
          recebido_em: string
          remetente: string | null
          resultado: string | null
          status: string
          storage_path: string | null
          telegram_chat_id: number
          telegram_message_id: number
          telegram_user_id: number | null
          tentativas: number
          unidade_id: string | null
          unidade_metodo: string | null
          update_id: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          conta_id?: string | null
          created_at?: string
          dados?: Json | null
          erro?: string | null
          file_id: string
          file_name?: string | null
          id?: string
          mime_type?: string | null
          prompt_message_id?: number | null
          recebido_em?: string
          remetente?: string | null
          resultado?: string | null
          status?: string
          storage_path?: string | null
          telegram_chat_id: number
          telegram_message_id: number
          telegram_user_id?: number | null
          tentativas?: number
          unidade_id?: string | null
          unidade_metodo?: string | null
          update_id?: number | null
          updated_at?: string
        }
        Update: {
          conta_id?: string | null
          created_at?: string
          dados?: Json | null
          erro?: string | null
          file_id?: string
          file_name?: string | null
          id?: string
          mime_type?: string | null
          prompt_message_id?: number | null
          recebido_em?: string
          remetente?: string | null
          resultado?: string | null
          status?: string
          storage_path?: string | null
          telegram_chat_id?: number
          telegram_message_id?: number
          telegram_user_id?: number | null
          tentativas?: number
          unidade_id?: string | null
          unidade_metodo?: string | null
          update_id?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contas_pagar_telegram_docs_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "contas_pagar"
            referencedColumns: ["id"]
          },
        ]
      }
      contas_pagar_telegram_edicoes: {
        Row: {
          campo_aguardando: string | null
          conta_id: string
          created_at: string
          id: string
          message_id: number | null
          rascunho: NonNullable<Json>
          status: string
          telegram_chat_id: number
          telegram_user_id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campo_aguardando?: string | null
          conta_id: string
          created_at?: string
          id?: string
          message_id?: number | null
          rascunho?: NonNullable<Json>
          status?: string
          telegram_chat_id: number
          telegram_user_id: number
          updated_at?: string
        }
        Update: {
          campo_aguardando?: string | null
          conta_id?: string
          created_at?: string
          id?: string
          message_id?: number | null
          rascunho?: NonNullable<Json>
          status?: string
          telegram_chat_id?: number
          telegram_user_id?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contas_pagar_telegram_edicoes_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "contas_pagar"
            referencedColumns: ["id"]
          },
        ]
      }
      contato_execucoes: {
        Row: {
          acompanhamento_concluido_em: string | null
          adiado_em: string | null
          canal: string
          chave: string
          ciclo_id: string | null
          created_at: string
          enviado_em: string | null
          estado: string
          evidencias: NonNullable<Json>
          excecao: string | null
          fluxo: string
          id: string
          lead_id: string
          modo: string
          motivo: string | null
          nao_urgente: boolean
          objetivo: string
          observacoes: NonNullable<Json>
          prazo_original: string | null
          prioridade: number
          proxima_tentativa: string | null
          reservado_em: string | null
          responsavel: string | null
          resultado: string | null
          setor: string
          telefone_normalizado: string | null
          tipo_fu: string | null
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acompanhamento_concluido_em?: string | null
          adiado_em?: string | null
          canal: string
          chave: string
          ciclo_id?: string | null
          created_at?: string
          enviado_em?: string | null
          estado: string
          evidencias?: NonNullable<Json>
          excecao?: string | null
          fluxo: string
          id?: string
          lead_id: string
          modo?: string
          motivo?: string | null
          nao_urgente?: boolean
          objetivo: string
          observacoes?: NonNullable<Json>
          prazo_original?: string | null
          prioridade: number
          proxima_tentativa?: string | null
          reservado_em?: string | null
          responsavel?: string | null
          resultado?: string | null
          setor: string
          telefone_normalizado?: string | null
          tipo_fu?: string | null
          unidade_id: string
          updated_at?: string
        }
        Update: {
          acompanhamento_concluido_em?: string | null
          adiado_em?: string | null
          canal?: string
          chave?: string
          ciclo_id?: string | null
          created_at?: string
          enviado_em?: string | null
          estado?: string
          evidencias?: NonNullable<Json>
          excecao?: string | null
          fluxo?: string
          id?: string
          lead_id?: string
          modo?: string
          motivo?: string | null
          nao_urgente?: boolean
          objetivo?: string
          observacoes?: NonNullable<Json>
          prazo_original?: string | null
          prioridade?: number
          proxima_tentativa?: string | null
          reservado_em?: string | null
          responsavel?: string | null
          resultado?: string | null
          setor?: string
          telefone_normalizado?: string | null
          tipo_fu?: string | null
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contato_execucoes_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contato_execucoes_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      cronograma_atividades: {
        Row: {
          ativo: boolean
          cancelado_em: string | null
          cancelado_por: string | null
          created_at: string
          criado_por: string | null
          descricao: string | null
          dia_semana: number | null
          exige_confirmacao: boolean
          exige_evidencia: boolean
          formulario_id: string | null
          horario: string | null
          id: string
          instrucao: string | null
          mensagem: string | null
          motivo_cancelamento: string | null
          prazo: string | null
          prioridade: string
          responsavel_id: string | null
          setor: string | null
          status: string
          tipo_atividade: string | null
          titulo: string
          turno: string | null
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cancelado_em?: string | null
          cancelado_por?: string | null
          created_at?: string
          criado_por?: string | null
          descricao?: string | null
          dia_semana?: number | null
          exige_confirmacao?: boolean
          exige_evidencia?: boolean
          formulario_id?: string | null
          horario?: string | null
          id?: string
          instrucao?: string | null
          mensagem?: string | null
          motivo_cancelamento?: string | null
          prazo?: string | null
          prioridade?: string
          responsavel_id?: string | null
          setor?: string | null
          status?: string
          tipo_atividade?: string | null
          titulo: string
          turno?: string | null
          unidade_id: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          cancelado_em?: string | null
          cancelado_por?: string | null
          created_at?: string
          criado_por?: string | null
          descricao?: string | null
          dia_semana?: number | null
          exige_confirmacao?: boolean
          exige_evidencia?: boolean
          formulario_id?: string | null
          horario?: string | null
          id?: string
          instrucao?: string | null
          mensagem?: string | null
          motivo_cancelamento?: string | null
          prazo?: string | null
          prioridade?: string
          responsavel_id?: string | null
          setor?: string | null
          status?: string
          tipo_atividade?: string | null
          titulo?: string
          turno?: string | null
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cronograma_atividades_formulario_id_fkey"
            columns: ["formulario_id"]
            isOneToOne: false
            referencedRelation: "formularios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cronograma_atividades_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "cronograma_funcionarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cronograma_atividades_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      cronograma_atividades_arquivo_inativas: {
        Row: {
          arquivado_em: string | null
          ativo: boolean | null
          cancelado_em: string | null
          cancelado_por: string | null
          created_at: string | null
          criado_por: string | null
          descricao: string | null
          dia_semana: number | null
          exige_confirmacao: boolean | null
          exige_evidencia: boolean | null
          formulario_id: string | null
          horario: string | null
          id: string | null
          instrucao: string | null
          mensagem: string | null
          motivo_cancelamento: string | null
          prazo: string | null
          prioridade: string | null
          responsavel_id: string | null
          setor: string | null
          status: string | null
          tipo_atividade: string | null
          titulo: string | null
          turno: string | null
          unidade_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          arquivado_em?: string | null
          ativo?: boolean | null
          cancelado_em?: string | null
          cancelado_por?: string | null
          created_at?: string | null
          criado_por?: string | null
          descricao?: string | null
          dia_semana?: number | null
          exige_confirmacao?: boolean | null
          exige_evidencia?: boolean | null
          formulario_id?: string | null
          horario?: string | null
          id?: string | null
          instrucao?: string | null
          mensagem?: string | null
          motivo_cancelamento?: string | null
          prazo?: string | null
          prioridade?: string | null
          responsavel_id?: string | null
          setor?: string | null
          status?: string | null
          tipo_atividade?: string | null
          titulo?: string | null
          turno?: string | null
          unidade_id?: string | null
          updated_at?: string | null
        }
        Update: {
          arquivado_em?: string | null
          ativo?: boolean | null
          cancelado_em?: string | null
          cancelado_por?: string | null
          created_at?: string | null
          criado_por?: string | null
          descricao?: string | null
          dia_semana?: number | null
          exige_confirmacao?: boolean | null
          exige_evidencia?: boolean | null
          formulario_id?: string | null
          horario?: string | null
          id?: string | null
          instrucao?: string | null
          mensagem?: string | null
          motivo_cancelamento?: string | null
          prazo?: string | null
          prioridade?: string | null
          responsavel_id?: string | null
          setor?: string | null
          status?: string | null
          tipo_atividade?: string | null
          titulo?: string | null
          turno?: string | null
          unidade_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      cronograma_atividades_historico: {
        Row: {
          atividade_id: string | null
          bulk_operation_id: string | null
          campo: string
          created_at: string
          id: string
          user_id: string | null
          user_name: string | null
          valor_anterior: string | null
          valor_novo: string | null
        }
        ComputedFields: never
        Insert: {
          atividade_id?: string | null
          bulk_operation_id?: string | null
          campo: string
          created_at?: string
          id?: string
          user_id?: string | null
          user_name?: string | null
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Update: {
          atividade_id?: string | null
          bulk_operation_id?: string | null
          campo?: string
          created_at?: string
          id?: string
          user_id?: string | null
          user_name?: string | null
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cronograma_atividades_historico_atividade_id_fkey"
            columns: ["atividade_id"]
            isOneToOne: false
            referencedRelation: "cronograma_atividades"
            referencedColumns: ["id"]
          },
        ]
      }
      cronograma_envios: {
        Row: {
          atividade_id: string | null
          created_at: string
          enviado_em: string | null
          formulario_id: string | null
          funcionario_id: string
          id: string
          respondido_em: string | null
          resposta_id: string | null
          status: string
          unidade_id: string
        }
        ComputedFields: never
        Insert: {
          atividade_id?: string | null
          created_at?: string
          enviado_em?: string | null
          formulario_id?: string | null
          funcionario_id: string
          id?: string
          respondido_em?: string | null
          resposta_id?: string | null
          status?: string
          unidade_id: string
        }
        Update: {
          atividade_id?: string | null
          created_at?: string
          enviado_em?: string | null
          formulario_id?: string | null
          funcionario_id?: string
          id?: string
          respondido_em?: string | null
          resposta_id?: string | null
          status?: string
          unidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cronograma_envios_atividade_id_fkey"
            columns: ["atividade_id"]
            isOneToOne: false
            referencedRelation: "cronograma_atividades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cronograma_envios_formulario_id_fkey"
            columns: ["formulario_id"]
            isOneToOne: false
            referencedRelation: "formularios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cronograma_envios_funcionario_id_fkey"
            columns: ["funcionario_id"]
            isOneToOne: false
            referencedRelation: "cronograma_funcionarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cronograma_envios_resposta_id_fkey"
            columns: ["resposta_id"]
            isOneToOne: false
            referencedRelation: "formulario_respostas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cronograma_envios_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      cronograma_envios_vinculo_arquivo_inativas: {
        Row: {
          arquivado_em: string | null
          atividade_id: string | null
          envio_id: string | null
        }
        ComputedFields: never
        Insert: {
          arquivado_em?: string | null
          atividade_id?: string | null
          envio_id?: string | null
        }
        Update: {
          arquivado_em?: string | null
          atividade_id?: string | null
          envio_id?: string | null
        }
        Relationships: []
      }
      cronograma_funcionarios: {
        Row: {
          ativo: boolean
          cargo: string | null
          created_at: string
          id: string
          nome: string
          setor: string
          telefone: string | null
          turno: string
          unidade_id: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cargo?: string | null
          created_at?: string
          id?: string
          nome: string
          setor?: string
          telefone?: string | null
          turno?: string
          unidade_id: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          ativo?: boolean
          cargo?: string | null
          created_at?: string
          id?: string
          nome?: string
          setor?: string
          telefone?: string | null
          turno?: string
          unidade_id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cronograma_funcionarios_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      cronograma_historico_arquivo_inativas: {
        Row: {
          arquivado_em: string | null
          atividade_id: string | null
          bulk_operation_id: string | null
          campo: string | null
          created_at: string | null
          id: string | null
          user_id: string | null
          user_name: string | null
          valor_anterior: string | null
          valor_novo: string | null
        }
        ComputedFields: never
        Insert: {
          arquivado_em?: string | null
          atividade_id?: string | null
          bulk_operation_id?: string | null
          campo?: string | null
          created_at?: string | null
          id?: string | null
          user_id?: string | null
          user_name?: string | null
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Update: {
          arquivado_em?: string | null
          atividade_id?: string | null
          bulk_operation_id?: string | null
          campo?: string | null
          created_at?: string | null
          id?: string | null
          user_id?: string | null
          user_name?: string | null
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Relationships: []
      }
      encerramento_coordenador_respostas: {
        Row: {
          climatizacao: number | null
          created_at: string
          destaque_descricao: string | null
          destaque_positivo: boolean | null
          elogio_aluno: boolean | null
          elogio_descricao: string | null
          equipamentos_funcionando: number | null
          faltas_atrasos: string | null
          feedback_corretivo: boolean | null
          feedback_descricao: string | null
          fora_padrao_descricao: string | null
          funcionou_bem: string | null
          id: string
          infraestrutura: number | null
          limpeza_geral: number | null
          nome: string
          nota_geral: number | null
          ocorrencia_acao: string | null
          ocorrencia_descricao: string | null
          ocorrencia_gravidade: string | null
          ocorrencia_pendencia: string | null
          ocorrencia_resolvida: boolean | null
          ocorrencia_tipo: string | null
          organizacao_espaco: number | null
          padrao_iron: boolean | null
          pendencias_abertas: string | null
          pontos_atencao: string | null
          postura_atendimento: number | null
          proatividade: number | null
          reclamacao_acao: string | null
          reclamacao_aluno: boolean | null
          reclamacao_descricao: string | null
          reclamacao_pendencia: string | null
          reclamacao_resolvida: boolean | null
          teve_ocorrencia: boolean | null
          todos_compareceram: boolean | null
          turno: string
          ultimo_turno_dia: boolean
          unidade: string
        }
        ComputedFields: never
        Insert: {
          climatizacao?: number | null
          created_at?: string
          destaque_descricao?: string | null
          destaque_positivo?: boolean | null
          elogio_aluno?: boolean | null
          elogio_descricao?: string | null
          equipamentos_funcionando?: number | null
          faltas_atrasos?: string | null
          feedback_corretivo?: boolean | null
          feedback_descricao?: string | null
          fora_padrao_descricao?: string | null
          funcionou_bem?: string | null
          id?: string
          infraestrutura?: number | null
          limpeza_geral?: number | null
          nome: string
          nota_geral?: number | null
          ocorrencia_acao?: string | null
          ocorrencia_descricao?: string | null
          ocorrencia_gravidade?: string | null
          ocorrencia_pendencia?: string | null
          ocorrencia_resolvida?: boolean | null
          ocorrencia_tipo?: string | null
          organizacao_espaco?: number | null
          padrao_iron?: boolean | null
          pendencias_abertas?: string | null
          pontos_atencao?: string | null
          postura_atendimento?: number | null
          proatividade?: number | null
          reclamacao_acao?: string | null
          reclamacao_aluno?: boolean | null
          reclamacao_descricao?: string | null
          reclamacao_pendencia?: string | null
          reclamacao_resolvida?: boolean | null
          teve_ocorrencia?: boolean | null
          todos_compareceram?: boolean | null
          turno: string
          ultimo_turno_dia?: boolean
          unidade: string
        }
        Update: {
          climatizacao?: number | null
          created_at?: string
          destaque_descricao?: string | null
          destaque_positivo?: boolean | null
          elogio_aluno?: boolean | null
          elogio_descricao?: string | null
          equipamentos_funcionando?: number | null
          faltas_atrasos?: string | null
          feedback_corretivo?: boolean | null
          feedback_descricao?: string | null
          fora_padrao_descricao?: string | null
          funcionou_bem?: string | null
          id?: string
          infraestrutura?: number | null
          limpeza_geral?: number | null
          nome?: string
          nota_geral?: number | null
          ocorrencia_acao?: string | null
          ocorrencia_descricao?: string | null
          ocorrencia_gravidade?: string | null
          ocorrencia_pendencia?: string | null
          ocorrencia_resolvida?: boolean | null
          ocorrencia_tipo?: string | null
          organizacao_espaco?: number | null
          padrao_iron?: boolean | null
          pendencias_abertas?: string | null
          pontos_atencao?: string | null
          postura_atendimento?: number | null
          proatividade?: number | null
          reclamacao_acao?: string | null
          reclamacao_aluno?: boolean | null
          reclamacao_descricao?: string | null
          reclamacao_pendencia?: string | null
          reclamacao_resolvida?: boolean | null
          teve_ocorrencia?: boolean | null
          todos_compareceram?: boolean | null
          turno?: string
          ultimo_turno_dia?: boolean
          unidade?: string
        }
        Relationships: []
      }
      encerramento_horario_respostas: {
        Row: {
          atendimentos_json: Json | null
          atendimentos_por_treinador: string | null
          created_at: string
          data: string
          destaque_descricao: string | null
          destaque_positivo: boolean | null
          experimentais_realizadas: number | null
          feedback_aluno_descricao: string | null
          feedback_corretivo: boolean | null
          feedback_corretivo_descricao: string | null
          id: string
          nome: string
          nota_geral: number | null
          observacoes: string | null
          ocorrencia_descricao: string | null
          pendencia_organizacao: string | null
          sala_organizada: boolean | null
          teve_feedback_aluno: boolean | null
          teve_ocorrencia: boolean | null
          treinador_faltou: boolean | null
          treinador_faltou_quem: string | null
          turno: string
          unidade: string
        }
        ComputedFields: never
        Insert: {
          atendimentos_json?: Json | null
          atendimentos_por_treinador?: string | null
          created_at?: string
          data: string
          destaque_descricao?: string | null
          destaque_positivo?: boolean | null
          experimentais_realizadas?: number | null
          feedback_aluno_descricao?: string | null
          feedback_corretivo?: boolean | null
          feedback_corretivo_descricao?: string | null
          id?: string
          nome: string
          nota_geral?: number | null
          observacoes?: string | null
          ocorrencia_descricao?: string | null
          pendencia_organizacao?: string | null
          sala_organizada?: boolean | null
          teve_feedback_aluno?: boolean | null
          teve_ocorrencia?: boolean | null
          treinador_faltou?: boolean | null
          treinador_faltou_quem?: string | null
          turno: string
          unidade: string
        }
        Update: {
          atendimentos_json?: Json | null
          atendimentos_por_treinador?: string | null
          created_at?: string
          data?: string
          destaque_descricao?: string | null
          destaque_positivo?: boolean | null
          experimentais_realizadas?: number | null
          feedback_aluno_descricao?: string | null
          feedback_corretivo?: boolean | null
          feedback_corretivo_descricao?: string | null
          id?: string
          nome?: string
          nota_geral?: number | null
          observacoes?: string | null
          ocorrencia_descricao?: string | null
          pendencia_organizacao?: string | null
          sala_organizada?: boolean | null
          teve_feedback_aluno?: boolean | null
          teve_ocorrencia?: boolean | null
          treinador_faltou?: boolean | null
          treinador_faltou_quem?: string | null
          turno?: string
          unidade?: string
        }
        Relationships: []
      }
      encerramento_tecnico_historico: {
        Row: {
          created_at: string
          id: string
          motivo: string | null
          resposta_id: string
          snapshot: NonNullable<Json>
          unidade_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          motivo?: string | null
          resposta_id: string
          snapshot: NonNullable<Json>
          unidade_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          motivo?: string | null
          resposta_id?: string
          snapshot?: NonNullable<Json>
          unidade_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "encerramento_tecnico_historico_resposta_id_fkey"
            columns: ["resposta_id"]
            isOneToOne: false
            referencedRelation: "encerramento_tecnico_respostas"
            referencedColumns: ["id"]
          },
        ]
      }
      encerramento_tecnico_respostas: {
        Row: {
          alinhamento_manha: boolean
          alinhamento_manha_motivo: string | null
          alinhamento_noite: boolean
          alinhamento_noite_motivo: string | null
          alunos_atendidos_tarde: number
          atendimentos_treinador: NonNullable<Json>
          coordenador_nome: string
          created_at: string
          data: string
          destaques: NonNullable<Json>
          desvios: NonNullable<Json>
          distribuicao_ajuste: string | null
          distribuicao_alunos: string
          distribuicao_problema: string | null
          escala_cumprida: boolean
          escala_ocorrencias: NonNullable<Json>
          estrutura_gerente_comunicado: boolean | null
          estrutura_impacto: string | null
          estrutura_problema: string | null
          estrutura_providencia: string | null
          experimentais_agendadas: number
          experimentais_ausentes: number
          experimentais_realizadas: number
          feedbacks: NonNullable<Json>
          id: string
          ocorrencias_aluno: NonNullable<Json>
          pendencias: NonNullable<Json>
          pontos_alinhados: string[]
          pontos_alinhados_detalhe: string | null
          prioridade_detalhe: string | null
          prioridade_tecnica: string
          ronda_motivo: string | null
          ronda_tecnica: string
          sala_organizada: string
          sala_problema: string | null
          sala_providencia: string | null
          substitui_resposta_id: string | null
          teve_destaque: boolean
          teve_desvio: boolean
          teve_feedback: boolean
          teve_ocorrencia_aluno: boolean
          teve_pendencia: boolean
          teve_problema_estrutura: boolean
          unidade: string
          unidade_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alinhamento_manha: boolean
          alinhamento_manha_motivo?: string | null
          alinhamento_noite: boolean
          alinhamento_noite_motivo?: string | null
          alunos_atendidos_tarde?: number
          atendimentos_treinador?: NonNullable<Json>
          coordenador_nome: string
          created_at?: string
          data?: string
          destaques?: NonNullable<Json>
          desvios?: NonNullable<Json>
          distribuicao_ajuste?: string | null
          distribuicao_alunos: string
          distribuicao_problema?: string | null
          escala_cumprida: boolean
          escala_ocorrencias?: NonNullable<Json>
          estrutura_gerente_comunicado?: boolean | null
          estrutura_impacto?: string | null
          estrutura_problema?: string | null
          estrutura_providencia?: string | null
          experimentais_agendadas?: number
          experimentais_ausentes?: number
          experimentais_realizadas?: number
          feedbacks?: NonNullable<Json>
          id?: string
          ocorrencias_aluno?: NonNullable<Json>
          pendencias?: NonNullable<Json>
          pontos_alinhados?: string[]
          pontos_alinhados_detalhe?: string | null
          prioridade_detalhe?: string | null
          prioridade_tecnica: string
          ronda_motivo?: string | null
          ronda_tecnica: string
          sala_organizada: string
          sala_problema?: string | null
          sala_providencia?: string | null
          substitui_resposta_id?: string | null
          teve_destaque?: boolean
          teve_desvio?: boolean
          teve_feedback?: boolean
          teve_ocorrencia_aluno?: boolean
          teve_pendencia?: boolean
          teve_problema_estrutura?: boolean
          unidade: string
          unidade_id?: string | null
          updated_at?: string
        }
        Update: {
          alinhamento_manha?: boolean
          alinhamento_manha_motivo?: string | null
          alinhamento_noite?: boolean
          alinhamento_noite_motivo?: string | null
          alunos_atendidos_tarde?: number
          atendimentos_treinador?: NonNullable<Json>
          coordenador_nome?: string
          created_at?: string
          data?: string
          destaques?: NonNullable<Json>
          desvios?: NonNullable<Json>
          distribuicao_ajuste?: string | null
          distribuicao_alunos?: string
          distribuicao_problema?: string | null
          escala_cumprida?: boolean
          escala_ocorrencias?: NonNullable<Json>
          estrutura_gerente_comunicado?: boolean | null
          estrutura_impacto?: string | null
          estrutura_problema?: string | null
          estrutura_providencia?: string | null
          experimentais_agendadas?: number
          experimentais_ausentes?: number
          experimentais_realizadas?: number
          feedbacks?: NonNullable<Json>
          id?: string
          ocorrencias_aluno?: NonNullable<Json>
          pendencias?: NonNullable<Json>
          pontos_alinhados?: string[]
          pontos_alinhados_detalhe?: string | null
          prioridade_detalhe?: string | null
          prioridade_tecnica?: string
          ronda_motivo?: string | null
          ronda_tecnica?: string
          sala_organizada?: string
          sala_problema?: string | null
          sala_providencia?: string | null
          substitui_resposta_id?: string | null
          teve_destaque?: boolean
          teve_desvio?: boolean
          teve_feedback?: boolean
          teve_ocorrencia_aluno?: boolean
          teve_pendencia?: boolean
          teve_problema_estrutura?: boolean
          unidade?: string
          unidade_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      encerramento_turno_respostas: {
        Row: {
          clima_equipe: number
          clima_influencia: string | null
          created_at: string
          equipamento_descricao: string | null
          equipamento_problema: boolean
          experimentais_realizadas: number
          faria_diferente: string | null
          feedback_descricao: string | null
          id: string
          manteve_padrao: boolean
          nome: string
          observacao_gestao: string | null
          ocorrencia_descricao: string | null
          padrao_observacao: string | null
          precisou_suporte: boolean
          recebeu_feedback: boolean
          suporte_descricao: string | null
          teve_ocorrencia: boolean
          turno: string
          unidade: string
        }
        ComputedFields: never
        Insert: {
          clima_equipe?: number
          clima_influencia?: string | null
          created_at?: string
          equipamento_descricao?: string | null
          equipamento_problema?: boolean
          experimentais_realizadas?: number
          faria_diferente?: string | null
          feedback_descricao?: string | null
          id?: string
          manteve_padrao?: boolean
          nome: string
          observacao_gestao?: string | null
          ocorrencia_descricao?: string | null
          padrao_observacao?: string | null
          precisou_suporte?: boolean
          recebeu_feedback?: boolean
          suporte_descricao?: string | null
          teve_ocorrencia?: boolean
          turno: string
          unidade: string
        }
        Update: {
          clima_equipe?: number
          clima_influencia?: string | null
          created_at?: string
          equipamento_descricao?: string | null
          equipamento_problema?: boolean
          experimentais_realizadas?: number
          faria_diferente?: string | null
          feedback_descricao?: string | null
          id?: string
          manteve_padrao?: boolean
          nome?: string
          observacao_gestao?: string | null
          ocorrencia_descricao?: string | null
          padrao_observacao?: string | null
          precisou_suporte?: boolean
          recebeu_feedback?: boolean
          suporte_descricao?: string | null
          teve_ocorrencia?: boolean
          turno?: string
          unidade?: string
        }
        Relationships: []
      }
      escala: {
        Row: {
          ano: number
          created_at: string
          created_by: string | null
          feriado: boolean
          final_de_semana: string
          horarios: Json | null
          id: string
          mes: number
          observacoes: string | null
          recepcao: string | null
          seguranca: string | null
          servicos_gerais: string | null
          treinador: string | null
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ano: number
          created_at?: string
          created_by?: string | null
          feriado?: boolean
          final_de_semana: string
          horarios?: Json | null
          id?: string
          mes: number
          observacoes?: string | null
          recepcao?: string | null
          seguranca?: string | null
          servicos_gerais?: string | null
          treinador?: string | null
          unidade_id: string
          updated_at?: string
        }
        Update: {
          ano?: number
          created_at?: string
          created_by?: string | null
          feriado?: boolean
          final_de_semana?: string
          horarios?: Json | null
          id?: string
          mes?: number
          observacoes?: string | null
          recepcao?: string | null
          seguranca?: string | null
          servicos_gerais?: string | null
          treinador?: string | null
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "escala_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      escala_feriados: {
        Row: {
          created_at: string
          created_by: string | null
          data: string
          id: string
          nome: string
          unidade_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          data: string
          id?: string
          nome?: string
          unidade_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          data?: string
          id?: string
          nome?: string
          unidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "escala_feriados_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      escala_horarios_padrao: {
        Row: {
          fim: string
          funcao: string
          id: string
          inicio: string
          unidade_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          fim: string
          funcao: string
          id?: string
          inicio: string
          unidade_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          fim?: string
          funcao?: string
          id?: string
          inicio?: string
          unidade_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "escala_horarios_padrao_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      estoque_interno: {
        Row: {
          created_at: string
          id: string
          insumo_id: string
          quantidade_atual: number
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          insumo_id: string
          quantidade_atual?: number
          unidade_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          insumo_id?: string
          quantidade_atual?: number
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "estoque_interno_insumo_id_fkey"
            columns: ["insumo_id"]
            isOneToOne: true
            referencedRelation: "insumos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_interno_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      evo_alunos_espelho: {
        Row: {
          chaves_telefone: string[]
          evo_id: number
          id: string
          nome: string
          sincronizado_em: string
          status: string | null
          telefones: string[]
          ultimo_acesso: string | null
          unidade_id: string
        }
        ComputedFields: never
        Insert: {
          chaves_telefone?: string[]
          evo_id: number
          id?: string
          nome: string
          sincronizado_em?: string
          status?: string | null
          telefones?: string[]
          ultimo_acesso?: string | null
          unidade_id: string
        }
        Update: {
          chaves_telefone?: string[]
          evo_id?: number
          id?: string
          nome?: string
          sincronizado_em?: string
          status?: string | null
          telefones?: string[]
          ultimo_acesso?: string | null
          unidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "evo_alunos_espelho_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      evo_os_categorias_cache: {
        Row: {
          aliases: string[] | null
          ativa: boolean | null
          atualizado_em: string | null
          categoria_id: string
          escopo_unidade: string | null
          grupo_dre: string | null
          natureza: string | null
          nome: string
          palavras_chave: string[]
          subgrupo_dre: string | null
          tipo: string
          unidade_id: string
          versao_cadastro: string
        }
        ComputedFields: never
        Insert: {
          aliases?: string[] | null
          ativa?: boolean | null
          atualizado_em?: string | null
          categoria_id: string
          escopo_unidade?: string | null
          grupo_dre?: string | null
          natureza?: string | null
          nome: string
          palavras_chave?: string[]
          subgrupo_dre?: string | null
          tipo: string
          unidade_id: string
          versao_cadastro: string
        }
        Update: {
          aliases?: string[] | null
          ativa?: boolean | null
          atualizado_em?: string | null
          categoria_id?: string
          escopo_unidade?: string | null
          grupo_dre?: string | null
          natureza?: string | null
          nome?: string
          palavras_chave?: string[]
          subgrupo_dre?: string | null
          tipo?: string
          unidade_id?: string
          versao_cadastro?: string
        }
        Relationships: [
          {
            foreignKeyName: "evo_os_categorias_cache_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "evo_os_financeiro_config"
            referencedColumns: ["unidade_id"]
          },
        ]
      }
      evo_os_financeiro_config: {
        Row: {
          ativo: boolean
          bloqueio_motivo: string | null
          etag: string | null
          status: string
          total_categorias: number
          ultima_sincronizacao: string | null
          ultima_tentativa: string | null
          ultimo_erro: string | null
          unidade_codigo: string
          unidade_id: string
          updated_at: string
          versao_cadastro: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          bloqueio_motivo?: string | null
          etag?: string | null
          status?: string
          total_categorias?: number
          ultima_sincronizacao?: string | null
          ultima_tentativa?: string | null
          ultimo_erro?: string | null
          unidade_codigo: string
          unidade_id: string
          updated_at?: string
          versao_cadastro?: string | null
        }
        Update: {
          ativo?: boolean
          bloqueio_motivo?: string | null
          etag?: string | null
          status?: string
          total_categorias?: number
          ultima_sincronizacao?: string | null
          ultima_tentativa?: string | null
          ultimo_erro?: string | null
          unidade_codigo?: string
          unidade_id?: string
          updated_at?: string
          versao_cadastro?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "evo_os_financeiro_config_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: true
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      experimental_presenca_telegram: {
        Row: {
          created_at: string
          data_aula: string
          enviado_em: string | null
          erro_msg: string | null
          hora_aula: string
          id: string
          interacao_id: string
          lead_id: string
          origem_resposta: string | null
          respondido_em: string | null
          respondido_por: string | null
          resultado: string | null
          status: string
          telegram_chat_id: number | null
          telegram_message_id: number | null
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_aula: string
          enviado_em?: string | null
          erro_msg?: string | null
          hora_aula: string
          id?: string
          interacao_id: string
          lead_id: string
          origem_resposta?: string | null
          respondido_em?: string | null
          respondido_por?: string | null
          resultado?: string | null
          status?: string
          telegram_chat_id?: number | null
          telegram_message_id?: number | null
          unidade_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          data_aula?: string
          enviado_em?: string | null
          erro_msg?: string | null
          hora_aula?: string
          id?: string
          interacao_id?: string
          lead_id?: string
          origem_resposta?: string | null
          respondido_em?: string | null
          respondido_por?: string | null
          resultado?: string | null
          status?: string
          telegram_chat_id?: number | null
          telegram_message_id?: number | null
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "experimental_presenca_telegram_interacao_id_fkey"
            columns: ["interacao_id"]
            isOneToOne: false
            referencedRelation: "interacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "experimental_presenca_telegram_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "experimental_presenca_telegram_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      folha_ajuda_parcelas: {
        Row: {
          colaborador_id: string
          competencia: string
          composicao: NonNullable<Json>
          created_at: string
          criado_por: string
          data_prevista: string | null
          id: string
          parcela: number
          status: string
          unidade_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          colaborador_id: string
          competencia: string
          composicao: NonNullable<Json>
          created_at?: string
          criado_por: string
          data_prevista?: string | null
          id?: string
          parcela: number
          status?: string
          unidade_id: string
          valor: number
        }
        Update: {
          colaborador_id?: string
          competencia?: string
          composicao?: NonNullable<Json>
          created_at?: string
          criado_por?: string
          data_prevista?: string | null
          id?: string
          parcela?: number
          status?: string
          unidade_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "folha_ajuda_parcelas_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "folha_colaboradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "folha_ajuda_parcelas_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      folha_auditoria: {
        Row: {
          acao: string
          antes: Json | null
          competencia: string | null
          created_at: string
          depois: Json | null
          id: number
          registro_id: string | null
          tabela: string
          unidade_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          antes?: Json | null
          competencia?: string | null
          created_at?: string
          depois?: Json | null
          id?: number
          registro_id?: string | null
          tabela: string
          unidade_id?: string | null
          user_id?: string | null
        }
        Update: {
          acao?: string
          antes?: Json | null
          competencia?: string | null
          created_at?: string
          depois?: Json | null
          id?: number
          registro_id?: string | null
          tabela?: string
          unidade_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      folha_colaboradores: {
        Row: {
          ativo: boolean
          base: number
          cpf: string | null
          created_at: string
          created_by: string | null
          funcao: string | null
          funcao_remuneratoria: string | null
          id: string
          lider: boolean
          lider_valor: number | null
          nome: string
          passagem: number
          pessoa_id: string | null
          pix: string | null
          tipo: string
          turno: string | null
          turno2: string | null
          unidade_id: string
          updated_at: string
          valor_fds: number | null
          valor_feriado: number | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          base?: number
          cpf?: string | null
          created_at?: string
          created_by?: string | null
          funcao?: string | null
          funcao_remuneratoria?: string | null
          id?: string
          lider?: boolean
          lider_valor?: number | null
          nome: string
          passagem?: number
          pessoa_id?: string | null
          pix?: string | null
          tipo: string
          turno?: string | null
          turno2?: string | null
          unidade_id: string
          updated_at?: string
          valor_fds?: number | null
          valor_feriado?: number | null
        }
        Update: {
          ativo?: boolean
          base?: number
          cpf?: string | null
          created_at?: string
          created_by?: string | null
          funcao?: string | null
          funcao_remuneratoria?: string | null
          id?: string
          lider?: boolean
          lider_valor?: number | null
          nome?: string
          passagem?: number
          pessoa_id?: string | null
          pix?: string | null
          tipo?: string
          turno?: string | null
          turno2?: string | null
          unidade_id?: string
          updated_at?: string
          valor_fds?: number | null
          valor_feriado?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "folha_colaboradores_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "folha_pessoas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "folha_colaboradores_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      folha_competencias: {
        Row: {
          competencia: string
          created_at: string
          fechada_em: string | null
          fechada_por: string | null
          hash_entrada: string | null
          id: string
          regras: Json | null
          snapshot: Json | null
          status: string
          total: number | null
          unidade_id: string
          versao_calculo: string | null
        }
        ComputedFields: never
        Insert: {
          competencia: string
          created_at?: string
          fechada_em?: string | null
          fechada_por?: string | null
          hash_entrada?: string | null
          id?: string
          regras?: Json | null
          snapshot?: Json | null
          status?: string
          total?: number | null
          unidade_id: string
          versao_calculo?: string | null
        }
        Update: {
          competencia?: string
          created_at?: string
          fechada_em?: string | null
          fechada_por?: string | null
          hash_entrada?: string | null
          id?: string
          regras?: Json | null
          snapshot?: Json | null
          status?: string
          total?: number | null
          unidade_id?: string
          versao_calculo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "folha_competencias_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      folha_config: {
        Row: {
          id: number
          regras: NonNullable<Json>
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: number
          regras?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: number
          regras?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      folha_contracheque_itens: {
        Row: {
          ativo: boolean
          bruto: number
          colaborador_id: string
          competencia: string
          contracheque_id: string
          corrigido_em: string | null
          corrigido_por: string | null
          created_at: string
          funcao: string | null
          id: string
          liquido: number
          liquido_original: number | null
          motivo_correcao: string | null
          nome_lido: string | null
          pagina: number | null
          unidade_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          bruto?: number
          colaborador_id: string
          competencia: string
          contracheque_id: string
          corrigido_em?: string | null
          corrigido_por?: string | null
          created_at?: string
          funcao?: string | null
          id?: string
          liquido: number
          liquido_original?: number | null
          motivo_correcao?: string | null
          nome_lido?: string | null
          pagina?: number | null
          unidade_id: string
        }
        Update: {
          ativo?: boolean
          bruto?: number
          colaborador_id?: string
          competencia?: string
          contracheque_id?: string
          corrigido_em?: string | null
          corrigido_por?: string | null
          created_at?: string
          funcao?: string | null
          id?: string
          liquido?: number
          liquido_original?: number | null
          motivo_correcao?: string | null
          nome_lido?: string | null
          pagina?: number | null
          unidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "folha_contracheque_itens_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "folha_colaboradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "folha_contracheque_itens_contracheque_id_fkey"
            columns: ["contracheque_id"]
            isOneToOne: false
            referencedRelation: "folha_contracheques"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "folha_contracheque_itens_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      folha_contracheques: {
        Row: {
          apagado_em: string | null
          apagado_por: string | null
          arquivo_hash: string
          arquivo_nome: string
          arquivo_path: string
          competencia: string
          created_at: string
          criado_por: string
          extracao: string
          formato: string
          id: string
          referencia_detectada: string | null
          status: string
          total_liquido: number
          unidade_id: string
        }
        ComputedFields: never
        Insert: {
          apagado_em?: string | null
          apagado_por?: string | null
          arquivo_hash: string
          arquivo_nome: string
          arquivo_path: string
          competencia: string
          created_at?: string
          criado_por: string
          extracao: string
          formato: string
          id?: string
          referencia_detectada?: string | null
          status?: string
          total_liquido?: number
          unidade_id: string
        }
        Update: {
          apagado_em?: string | null
          apagado_por?: string | null
          arquivo_hash?: string
          arquivo_nome?: string
          arquivo_path?: string
          competencia?: string
          created_at?: string
          criado_por?: string
          extracao?: string
          formato?: string
          id?: string
          referencia_detectada?: string | null
          status?: string
          total_liquido?: number
          unidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "folha_contracheques_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      folha_importacao_tentativas: {
        Row: {
          arquivo_path: string
          competencia: string
          created_at: string
          estado: string
          id: string
          unidade_id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          arquivo_path: string
          competencia: string
          created_at?: string
          estado?: string
          id?: string
          unidade_id: string
          usuario_id: string
        }
        Update: {
          arquivo_path?: string
          competencia?: string
          created_at?: string
          estado?: string
          id?: string
          unidade_id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "folha_importacao_tentativas_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      folha_lancamentos: {
        Row: {
          colaborador_id: string
          competencia: string
          dados: NonNullable<Json>
          id: string
          liquido_importado: number | null
          unidade_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          colaborador_id: string
          competencia: string
          dados?: NonNullable<Json>
          id?: string
          liquido_importado?: number | null
          unidade_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          colaborador_id?: string
          competencia?: string
          dados?: NonNullable<Json>
          id?: string
          liquido_importado?: number | null
          unidade_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "folha_lancamentos_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "folha_colaboradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "folha_lancamentos_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      folha_pagamentos: {
        Row: {
          colaborador_id: string
          colaborador_nome: string | null
          competencia: string
          confirmado_em: string | null
          confirmado_por: string | null
          created_at: string
          desfeito_em: string | null
          desfeito_por: string | null
          id: string
          motivo_desfazer: string | null
          observacao: string | null
          pix: string | null
          status: string
          unidade_id: string
          updated_at: string
          valor: number
          valor_confirmado: number | null
          versao_calculo: string | null
        }
        ComputedFields: never
        Insert: {
          colaborador_id: string
          colaborador_nome?: string | null
          competencia: string
          confirmado_em?: string | null
          confirmado_por?: string | null
          created_at?: string
          desfeito_em?: string | null
          desfeito_por?: string | null
          id?: string
          motivo_desfazer?: string | null
          observacao?: string | null
          pix?: string | null
          status?: string
          unidade_id: string
          updated_at?: string
          valor?: number
          valor_confirmado?: number | null
          versao_calculo?: string | null
        }
        Update: {
          colaborador_id?: string
          colaborador_nome?: string | null
          competencia?: string
          confirmado_em?: string | null
          confirmado_por?: string | null
          created_at?: string
          desfeito_em?: string | null
          desfeito_por?: string | null
          id?: string
          motivo_desfazer?: string | null
          observacao?: string | null
          pix?: string | null
          status?: string
          unidade_id?: string
          updated_at?: string
          valor?: number
          valor_confirmado?: number | null
          versao_calculo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "folha_pagamentos_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "folha_colaboradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "folha_pagamentos_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      folha_permissoes: {
        Row: {
          acao: string
          concedido_por: string | null
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          concedido_por?: string | null
          created_at?: string
          user_id: string
        }
        Update: {
          acao?: string
          concedido_por?: string | null
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      folha_pessoas: {
        Row: {
          created_at: string
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          nome: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
        }
        Relationships: []
      }
      follow_ups: {
        Row: {
          cancelado_motivo: string | null
          concluido_em: string | null
          concluido_por: string | null
          created_at: string
          data_prevista: string
          data_referencia: string
          id: string
          lead_id: string
          reag_eventos: NonNullable<Json>
          status: string
          tipo: string
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancelado_motivo?: string | null
          concluido_em?: string | null
          concluido_por?: string | null
          created_at?: string
          data_prevista: string
          data_referencia: string
          id?: string
          lead_id: string
          reag_eventos?: NonNullable<Json>
          status?: string
          tipo: string
          unidade_id?: string
          updated_at?: string
        }
        Update: {
          cancelado_motivo?: string | null
          concluido_em?: string | null
          concluido_por?: string | null
          created_at?: string
          data_prevista?: string
          data_referencia?: string
          id?: string
          lead_id?: string
          reag_eventos?: NonNullable<Json>
          status?: string
          tipo?: string
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "follow_ups_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_ups_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      forecast_cenarios: {
        Row: {
          created_at: string
          created_by: string
          id: string
          nome: string
          parametros: NonNullable<Json>
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          id?: string
          nome: string
          parametros?: NonNullable<Json>
          unidade_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          nome?: string
          parametros?: NonNullable<Json>
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "forecast_cenarios_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      forecast_metas: {
        Row: {
          ano: number
          cac_maximo: number | null
          created_at: string
          created_by: string | null
          id: string
          mes: number
          meta_alunos_ativos: number | null
          meta_matriculas: number | null
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ano: number
          cac_maximo?: number | null
          created_at?: string
          created_by?: string | null
          id?: string
          mes: number
          meta_alunos_ativos?: number | null
          meta_matriculas?: number | null
          unidade_id: string
          updated_at?: string
        }
        Update: {
          ano?: number
          cac_maximo?: number | null
          created_at?: string
          created_by?: string | null
          id?: string
          mes?: number
          meta_alunos_ativos?: number | null
          meta_matriculas?: number | null
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "forecast_metas_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      forecast_premissas: {
        Row: {
          ano: number
          aproveitamento_atendimento: number | null
          base_inicial: number | null
          capacidade_maxima: number | null
          churn_mensal: number
          cpl_projetado: number | null
          created_at: string
          created_by: string | null
          custo_por_conversa: number | null
          id: string
          investimento_previsto: number
          mensalidade_media: number | null
          mes: number
          meta_alunos: number | null
          observacoes: string | null
          taxa_agendamento_comparecimento: number
          taxa_comparecimento_matricula: number
          taxa_conversa_lead: number
          taxa_lead_agendamento: number
          ticket_medio: number | null
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ano: number
          aproveitamento_atendimento?: number | null
          base_inicial?: number | null
          capacidade_maxima?: number | null
          churn_mensal?: number
          cpl_projetado?: number | null
          created_at?: string
          created_by?: string | null
          custo_por_conversa?: number | null
          id?: string
          investimento_previsto?: number
          mensalidade_media?: number | null
          mes: number
          meta_alunos?: number | null
          observacoes?: string | null
          taxa_agendamento_comparecimento?: number
          taxa_comparecimento_matricula?: number
          taxa_conversa_lead?: number
          taxa_lead_agendamento?: number
          ticket_medio?: number | null
          unidade_id: string
          updated_at?: string
        }
        Update: {
          ano?: number
          aproveitamento_atendimento?: number | null
          base_inicial?: number | null
          capacidade_maxima?: number | null
          churn_mensal?: number
          cpl_projetado?: number | null
          created_at?: string
          created_by?: string | null
          custo_por_conversa?: number | null
          id?: string
          investimento_previsto?: number
          mensalidade_media?: number | null
          mes?: number
          meta_alunos?: number | null
          observacoes?: string | null
          taxa_agendamento_comparecimento?: number
          taxa_comparecimento_matricula?: number
          taxa_conversa_lead?: number
          taxa_lead_agendamento?: number
          ticket_medio?: number | null
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "forecast_premissas_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      forecast_realizado: {
        Row: {
          alunos_ativos: number | null
          ano: number
          base_final: number | null
          base_inicial: number | null
          cancelamentos: number | null
          comparecimentos: number | null
          conversas_iniciadas: number | null
          created_at: string
          created_by: string | null
          experimentais_marcadas: number | null
          fechado: boolean
          fechado_em: string | null
          fechado_por: string | null
          id: string
          investimento_real: number | null
          leads_crm: number | null
          matriculas_total: number | null
          matriculas_trafego: number | null
          mes: number
          observacoes: string | null
          ticket_medio: number | null
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alunos_ativos?: number | null
          ano: number
          base_final?: number | null
          base_inicial?: number | null
          cancelamentos?: number | null
          comparecimentos?: number | null
          conversas_iniciadas?: number | null
          created_at?: string
          created_by?: string | null
          experimentais_marcadas?: number | null
          fechado?: boolean
          fechado_em?: string | null
          fechado_por?: string | null
          id?: string
          investimento_real?: number | null
          leads_crm?: number | null
          matriculas_total?: number | null
          matriculas_trafego?: number | null
          mes: number
          observacoes?: string | null
          ticket_medio?: number | null
          unidade_id: string
          updated_at?: string
        }
        Update: {
          alunos_ativos?: number | null
          ano?: number
          base_final?: number | null
          base_inicial?: number | null
          cancelamentos?: number | null
          comparecimentos?: number | null
          conversas_iniciadas?: number | null
          created_at?: string
          created_by?: string | null
          experimentais_marcadas?: number | null
          fechado?: boolean
          fechado_em?: string | null
          fechado_por?: string | null
          id?: string
          investimento_real?: number | null
          leads_crm?: number | null
          matriculas_total?: number | null
          matriculas_trafego?: number | null
          mes?: number
          observacoes?: string | null
          ticket_medio?: number | null
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "forecast_realizado_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      forecast_semanal: {
        Row: {
          alunos_segunda: number
          alunos_sexta: number | null
          cancelamentos: number
          created_at: string
          created_by: string | null
          id: string
          matriculas: number
          observacoes: string | null
          semana_inicio: string
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alunos_segunda?: number
          alunos_sexta?: number | null
          cancelamentos?: number
          created_at?: string
          created_by?: string | null
          id?: string
          matriculas?: number
          observacoes?: string | null
          semana_inicio: string
          unidade_id: string
          updated_at?: string
        }
        Update: {
          alunos_segunda?: number
          alunos_sexta?: number | null
          cancelamentos?: number
          created_at?: string
          created_by?: string | null
          id?: string
          matriculas?: number
          observacoes?: string | null
          semana_inicio?: string
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "forecast_semanal_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      formulario_campos: {
        Row: {
          created_at: string
          formulario_id: string
          id: string
          label: string
          obrigatorio: boolean
          opcoes: Json | null
          ordem: number
          tipo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          formulario_id: string
          id?: string
          label: string
          obrigatorio?: boolean
          opcoes?: Json | null
          ordem?: number
          tipo?: string
        }
        Update: {
          created_at?: string
          formulario_id?: string
          id?: string
          label?: string
          obrigatorio?: boolean
          opcoes?: Json | null
          ordem?: number
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "formulario_campos_formulario_id_fkey"
            columns: ["formulario_id"]
            isOneToOne: false
            referencedRelation: "formularios"
            referencedColumns: ["id"]
          },
        ]
      }
      formulario_envios_log: {
        Row: {
          created_at: string
          destino_grupo_hash: string | null
          error_message: string | null
          id: string
          idempotency_key: string
          origem: string
          payload_hash: string | null
          requested_by: string | null
          resposta_id: string | null
          sent_at: string | null
          status: string
          telegram_message_id: number | null
          tipo_formulario: string
          unidade: string
          unidade_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          destino_grupo_hash?: string | null
          error_message?: string | null
          id?: string
          idempotency_key: string
          origem: string
          payload_hash?: string | null
          requested_by?: string | null
          resposta_id?: string | null
          sent_at?: string | null
          status: string
          telegram_message_id?: number | null
          tipo_formulario: string
          unidade: string
          unidade_id?: string | null
        }
        Update: {
          created_at?: string
          destino_grupo_hash?: string | null
          error_message?: string | null
          id?: string
          idempotency_key?: string
          origem?: string
          payload_hash?: string | null
          requested_by?: string | null
          resposta_id?: string | null
          sent_at?: string | null
          status?: string
          telegram_message_id?: number | null
          tipo_formulario?: string
          unidade?: string
          unidade_id?: string | null
        }
        Relationships: []
      }
      formulario_grupos_whatsapp: {
        Row: {
          ativo: boolean
          canal: string
          created_at: string
          formulario_key: string
          grupo_id: string | null
          grupo_nome: string | null
          id: string
          unidade: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          canal?: string
          created_at?: string
          formulario_key: string
          grupo_id?: string | null
          grupo_nome?: string | null
          id?: string
          unidade: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          canal?: string
          created_at?: string
          formulario_key?: string
          grupo_id?: string | null
          grupo_nome?: string | null
          id?: string
          unidade?: string
          updated_at?: string
        }
        Relationships: []
      }
      formulario_lembretes: {
        Row: {
          atividade_id: string | null
          chave: string
          created_at: string
          data: string
          erro_zapi: string | null
          formulario_tipo: string
          formulario_titulo: string | null
          horario_lembrete: string
          horario_previsto: string | null
          id: string
          responsavel_id: string | null
          responsavel_nome: string | null
          responsavel_telefone: string | null
          status_lembrete: string
          status_preenchimento: string | null
          tentativas: number
          turno: string | null
          unidade_id: string
          unidade_nome: string | null
          updated_at: string
          zapi_response: Json | null
        }
        ComputedFields: never
        Insert: {
          atividade_id?: string | null
          chave: string
          created_at?: string
          data: string
          erro_zapi?: string | null
          formulario_tipo: string
          formulario_titulo?: string | null
          horario_lembrete?: string
          horario_previsto?: string | null
          id?: string
          responsavel_id?: string | null
          responsavel_nome?: string | null
          responsavel_telefone?: string | null
          status_lembrete: string
          status_preenchimento?: string | null
          tentativas?: number
          turno?: string | null
          unidade_id: string
          unidade_nome?: string | null
          updated_at?: string
          zapi_response?: Json | null
        }
        Update: {
          atividade_id?: string | null
          chave?: string
          created_at?: string
          data?: string
          erro_zapi?: string | null
          formulario_tipo?: string
          formulario_titulo?: string | null
          horario_lembrete?: string
          horario_previsto?: string | null
          id?: string
          responsavel_id?: string | null
          responsavel_nome?: string | null
          responsavel_telefone?: string | null
          status_lembrete?: string
          status_preenchimento?: string | null
          tentativas?: number
          turno?: string | null
          unidade_id?: string
          unidade_nome?: string | null
          updated_at?: string
          zapi_response?: Json | null
        }
        Relationships: []
      }
      formulario_respostas: {
        Row: {
          created_at: string
          enviado_grupo: boolean
          formulario_id: string
          id: string
          respondido_por_nome: string
          respondido_por_telefone: string | null
          respostas: NonNullable<Json>
          unidade_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enviado_grupo?: boolean
          formulario_id: string
          id?: string
          respondido_por_nome: string
          respondido_por_telefone?: string | null
          respostas?: NonNullable<Json>
          unidade_id: string
        }
        Update: {
          created_at?: string
          enviado_grupo?: boolean
          formulario_id?: string
          id?: string
          respondido_por_nome?: string
          respondido_por_telefone?: string | null
          respostas?: NonNullable<Json>
          unidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "formulario_respostas_formulario_id_fkey"
            columns: ["formulario_id"]
            isOneToOne: false
            referencedRelation: "formularios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "formulario_respostas_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      formularios: {
        Row: {
          ativo: boolean
          created_at: string
          created_by: string | null
          descricao: string | null
          id: string
          setor: string
          titulo: string
          turno: string
          unidade_id: string
          updated_at: string
          whatsapp_grupo: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          setor?: string
          titulo: string
          turno?: string
          unidade_id: string
          updated_at?: string
          whatsapp_grupo?: string | null
        }
        Update: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          setor?: string
          titulo?: string
          turno?: string
          unidade_id?: string
          updated_at?: string
          whatsapp_grupo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "formularios_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      fornecedores: {
        Row: {
          ativo: boolean
          cnpj: string | null
          created_at: string
          email: string | null
          id: string
          lead_time_dias: number
          nome: string
          observacoes: string | null
          telefone: string | null
          unidade_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cnpj?: string | null
          created_at?: string
          email?: string | null
          id?: string
          lead_time_dias?: number
          nome: string
          observacoes?: string | null
          telefone?: string | null
          unidade_id?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          cnpj?: string | null
          created_at?: string
          email?: string | null
          id?: string
          lead_time_dias?: number
          nome?: string
          observacoes?: string | null
          telefone?: string | null
          unidade_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fornecedores_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      fu_transicao_config: {
        Row: {
          aprovacao: string | null
          aprovado_em: string | null
          ciclos_desde: string | null
          familia: string
          modo: string
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aprovacao?: string | null
          aprovado_em?: string | null
          ciclos_desde?: string | null
          familia: string
          modo?: string
          unidade_id: string
          updated_at?: string
        }
        Update: {
          aprovacao?: string | null
          aprovado_em?: string | null
          ciclos_desde?: string | null
          familia?: string
          modo?: string
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fu_transicao_config_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      fu_transicao_config_historico: {
        Row: {
          anterior: Json | null
          atual: Json | null
          created_at: string
          entidade: string
          id: string
          operacao: string
        }
        ComputedFields: never
        Insert: {
          anterior?: Json | null
          atual?: Json | null
          created_at?: string
          entidade: string
          id?: string
          operacao: string
        }
        Update: {
          anterior?: Json | null
          atual?: Json | null
          created_at?: string
          entidade?: string
          id?: string
          operacao?: string
        }
        Relationships: []
      }
      fu_transicao_eventos: {
        Row: {
          chave: string
          ciclo_id: string | null
          contexto: NonNullable<Json>
          created_at: string
          estado: string
          etapa: string
          familia: string
          id: string
          lead_id: string
          legado_id: string | null
          modo: string
          motivo: string
          substitutos: NonNullable<Json>
          unidade_id: string
        }
        ComputedFields: never
        Insert: {
          chave: string
          ciclo_id?: string | null
          contexto: NonNullable<Json>
          created_at?: string
          estado: string
          etapa: string
          familia: string
          id?: string
          lead_id: string
          legado_id?: string | null
          modo: string
          motivo: string
          substitutos: NonNullable<Json>
          unidade_id: string
        }
        Update: {
          chave?: string
          ciclo_id?: string | null
          contexto?: NonNullable<Json>
          created_at?: string
          estado?: string
          etapa?: string
          familia?: string
          id?: string
          lead_id?: string
          legado_id?: string | null
          modo?: string
          motivo?: string
          substitutos?: NonNullable<Json>
          unidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fu_transicao_eventos_ciclo_id_fkey"
            columns: ["ciclo_id"]
            isOneToOne: false
            referencedRelation: "interacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fu_transicao_eventos_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fu_transicao_eventos_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      fu_transicao_homologacoes: {
        Row: {
          autorizacao: string
          autorizado_em: string
          evidencias: NonNullable<Json>
          homologado_em: string
          substituto: string
          unidade_id: string
        }
        ComputedFields: never
        Insert: {
          autorizacao: string
          autorizado_em: string
          evidencias: NonNullable<Json>
          homologado_em?: string
          substituto: string
          unidade_id: string
        }
        Update: {
          autorizacao?: string
          autorizado_em?: string
          evidencias?: NonNullable<Json>
          homologado_em?: string
          substituto?: string
          unidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fu_transicao_homologacoes_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      gestao_lancamentos_semanais: {
        Row: {
          cancelamentos: number
          comparecimentos: number
          created_at: string
          created_by: string | null
          experimentais_agendados: number
          follow_ups_pendentes: number
          id: string
          matriculas_fechadas: number
          observacoes: string | null
          receita_semana: number
          semana_referencia: string
          total_alunos_ativos: number
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancelamentos?: number
          comparecimentos?: number
          created_at?: string
          created_by?: string | null
          experimentais_agendados?: number
          follow_ups_pendentes?: number
          id?: string
          matriculas_fechadas?: number
          observacoes?: string | null
          receita_semana?: number
          semana_referencia: string
          total_alunos_ativos?: number
          unidade_id: string
          updated_at?: string
        }
        Update: {
          cancelamentos?: number
          comparecimentos?: number
          created_at?: string
          created_by?: string | null
          experimentais_agendados?: number
          follow_ups_pendentes?: number
          id?: string
          matriculas_fechadas?: number
          observacoes?: string | null
          receita_semana?: number
          semana_referencia?: string
          total_alunos_ativos?: number
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gestao_lancamentos_semanais_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      gestao_metas: {
        Row: {
          alunos_ativos_manual: number
          alunos_ativos_semana_anterior: number
          cac_manual: number
          capacidade_alunos: number
          created_at: string
          evasao_pct_manual: number
          id: string
          meta_alunos_mes: number
          meta_intermediaria_alunos_mes: number
          meta_matriculas_semana: number
          meta_ocupacao_pct: number
          meta_receita_mes: number
          meta_taxa_comparecimento_pct: number
          meta_taxa_conversao_pct: number
          supermeta_alunos_mes: number
          ticket_medio_real: number
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alunos_ativos_manual?: number
          alunos_ativos_semana_anterior?: number
          cac_manual?: number
          capacidade_alunos?: number
          created_at?: string
          evasao_pct_manual?: number
          id?: string
          meta_alunos_mes?: number
          meta_intermediaria_alunos_mes?: number
          meta_matriculas_semana?: number
          meta_ocupacao_pct?: number
          meta_receita_mes?: number
          meta_taxa_comparecimento_pct?: number
          meta_taxa_conversao_pct?: number
          supermeta_alunos_mes?: number
          ticket_medio_real?: number
          unidade_id: string
          updated_at?: string
        }
        Update: {
          alunos_ativos_manual?: number
          alunos_ativos_semana_anterior?: number
          cac_manual?: number
          capacidade_alunos?: number
          created_at?: string
          evasao_pct_manual?: number
          id?: string
          meta_alunos_mes?: number
          meta_intermediaria_alunos_mes?: number
          meta_matriculas_semana?: number
          meta_ocupacao_pct?: number
          meta_receita_mes?: number
          meta_taxa_comparecimento_pct?: number
          meta_taxa_conversao_pct?: number
          supermeta_alunos_mes?: number
          ticket_medio_real?: number
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gestao_metas_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: true
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      gmail_financeiro_config: {
        Row: {
          ativo: boolean
          autenticacao_status: string
          autenticacao_verificada_em: string | null
          centros_custo: NonNullable<Json>
          checkpoint_ativa: boolean
          checkpoint_consulta: string | null
          checkpoint_iniciada_em: string | null
          checkpoint_token: string | null
          consulta: string
          criar_contas: boolean
          dominios_links: string[]
          email_conta: string | null
          horarios: string[]
          id: number
          limite_emails: number
          limite_paginas: number
          marcador: string | null
          modo: string
          notificar_telegram: boolean
          operacao_assistida_ate: string | null
          operacao_assistida_iniciada_em: string | null
          tamanho_pagina: number
          ultima_history_id: string | null
          ultima_sync_em: string | null
          unidade_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          autenticacao_status?: string
          autenticacao_verificada_em?: string | null
          centros_custo?: NonNullable<Json>
          checkpoint_ativa?: boolean
          checkpoint_consulta?: string | null
          checkpoint_iniciada_em?: string | null
          checkpoint_token?: string | null
          consulta?: string
          criar_contas?: boolean
          dominios_links?: string[]
          email_conta?: string | null
          horarios?: string[]
          id?: number
          limite_emails?: number
          limite_paginas?: number
          marcador?: string | null
          modo?: string
          notificar_telegram?: boolean
          operacao_assistida_ate?: string | null
          operacao_assistida_iniciada_em?: string | null
          tamanho_pagina?: number
          ultima_history_id?: string | null
          ultima_sync_em?: string | null
          unidade_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ativo?: boolean
          autenticacao_status?: string
          autenticacao_verificada_em?: string | null
          centros_custo?: NonNullable<Json>
          checkpoint_ativa?: boolean
          checkpoint_consulta?: string | null
          checkpoint_iniciada_em?: string | null
          checkpoint_token?: string | null
          consulta?: string
          criar_contas?: boolean
          dominios_links?: string[]
          email_conta?: string | null
          horarios?: string[]
          id?: number
          limite_emails?: number
          limite_paginas?: number
          marcador?: string | null
          modo?: string
          notificar_telegram?: boolean
          operacao_assistida_ate?: string | null
          operacao_assistida_iniciada_em?: string | null
          tamanho_pagina?: number
          ultima_history_id?: string | null
          ultima_sync_em?: string | null
          unidade_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gmail_financeiro_config_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      gmail_financeiro_contas: {
        Row: {
          ativo_rotina: boolean
          autenticacao_status: string
          autenticacao_verificada_em: string | null
          chave: string
          checkpoint_ativa: boolean
          checkpoint_consulta: string | null
          checkpoint_token: string | null
          email_conta: string | null
          email_esperado: string
          homologada_em: string | null
          marcador_obrigatorio: string
          secret_nome: string
          ultima_sync_em: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo_rotina?: boolean
          autenticacao_status?: string
          autenticacao_verificada_em?: string | null
          chave: string
          checkpoint_ativa?: boolean
          checkpoint_consulta?: string | null
          checkpoint_token?: string | null
          email_conta?: string | null
          email_esperado: string
          homologada_em?: string | null
          marcador_obrigatorio: string
          secret_nome: string
          ultima_sync_em?: string | null
          updated_at?: string
        }
        Update: {
          ativo_rotina?: boolean
          autenticacao_status?: string
          autenticacao_verificada_em?: string | null
          chave?: string
          checkpoint_ativa?: boolean
          checkpoint_consulta?: string | null
          checkpoint_token?: string | null
          email_conta?: string | null
          email_esperado?: string
          homologada_em?: string | null
          marcador_obrigatorio?: string
          secret_nome?: string
          ultima_sync_em?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      gmail_financeiro_documentos: {
        Row: {
          anexo_id: string
          assunto: string | null
          conta_correspondente: string | null
          conta_origem: string
          created_at: string
          dados: Json | null
          documento_correspondente: string | null
          execucao_id: string | null
          id: string
          link_email: string | null
          message_id: string
          metodo_extracao: string | null
          mime: string | null
          motivo: string | null
          nome_arquivo: string | null
          origem: string
          recebido_em: string | null
          remetente: string | null
          sha256: string | null
          status: string
          telegram_doc_correspondente: string | null
          unidade_id: string | null
          url_origem: string | null
        }
        ComputedFields: never
        Insert: {
          anexo_id?: string
          assunto?: string | null
          conta_correspondente?: string | null
          conta_origem?: string
          created_at?: string
          dados?: Json | null
          documento_correspondente?: string | null
          execucao_id?: string | null
          id?: string
          link_email?: string | null
          message_id: string
          metodo_extracao?: string | null
          mime?: string | null
          motivo?: string | null
          nome_arquivo?: string | null
          origem?: string
          recebido_em?: string | null
          remetente?: string | null
          sha256?: string | null
          status: string
          telegram_doc_correspondente?: string | null
          unidade_id?: string | null
          url_origem?: string | null
        }
        Update: {
          anexo_id?: string
          assunto?: string | null
          conta_correspondente?: string | null
          conta_origem?: string
          created_at?: string
          dados?: Json | null
          documento_correspondente?: string | null
          execucao_id?: string | null
          id?: string
          link_email?: string | null
          message_id?: string
          metodo_extracao?: string | null
          mime?: string | null
          motivo?: string | null
          nome_arquivo?: string | null
          origem?: string
          recebido_em?: string | null
          remetente?: string | null
          sha256?: string | null
          status?: string
          telegram_doc_correspondente?: string | null
          unidade_id?: string | null
          url_origem?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gmail_financeiro_documentos_documento_correspondente_fkey"
            columns: ["documento_correspondente"]
            isOneToOne: false
            referencedRelation: "gmail_financeiro_documentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gmail_financeiro_documentos_execucao_id_fkey"
            columns: ["execucao_id"]
            isOneToOne: false
            referencedRelation: "gmail_financeiro_execucoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gmail_financeiro_documentos_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      gmail_financeiro_execucoes: {
        Row: {
          chamadas_ia: number
          conta_origem: string
          cursor_token: string | null
          documentos: number
          documentos_link: number
          duplicidades: number
          duracao_ms: number
          emails: number
          emails_encontrados: number
          erro: string | null
          finalizado_em: string | null
          id: string
          iniciado_em: string
          limite_emails: number
          origem: string
          paginas: number
          pendencias: number
          status: string
          total_estimado: number | null
        }
        ComputedFields: never
        Insert: {
          chamadas_ia?: number
          conta_origem?: string
          cursor_token?: string | null
          documentos?: number
          documentos_link?: number
          duplicidades?: number
          duracao_ms?: number
          emails?: number
          emails_encontrados?: number
          erro?: string | null
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string
          limite_emails?: number
          origem: string
          paginas?: number
          pendencias?: number
          status?: string
          total_estimado?: number | null
        }
        Update: {
          chamadas_ia?: number
          conta_origem?: string
          cursor_token?: string | null
          documentos?: number
          documentos_link?: number
          duplicidades?: number
          duracao_ms?: number
          emails?: number
          emails_encontrados?: number
          erro?: string | null
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string
          limite_emails?: number
          origem?: string
          paginas?: number
          pendencias?: number
          status?: string
          total_estimado?: number | null
        }
        Relationships: []
      }
      gmail_financeiro_mensagens: {
        Row: {
          atualizado_em: string
          conta_origem: string
          erro: string | null
          execucao_id: string | null
          history_id: string | null
          message_id: string
          processado_em: string | null
          proxima_tentativa_em: string | null
          status: string
          tentativas: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          conta_origem?: string
          erro?: string | null
          execucao_id?: string | null
          history_id?: string | null
          message_id: string
          processado_em?: string | null
          proxima_tentativa_em?: string | null
          status: string
          tentativas?: number
        }
        Update: {
          atualizado_em?: string
          conta_origem?: string
          erro?: string | null
          execucao_id?: string | null
          history_id?: string | null
          message_id?: string
          processado_em?: string | null
          proxima_tentativa_em?: string | null
          status?: string
          tentativas?: number
        }
        Relationships: [
          {
            foreignKeyName: "gmail_financeiro_mensagens_execucao_id_fkey"
            columns: ["execucao_id"]
            isOneToOne: false
            referencedRelation: "gmail_financeiro_execucoes"
            referencedColumns: ["id"]
          },
        ]
      }
      indicacoes_beneficios_revalidacoes: {
        Row: {
          competencia: string
          criado_em: string
          evidencia: NonNullable<Json>
          hash_evidencia: string
          id: string
          indicador_abc_id: number
          motivo_alteracao: string
          resultado: NonNullable<Json>
          simulacao: boolean
          unidade_id: string
          versao_motor: string
        }
        ComputedFields: never
        Insert: {
          competencia: string
          criado_em?: string
          evidencia: NonNullable<Json>
          hash_evidencia: string
          id?: string
          indicador_abc_id: number
          motivo_alteracao: string
          resultado: NonNullable<Json>
          simulacao?: boolean
          unidade_id: string
          versao_motor: string
        }
        Update: {
          competencia?: string
          criado_em?: string
          evidencia?: NonNullable<Json>
          hash_evidencia?: string
          id?: string
          indicador_abc_id?: number
          motivo_alteracao?: string
          resultado?: NonNullable<Json>
          simulacao?: boolean
          unidade_id?: string
          versao_motor?: string
        }
        Relationships: []
      }
      indicacoes_registro: {
        Row: {
          canal_atendimento: string | null
          id: string
          indicado_abc_id: number
          indicado_nome: string
          indicador_abc_id: number | null
          indicador_nome: string | null
          interacao_id: string | null
          lead_indicado_id: string | null
          motivo: string | null
          nome_original: string | null
          origem_aquisicao: string | null
          origem_registro: string
          registrado_em: string
          registrado_por: string
          status: string
          substitui_registro_id: string | null
          unidade_id: string
        }
        ComputedFields: never
        Insert: {
          canal_atendimento?: string | null
          id?: string
          indicado_abc_id: number
          indicado_nome: string
          indicador_abc_id?: number | null
          indicador_nome?: string | null
          interacao_id?: string | null
          lead_indicado_id?: string | null
          motivo?: string | null
          nome_original?: string | null
          origem_aquisicao?: string | null
          origem_registro: string
          registrado_em?: string
          registrado_por: string
          status: string
          substitui_registro_id?: string | null
          unidade_id: string
        }
        Update: {
          canal_atendimento?: string | null
          id?: string
          indicado_abc_id?: number
          indicado_nome?: string
          indicador_abc_id?: number | null
          indicador_nome?: string | null
          interacao_id?: string | null
          lead_indicado_id?: string | null
          motivo?: string | null
          nome_original?: string | null
          origem_aquisicao?: string | null
          origem_registro?: string
          registrado_em?: string
          registrado_por?: string
          status?: string
          substitui_registro_id?: string | null
          unidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "indicacoes_registro_substitui_registro_id_fkey"
            columns: ["substitui_registro_id"]
            isOneToOne: false
            referencedRelation: "indicacoes_registro"
            referencedColumns: ["id"]
          },
        ]
      }
      indicacoes_registro_historico: {
        Row: {
          acao: string
          criado_em: string
          dados: NonNullable<Json>
          id: string
          registro_id: string
          unidade_id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          criado_em?: string
          dados: NonNullable<Json>
          id?: string
          registro_id: string
          unidade_id: string
          usuario_id: string
        }
        Update: {
          acao?: string
          criado_em?: string
          dados?: NonNullable<Json>
          id?: string
          registro_id?: string
          unidade_id?: string
          usuario_id?: string
        }
        Relationships: []
      }
      insumos: {
        Row: {
          ativo: boolean
          categoria: string
          codigo_insumo: string
          created_at: string
          custo_unitario: number
          estoque_seguranca_dias: number
          fornecedor_id: string | null
          fornecedor_padrao: string | null
          id: string
          lead_time_dias: number
          media_diaria_manual: number | null
          nome_insumo: string
          quantidade_minima: number
          quantidade_minima_compra: number
          unidade_id: string | null
          unidade_medida: string
          updated_at: string
          usar_media_manual: boolean
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria: string
          codigo_insumo: string
          created_at?: string
          custo_unitario?: number
          estoque_seguranca_dias?: number
          fornecedor_id?: string | null
          fornecedor_padrao?: string | null
          id?: string
          lead_time_dias?: number
          media_diaria_manual?: number | null
          nome_insumo: string
          quantidade_minima?: number
          quantidade_minima_compra?: number
          unidade_id?: string | null
          unidade_medida: string
          updated_at?: string
          usar_media_manual?: boolean
        }
        Update: {
          ativo?: boolean
          categoria?: string
          codigo_insumo?: string
          created_at?: string
          custo_unitario?: number
          estoque_seguranca_dias?: number
          fornecedor_id?: string | null
          fornecedor_padrao?: string | null
          id?: string
          lead_time_dias?: number
          media_diaria_manual?: number | null
          nome_insumo?: string
          quantidade_minima?: number
          quantidade_minima_compra?: number
          unidade_id?: string | null
          unidade_medida?: string
          updated_at?: string
          usar_media_manual?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "insumos_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "insumos_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      integracao_requisicoes: {
        Row: {
          autenticacao: string
          created_at: string
          duracao_ms: number
          id: number
          integracao: string
          metodo: string
          modo: string | null
          motivo: string | null
          recebida_em: string
          requisicao_id: string
          status_http: number
          token_presente: boolean
        }
        ComputedFields: never
        Insert: {
          autenticacao: string
          created_at?: string
          duracao_ms: number
          id?: never
          integracao: string
          metodo: string
          modo?: string | null
          motivo?: string | null
          recebida_em: string
          requisicao_id: string
          status_http: number
          token_presente: boolean
        }
        Update: {
          autenticacao?: string
          created_at?: string
          duracao_ms?: number
          id?: never
          integracao?: string
          metodo?: string
          modo?: string | null
          motivo?: string | null
          recebida_em?: string
          requisicao_id?: string
          status_http?: number
          token_presente?: boolean
        }
        Relationships: []
      }
      integracoes: {
        Row: {
          active: boolean
          connected_at: string | null
          created_at: string
          external_id: string | null
          external_name: string | null
          external_username: string | null
          falhas_seguidas: number
          id: string
          provider: string
          reservada_ate: string | null
          status: string
          tentativa_em: string | null
          updated_at: string
          verificado_em: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          connected_at?: string | null
          created_at?: string
          external_id?: string | null
          external_name?: string | null
          external_username?: string | null
          falhas_seguidas?: number
          id?: string
          provider: string
          reservada_ate?: string | null
          status?: string
          tentativa_em?: string | null
          updated_at?: string
          verificado_em?: string | null
        }
        Update: {
          active?: boolean
          connected_at?: string | null
          created_at?: string
          external_id?: string | null
          external_name?: string | null
          external_username?: string | null
          falhas_seguidas?: number
          id?: string
          provider?: string
          reservada_ate?: string | null
          status?: string
          tentativa_em?: string | null
          updated_at?: string
          verificado_em?: string | null
        }
        Relationships: []
      }
      interacoes: {
        Row: {
          agendado_evo: boolean
          agendou_experimental: boolean | null
          atendido_por: string | null
          atendido_por_tipo: string | null
          boas_vindas_enviada_em: string | null
          cadastrado_por: string | null
          cancelado: boolean
          cancelado_em: string | null
          comissao_cadastrador: number | null
          comissao_comercial: number | null
          comissao_recepcao: number | null
          compareceu: boolean | null
          compareceu_em: string | null
          confirmado: boolean | null
          contato_meta: Json | null
          created_at: string
          created_by: string | null
          data_avaliacao: string | null
          data_experimental: string | null
          data_fechamento: string | null
          data_interacao: string
          data_reagendamento: string | null
          data_vencimento: string | null
          descricao: string | null
          fechou_matricula: boolean | null
          feedback_pos_aula_enviado_em: string | null
          hora_avaliacao: string | null
          hora_experimental: string | null
          id: string
          indicacao_evidencia: Json | null
          indicacao_vinculada_em: string | null
          indicacao_vinculada_por: string | null
          indicador_lead_id: string | null
          lead_id: string
          motivo_cancelamento: string | null
          origem_fechamento: string | null
          plano_escolhido: string | null
          quem_agendou: string | null
          quem_indicou: string | null
          reagendou: boolean | null
          responsavel_fechamento: string | null
          status_avaliacao: string | null
          tipo: string
          tipo_atendimento: string | null
          treinador_experimental: string | null
          treinador_responsavel: string | null
          unidade_id: string
          valor_plano: number | null
        }
        ComputedFields: never
        Insert: {
          agendado_evo?: boolean
          agendou_experimental?: boolean | null
          atendido_por?: string | null
          atendido_por_tipo?: string | null
          boas_vindas_enviada_em?: string | null
          cadastrado_por?: string | null
          cancelado?: boolean
          cancelado_em?: string | null
          comissao_cadastrador?: number | null
          comissao_comercial?: number | null
          comissao_recepcao?: number | null
          compareceu?: boolean | null
          compareceu_em?: string | null
          confirmado?: boolean | null
          contato_meta?: Json | null
          created_at?: string
          created_by?: string | null
          data_avaliacao?: string | null
          data_experimental?: string | null
          data_fechamento?: string | null
          data_interacao?: string
          data_reagendamento?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          fechou_matricula?: boolean | null
          feedback_pos_aula_enviado_em?: string | null
          hora_avaliacao?: string | null
          hora_experimental?: string | null
          id?: string
          indicacao_evidencia?: Json | null
          indicacao_vinculada_em?: string | null
          indicacao_vinculada_por?: string | null
          indicador_lead_id?: string | null
          lead_id: string
          motivo_cancelamento?: string | null
          origem_fechamento?: string | null
          plano_escolhido?: string | null
          quem_agendou?: string | null
          quem_indicou?: string | null
          reagendou?: boolean | null
          responsavel_fechamento?: string | null
          status_avaliacao?: string | null
          tipo: string
          tipo_atendimento?: string | null
          treinador_experimental?: string | null
          treinador_responsavel?: string | null
          unidade_id?: string
          valor_plano?: number | null
        }
        Update: {
          agendado_evo?: boolean
          agendou_experimental?: boolean | null
          atendido_por?: string | null
          atendido_por_tipo?: string | null
          boas_vindas_enviada_em?: string | null
          cadastrado_por?: string | null
          cancelado?: boolean
          cancelado_em?: string | null
          comissao_cadastrador?: number | null
          comissao_comercial?: number | null
          comissao_recepcao?: number | null
          compareceu?: boolean | null
          compareceu_em?: string | null
          confirmado?: boolean | null
          contato_meta?: Json | null
          created_at?: string
          created_by?: string | null
          data_avaliacao?: string | null
          data_experimental?: string | null
          data_fechamento?: string | null
          data_interacao?: string
          data_reagendamento?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          fechou_matricula?: boolean | null
          feedback_pos_aula_enviado_em?: string | null
          hora_avaliacao?: string | null
          hora_experimental?: string | null
          id?: string
          indicacao_evidencia?: Json | null
          indicacao_vinculada_em?: string | null
          indicacao_vinculada_por?: string | null
          indicador_lead_id?: string | null
          lead_id?: string
          motivo_cancelamento?: string | null
          origem_fechamento?: string | null
          plano_escolhido?: string | null
          quem_agendou?: string | null
          quem_indicou?: string | null
          reagendou?: boolean | null
          responsavel_fechamento?: string | null
          status_avaliacao?: string | null
          tipo?: string
          tipo_atendimento?: string | null
          treinador_experimental?: string | null
          treinador_responsavel?: string | null
          unidade_id?: string
          valor_plano?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "interacoes_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interacoes_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      interacoes_comissao_ajustes: {
        Row: {
          ajustado_por: string
          anterior: NonNullable<Json>
          criado_em: string
          id: string
          interacao_id: string
          justificativa: string
          novo: NonNullable<Json>
          papel: string
          unidade_id: string | null
        }
        ComputedFields: never
        Insert: {
          ajustado_por: string
          anterior: NonNullable<Json>
          criado_em?: string
          id?: string
          interacao_id: string
          justificativa: string
          novo: NonNullable<Json>
          papel: string
          unidade_id?: string | null
        }
        Update: {
          ajustado_por?: string
          anterior?: NonNullable<Json>
          criado_em?: string
          id?: string
          interacao_id?: string
          justificativa?: string
          novo?: NonNullable<Json>
          papel?: string
          unidade_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "interacoes_comissao_ajustes_interacao_id_fkey"
            columns: ["interacao_id"]
            isOneToOne: false
            referencedRelation: "interacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      investimentos_marketing: {
        Row: {
          created_at: string
          created_by: string | null
          data_fim: string
          data_inicio: string
          id: string
          observacoes: string | null
          unidade_id: string
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          data_fim: string
          data_inicio: string
          id?: string
          observacoes?: string | null
          unidade_id?: string
          updated_at?: string
          valor?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          data_fim?: string
          data_inicio?: string
          id?: string
          observacoes?: string | null
          unidade_id?: string
          updated_at?: string
          valor?: number
        }
        Relationships: []
      }
      leads: {
        Row: {
          atendido_por: string | null
          atendimento_id: string | null
          ativo: boolean
          cadastrado_por: string | null
          cep: string | null
          confirmacao_24h_enviada_em: string | null
          confirmacao_2h_enviada_em: string | null
          confirmacao_imediata_enviada_em: string | null
          convertido_em_aluno_at: string | null
          created_at: string
          created_by: string | null
          data_aula_experimental: string | null
          data_perda: string | null
          email: string | null
          follow_up_enviado_em: string | null
          follow_up_responsavel: string | null
          follow_up_whatsapp_enviado: boolean | null
          fonte: string | null
          hora_aula_experimental: string | null
          id: string
          is_matriculado: boolean
          motivo_perda: string | null
          nivel_interesse: string | null
          nivel_interesse_atualizado_em: string | null
          nivel_interesse_atualizado_por: string | null
          nome: string
          observacoes: string | null
          origem: string | null
          pausado_fu: boolean
          pausado_fu_em: string | null
          pausado_fu_por: string | null
          plano_escolhido: string | null
          status_conversa: string | null
          status_funil: string
          status_taxa_experimental: string | null
          telefone: string | null
          telefone_normalizado: string | null
          treinador_experimental: string | null
          ultima_interacao_at: string | null
          unidade_id: string
          updated_at: string
          user_id: string | null
          valor_pipeline: number | null
        }
        ComputedFields: never
        Insert: {
          atendido_por?: string | null
          atendimento_id?: string | null
          ativo?: boolean
          cadastrado_por?: string | null
          cep?: string | null
          confirmacao_24h_enviada_em?: string | null
          confirmacao_2h_enviada_em?: string | null
          confirmacao_imediata_enviada_em?: string | null
          convertido_em_aluno_at?: string | null
          created_at?: string
          created_by?: string | null
          data_aula_experimental?: string | null
          data_perda?: string | null
          email?: string | null
          follow_up_enviado_em?: string | null
          follow_up_responsavel?: string | null
          follow_up_whatsapp_enviado?: boolean | null
          fonte?: string | null
          hora_aula_experimental?: string | null
          id?: string
          is_matriculado?: boolean
          motivo_perda?: string | null
          nivel_interesse?: string | null
          nivel_interesse_atualizado_em?: string | null
          nivel_interesse_atualizado_por?: string | null
          nome: string
          observacoes?: string | null
          origem?: string | null
          pausado_fu?: boolean
          pausado_fu_em?: string | null
          pausado_fu_por?: string | null
          plano_escolhido?: string | null
          status_conversa?: string | null
          status_funil?: string
          status_taxa_experimental?: string | null
          telefone?: string | null
          telefone_normalizado?: string | null
          treinador_experimental?: string | null
          ultima_interacao_at?: string | null
          unidade_id?: string
          updated_at?: string
          user_id?: string | null
          valor_pipeline?: number | null
        }
        Update: {
          atendido_por?: string | null
          atendimento_id?: string | null
          ativo?: boolean
          cadastrado_por?: string | null
          cep?: string | null
          confirmacao_24h_enviada_em?: string | null
          confirmacao_2h_enviada_em?: string | null
          confirmacao_imediata_enviada_em?: string | null
          convertido_em_aluno_at?: string | null
          created_at?: string
          created_by?: string | null
          data_aula_experimental?: string | null
          data_perda?: string | null
          email?: string | null
          follow_up_enviado_em?: string | null
          follow_up_responsavel?: string | null
          follow_up_whatsapp_enviado?: boolean | null
          fonte?: string | null
          hora_aula_experimental?: string | null
          id?: string
          is_matriculado?: boolean
          motivo_perda?: string | null
          nivel_interesse?: string | null
          nivel_interesse_atualizado_em?: string | null
          nivel_interesse_atualizado_por?: string | null
          nome?: string
          observacoes?: string | null
          origem?: string | null
          pausado_fu?: boolean
          pausado_fu_em?: string | null
          pausado_fu_por?: string | null
          plano_escolhido?: string | null
          status_conversa?: string | null
          status_funil?: string
          status_taxa_experimental?: string | null
          telefone?: string | null
          telefone_normalizado?: string | null
          treinador_experimental?: string | null
          ultima_interacao_at?: string | null
          unidade_id?: string
          updated_at?: string
          user_id?: string | null
          valor_pipeline?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_atendimento_id_fkey"
            columns: ["atendimento_id"]
            isOneToOne: false
            referencedRelation: "agente_atendimentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      movimentacoes_estoque: {
        Row: {
          created_at: string
          created_by: string | null
          fornecedor: string | null
          id: string
          insumo_id: string
          nota_fiscal: string | null
          observacao: string | null
          quantidade: number
          responsavel: string
          setor: string | null
          tipo: string
          unidade_id: string
          valor_total: number | null
          valor_unitario: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          fornecedor?: string | null
          id?: string
          insumo_id: string
          nota_fiscal?: string | null
          observacao?: string | null
          quantidade: number
          responsavel: string
          setor?: string | null
          tipo: string
          unidade_id?: string
          valor_total?: number | null
          valor_unitario?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          fornecedor?: string | null
          id?: string
          insumo_id?: string
          nota_fiscal?: string | null
          observacao?: string | null
          quantidade?: number
          responsavel?: string
          setor?: string | null
          tipo?: string
          unidade_id?: string
          valor_total?: number | null
          valor_unitario?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "movimentacoes_estoque_insumo_id_fkey"
            columns: ["insumo_id"]
            isOneToOne: false
            referencedRelation: "insumos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      nps_convites: {
        Row: {
          aluno_nome: string
          atualizado_em: string
          competencia: string
          confirmado_em: string | null
          confirmado_por: string | null
          confirmado_por_nome: string | null
          created_at: string
          data_envio: string
          id: string
          lead_id: string
          prioridade: string
          status: string
          telefone: string | null
          telegram_chat_id: number | null
          telegram_message_id: number | null
          turno: string
          unidade_id: string
        }
        ComputedFields: never
        Insert: {
          aluno_nome: string
          atualizado_em?: string
          competencia: string
          confirmado_em?: string | null
          confirmado_por?: string | null
          confirmado_por_nome?: string | null
          created_at?: string
          data_envio: string
          id?: string
          lead_id: string
          prioridade: string
          status?: string
          telefone?: string | null
          telegram_chat_id?: number | null
          telegram_message_id?: number | null
          turno: string
          unidade_id: string
        }
        Update: {
          aluno_nome?: string
          atualizado_em?: string
          competencia?: string
          confirmado_em?: string | null
          confirmado_por?: string | null
          confirmado_por_nome?: string | null
          created_at?: string
          data_envio?: string
          id?: string
          lead_id?: string
          prioridade?: string
          status?: string
          telefone?: string | null
          telegram_chat_id?: number | null
          telegram_message_id?: number | null
          turno?: string
          unidade_id?: string
        }
        Relationships: []
      }
      nps_convites_turnos: {
        Row: {
          criado_em: string
          data_envio: string
          turno: string
          unidade_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          data_envio: string
          turno: string
          unidade_id: string
        }
        Update: {
          criado_em?: string
          data_envio?: string
          turno?: string
          unidade_id?: string
        }
        Relationships: []
      }
      nps_notificacoes_log: {
        Row: {
          aluno_erro: string | null
          aluno_message_id: string | null
          aluno_status: string | null
          aluno_telefone: string | null
          classificacao: string
          created_at: string
          id: string
          interna_erro: string | null
          interna_message_id: string | null
          interna_status: string | null
          nota_nps: number
          payload: Json | null
          responsavel_nome: string | null
          responsavel_telefone: string | null
          resposta_id: string
          unidade_id: string | null
          unidade_nome: string
        }
        ComputedFields: never
        Insert: {
          aluno_erro?: string | null
          aluno_message_id?: string | null
          aluno_status?: string | null
          aluno_telefone?: string | null
          classificacao: string
          created_at?: string
          id?: string
          interna_erro?: string | null
          interna_message_id?: string | null
          interna_status?: string | null
          nota_nps: number
          payload?: Json | null
          responsavel_nome?: string | null
          responsavel_telefone?: string | null
          resposta_id: string
          unidade_id?: string | null
          unidade_nome: string
        }
        Update: {
          aluno_erro?: string | null
          aluno_message_id?: string | null
          aluno_status?: string | null
          aluno_telefone?: string | null
          classificacao?: string
          created_at?: string
          id?: string
          interna_erro?: string | null
          interna_message_id?: string | null
          interna_status?: string | null
          nota_nps?: number
          payload?: Json | null
          responsavel_nome?: string | null
          responsavel_telefone?: string | null
          resposta_id?: string
          unidade_id?: string | null
          unidade_nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "nps_notificacoes_log_resposta_id_fkey"
            columns: ["resposta_id"]
            isOneToOne: false
            referencedRelation: "nps_respostas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nps_notificacoes_log_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      nps_respostas: {
        Row: {
          acao_corretiva: string | null
          categoria: string | null
          comentario: string | null
          created_at: string
          estrelas_equipe: number
          estrelas_estrutura: number
          estrelas_treino: number
          id: string
          lead_id: string | null
          lead_nome: string | null
          nome: string
          nota_nps: number
          pontos_melhoria: string[]
          pontos_positivos: string[]
          prazo: string | null
          status: string
          telegram_chat_id: number | null
          telegram_message_id: number | null
          tempo_aluno: string
          tratado_em: string | null
          tratado_por: string | null
          tratado_por_nome: string | null
          unidade_id: string | null
          unidade_nome: string
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          acao_corretiva?: string | null
          categoria?: never
          comentario?: string | null
          created_at?: string
          estrelas_equipe: number
          estrelas_estrutura: number
          estrelas_treino: number
          id?: string
          lead_id?: string | null
          lead_nome?: string | null
          nome: string
          nota_nps: number
          pontos_melhoria?: string[]
          pontos_positivos?: string[]
          prazo?: string | null
          status?: string
          telegram_chat_id?: number | null
          telegram_message_id?: number | null
          tempo_aluno: string
          tratado_em?: string | null
          tratado_por?: string | null
          tratado_por_nome?: string | null
          unidade_id?: string | null
          unidade_nome: string
          whatsapp: string
        }
        Update: {
          acao_corretiva?: string | null
          categoria?: never
          comentario?: string | null
          created_at?: string
          estrelas_equipe?: number
          estrelas_estrutura?: number
          estrelas_treino?: number
          id?: string
          lead_id?: string | null
          lead_nome?: string | null
          nome?: string
          nota_nps?: number
          pontos_melhoria?: string[]
          pontos_positivos?: string[]
          prazo?: string | null
          status?: string
          telegram_chat_id?: number | null
          telegram_message_id?: number | null
          tempo_aluno?: string
          tratado_em?: string | null
          tratado_por?: string | null
          tratado_por_nome?: string | null
          unidade_id?: string | null
          unidade_nome?: string
          whatsapp?: string
        }
        Relationships: [
          {
            foreignKeyName: "nps_respostas_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nps_respostas_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      operacao_contatos_retencao: {
        Row: {
          aluno_nome: string | null
          aluno_ref: string
          confirmado_em: string
          confirmado_por: string
          confirmado_por_nome: string | null
          id: string
          referencia: string
          tipo: string
          unidade_id: string
        }
        ComputedFields: never
        Insert: {
          aluno_nome?: string | null
          aluno_ref: string
          confirmado_em?: string
          confirmado_por?: string
          confirmado_por_nome?: string | null
          id?: string
          referencia: string
          tipo: string
          unidade_id: string
        }
        Update: {
          aluno_nome?: string | null
          aluno_ref?: string
          confirmado_em?: string
          confirmado_por?: string
          confirmado_por_nome?: string | null
          id?: string
          referencia?: string
          tipo?: string
          unidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "operacao_contatos_retencao_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      operacional_pendencias: {
        Row: {
          categoria: string
          created_at: string
          data: string
          descricao: string | null
          gravidade: string | null
          id: string
          prazo: string | null
          registrado_por: string | null
          responsavel_solucao: string | null
          solucao: string | null
          source_id: string
          source_tabela: string
          status: string
          turno: string | null
          unidade: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          categoria: string
          created_at?: string
          data: string
          descricao?: string | null
          gravidade?: string | null
          id?: string
          prazo?: string | null
          registrado_por?: string | null
          responsavel_solucao?: string | null
          solucao?: string | null
          source_id: string
          source_tabela: string
          status?: string
          turno?: string | null
          unidade: string
          updated_at?: string
        }
        Update: {
          categoria?: string
          created_at?: string
          data?: string
          descricao?: string | null
          gravidade?: string | null
          id?: string
          prazo?: string | null
          registrado_por?: string | null
          responsavel_solucao?: string | null
          solucao?: string | null
          source_id?: string
          source_tabela?: string
          status?: string
          turno?: string | null
          unidade?: string
          updated_at?: string
        }
        Relationships: []
      }
      ops_anexos: {
        Row: {
          arquivo_url: string
          atividade_id: string
          created_at: string
          execucao_id: string | null
          id: string
          nome_arquivo: string | null
          tipo: string | null
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          arquivo_url: string
          atividade_id: string
          created_at?: string
          execucao_id?: string | null
          id?: string
          nome_arquivo?: string | null
          tipo?: string | null
          usuario_id: string
        }
        Update: {
          arquivo_url?: string
          atividade_id?: string
          created_at?: string
          execucao_id?: string | null
          id?: string
          nome_arquivo?: string | null
          tipo?: string | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ops_anexos_atividade_id_fkey"
            columns: ["atividade_id"]
            isOneToOne: false
            referencedRelation: "cronograma_atividades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ops_anexos_execucao_id_fkey"
            columns: ["execucao_id"]
            isOneToOne: false
            referencedRelation: "ops_execucoes"
            referencedColumns: ["id"]
          },
        ]
      }
      ops_comentarios: {
        Row: {
          atividade_id: string
          comentario: string
          created_at: string
          execucao_id: string | null
          id: string
          usuario_id: string
          usuario_nome: string | null
        }
        ComputedFields: never
        Insert: {
          atividade_id: string
          comentario: string
          created_at?: string
          execucao_id?: string | null
          id?: string
          usuario_id: string
          usuario_nome?: string | null
        }
        Update: {
          atividade_id?: string
          comentario?: string
          created_at?: string
          execucao_id?: string | null
          id?: string
          usuario_id?: string
          usuario_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ops_comentarios_atividade_id_fkey"
            columns: ["atividade_id"]
            isOneToOne: false
            referencedRelation: "cronograma_atividades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ops_comentarios_execucao_id_fkey"
            columns: ["execucao_id"]
            isOneToOne: false
            referencedRelation: "ops_execucoes"
            referencedColumns: ["id"]
          },
        ]
      }
      ops_execucoes: {
        Row: {
          atividade_id: string
          cancelado_em: string | null
          cancelado_por: string | null
          concluido_em: string | null
          concluido_por: string | null
          created_at: string
          data_execucao: string
          id: string
          iniciado_em: string | null
          iniciado_por: string | null
          motivo_cancelamento: string | null
          observacao: string | null
          status: string
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          atividade_id: string
          cancelado_em?: string | null
          cancelado_por?: string | null
          concluido_em?: string | null
          concluido_por?: string | null
          created_at?: string
          data_execucao: string
          id?: string
          iniciado_em?: string | null
          iniciado_por?: string | null
          motivo_cancelamento?: string | null
          observacao?: string | null
          status?: string
          unidade_id: string
          updated_at?: string
        }
        Update: {
          atividade_id?: string
          cancelado_em?: string | null
          cancelado_por?: string | null
          concluido_em?: string | null
          concluido_por?: string | null
          created_at?: string
          data_execucao?: string
          id?: string
          iniciado_em?: string | null
          iniciado_por?: string | null
          motivo_cancelamento?: string | null
          observacao?: string | null
          status?: string
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ops_execucoes_atividade_id_fkey"
            columns: ["atividade_id"]
            isOneToOne: false
            referencedRelation: "cronograma_atividades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ops_execucoes_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      ops_execucoes_arquivo_inativas: {
        Row: {
          arquivado_em: string | null
          atividade_id: string | null
          cancelado_em: string | null
          cancelado_por: string | null
          concluido_em: string | null
          concluido_por: string | null
          created_at: string | null
          data_execucao: string | null
          id: string | null
          iniciado_em: string | null
          iniciado_por: string | null
          motivo_cancelamento: string | null
          observacao: string | null
          status: string | null
          unidade_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          arquivado_em?: string | null
          atividade_id?: string | null
          cancelado_em?: string | null
          cancelado_por?: string | null
          concluido_em?: string | null
          concluido_por?: string | null
          created_at?: string | null
          data_execucao?: string | null
          id?: string | null
          iniciado_em?: string | null
          iniciado_por?: string | null
          motivo_cancelamento?: string | null
          observacao?: string | null
          status?: string | null
          unidade_id?: string | null
          updated_at?: string | null
        }
        Update: {
          arquivado_em?: string | null
          atividade_id?: string | null
          cancelado_em?: string | null
          cancelado_por?: string | null
          concluido_em?: string | null
          concluido_por?: string | null
          created_at?: string | null
          data_execucao?: string | null
          id?: string | null
          iniciado_em?: string | null
          iniciado_por?: string | null
          motivo_cancelamento?: string | null
          observacao?: string | null
          status?: string | null
          unidade_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      ops_notificacoes: {
        Row: {
          atividade_id: string | null
          created_at: string
          execucao_id: string | null
          id: string
          lida: boolean
          lido_em: string | null
          mensagem: string | null
          tipo: string
          titulo: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          atividade_id?: string | null
          created_at?: string
          execucao_id?: string | null
          id?: string
          lida?: boolean
          lido_em?: string | null
          mensagem?: string | null
          tipo?: string
          titulo: string
          usuario_id: string
        }
        Update: {
          atividade_id?: string | null
          created_at?: string
          execucao_id?: string | null
          id?: string
          lida?: boolean
          lido_em?: string | null
          mensagem?: string | null
          tipo?: string
          titulo?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ops_notificacoes_atividade_id_fkey"
            columns: ["atividade_id"]
            isOneToOne: false
            referencedRelation: "cronograma_atividades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ops_notificacoes_execucao_id_fkey"
            columns: ["execucao_id"]
            isOneToOne: false
            referencedRelation: "ops_execucoes"
            referencedColumns: ["id"]
          },
        ]
      }
      ops_push_subscriptions: {
        Row: {
          ativo: boolean
          created_at: string
          device_info: string | null
          endpoint: string
          id: string
          subscription: NonNullable<Json>
          updated_at: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          device_info?: string | null
          endpoint: string
          id?: string
          subscription: NonNullable<Json>
          updated_at?: string
          usuario_id: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          device_info?: string | null
          endpoint?: string
          id?: string
          subscription?: NonNullable<Json>
          updated_at?: string
          usuario_id?: string
        }
        Relationships: []
      }
      pagamentos_mensais: {
        Row: {
          confirmado_por: string | null
          created_at: string
          data_confirmacao: string
          data_vencimento: string
          id: string
          interacao_id: string
          lead_id: string
          observacao: string | null
          unidade_id: string
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          confirmado_por?: string | null
          created_at?: string
          data_confirmacao?: string
          data_vencimento: string
          id?: string
          interacao_id: string
          lead_id: string
          observacao?: string | null
          unidade_id: string
          valor?: number | null
        }
        Update: {
          confirmado_por?: string | null
          created_at?: string
          data_confirmacao?: string
          data_vencimento?: string
          id?: string
          interacao_id?: string
          lead_id?: string
          observacao?: string | null
          unidade_id?: string
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pagamentos_mensais_interacao_id_fkey"
            columns: ["interacao_id"]
            isOneToOne: false
            referencedRelation: "interacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_admin_notes: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          profile_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          profile_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          profile_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_admin_notes_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      relatorio_diario_comercial_respostas: {
        Row: {
          atividades_realizadas: string[] | null
          cancelamentos: number | null
          cancelamentos_texto: string | null
          created_at: string
          data: string
          evasao: number | null
          experimentais_agendadas: number | null
          experimentais_realizadas: number | null
          fechamento_experimentais: string | null
          feedback_acao_descricao: string | null
          feedback_acao_tomada: boolean | null
          feedback_negativo: boolean | null
          feedback_negativo_descricao: string | null
          id: string
          inadimplentes: string | null
          inadimplentes_qtd: number | null
          inadimplentes_texto: string | null
          leads_recebidos: number | null
          motivo_nao_fechamento: string | null
          motivo_nao_fechamento_outro: string | null
          nao_renovados: string | null
          nao_renovados_qtd: number | null
          nao_renovados_texto: string | null
          nome: string
          novas_matriculas_texto: string | null
          novos_alunos: number | null
          observacoes: string | null
          ocorrencia: boolean | null
          ocorrencia_descricao: string | null
          pendencias: string | null
          plano_amanha: string | null
          precisa_suporte: boolean | null
          qtd_nao_fecharam: number | null
          renovacoes: number | null
          renovacoes_texto: string | null
          submitted_by: string | null
          suporte_descricao: string | null
          total_alunos_ativos: number | null
          unidade: string
          unidade_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          atividades_realizadas?: string[] | null
          cancelamentos?: number | null
          cancelamentos_texto?: string | null
          created_at?: string
          data: string
          evasao?: number | null
          experimentais_agendadas?: number | null
          experimentais_realizadas?: number | null
          fechamento_experimentais?: string | null
          feedback_acao_descricao?: string | null
          feedback_acao_tomada?: boolean | null
          feedback_negativo?: boolean | null
          feedback_negativo_descricao?: string | null
          id?: string
          inadimplentes?: string | null
          inadimplentes_qtd?: number | null
          inadimplentes_texto?: string | null
          leads_recebidos?: number | null
          motivo_nao_fechamento?: string | null
          motivo_nao_fechamento_outro?: string | null
          nao_renovados?: string | null
          nao_renovados_qtd?: number | null
          nao_renovados_texto?: string | null
          nome: string
          novas_matriculas_texto?: string | null
          novos_alunos?: number | null
          observacoes?: string | null
          ocorrencia?: boolean | null
          ocorrencia_descricao?: string | null
          pendencias?: string | null
          plano_amanha?: string | null
          precisa_suporte?: boolean | null
          qtd_nao_fecharam?: number | null
          renovacoes?: number | null
          renovacoes_texto?: string | null
          submitted_by?: string | null
          suporte_descricao?: string | null
          total_alunos_ativos?: number | null
          unidade: string
          unidade_id?: string | null
          updated_at?: string
        }
        Update: {
          atividades_realizadas?: string[] | null
          cancelamentos?: number | null
          cancelamentos_texto?: string | null
          created_at?: string
          data?: string
          evasao?: number | null
          experimentais_agendadas?: number | null
          experimentais_realizadas?: number | null
          fechamento_experimentais?: string | null
          feedback_acao_descricao?: string | null
          feedback_acao_tomada?: boolean | null
          feedback_negativo?: boolean | null
          feedback_negativo_descricao?: string | null
          id?: string
          inadimplentes?: string | null
          inadimplentes_qtd?: number | null
          inadimplentes_texto?: string | null
          leads_recebidos?: number | null
          motivo_nao_fechamento?: string | null
          motivo_nao_fechamento_outro?: string | null
          nao_renovados?: string | null
          nao_renovados_qtd?: number | null
          nao_renovados_texto?: string | null
          nome?: string
          novas_matriculas_texto?: string | null
          novos_alunos?: number | null
          observacoes?: string | null
          ocorrencia?: boolean | null
          ocorrencia_descricao?: string | null
          pendencias?: string | null
          plano_amanha?: string | null
          precisa_suporte?: boolean | null
          qtd_nao_fecharam?: number | null
          renovacoes?: number | null
          renovacoes_texto?: string | null
          submitted_by?: string | null
          suporte_descricao?: string | null
          total_alunos_ativos?: number | null
          unidade?: string
          unidade_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "relatorio_diario_comercial_respostas_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      relatorio_gerencial_zn: {
        Row: {
          adimplentes: number
          ativos: number
          cancelamentos: number
          capacidade_zn: number
          churn_percentual: number
          created_at: string
          created_by: string | null
          id: string
          inadimplentes: number
          mes_ano: string
          observacoes: string | null
          renovacoes: number
          suspensos: number
          tempo_medio_vida: number
          ticket_medio: number
          total_a_vencer: number | null
          unidade_id: string
          updated_at: string
          vip: number
        }
        ComputedFields: never
        Insert: {
          adimplentes?: number
          ativos?: number
          cancelamentos?: number
          capacidade_zn?: number
          churn_percentual?: number
          created_at?: string
          created_by?: string | null
          id?: string
          inadimplentes?: number
          mes_ano: string
          observacoes?: string | null
          renovacoes?: number
          suspensos?: number
          tempo_medio_vida?: number
          ticket_medio?: number
          total_a_vencer?: number | null
          unidade_id?: string
          updated_at?: string
          vip?: number
        }
        Update: {
          adimplentes?: number
          ativos?: number
          cancelamentos?: number
          capacidade_zn?: number
          churn_percentual?: number
          created_at?: string
          created_by?: string | null
          id?: string
          inadimplentes?: number
          mes_ano?: string
          observacoes?: string | null
          renovacoes?: number
          suspensos?: number
          tempo_medio_vida?: number
          ticket_medio?: number
          total_a_vencer?: number | null
          unidade_id?: string
          updated_at?: string
          vip?: number
        }
        Relationships: [
          {
            foreignKeyName: "relatorio_gerencial_zn_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      resumo_semanal_pendentes: {
        Row: {
          created_at: string
          enviado_em: string
          id: string
          respondido_em: string | null
          resposta_raw: string | null
          semana_fim: string
          semana_inicio: string
          status: string
          telefone: string
          updated_at: string
          valor_zn: number | null
          valor_zs: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enviado_em?: string
          id?: string
          respondido_em?: string | null
          resposta_raw?: string | null
          semana_fim: string
          semana_inicio: string
          status?: string
          telefone: string
          updated_at?: string
          valor_zn?: number | null
          valor_zs?: number | null
        }
        Update: {
          created_at?: string
          enviado_em?: string
          id?: string
          respondido_em?: string | null
          resposta_raw?: string | null
          semana_fim?: string
          semana_inicio?: string
          status?: string
          telefone?: string
          updated_at?: string
          valor_zn?: number | null
          valor_zs?: number | null
        }
        Relationships: []
      }
      retencao_execucoes: {
        Row: {
          aluno_nome: string | null
          aluno_ref: string | null
          atualizado_em: string
          chave: string
          confirmado_em: string | null
          confirmado_por: string | null
          criado_em: string
          etapa: string | null
          id: string
          referencia: string
          rotina: string
          status: string
          telegram_chat_id: number | null
          telegram_message_id: number | null
          unidade_id: string
        }
        ComputedFields: never
        Insert: {
          aluno_nome?: string | null
          aluno_ref?: string | null
          atualizado_em?: string
          chave: string
          confirmado_em?: string | null
          confirmado_por?: string | null
          criado_em?: string
          etapa?: string | null
          id?: string
          referencia: string
          rotina: string
          status?: string
          telegram_chat_id?: number | null
          telegram_message_id?: number | null
          unidade_id: string
        }
        Update: {
          aluno_nome?: string | null
          aluno_ref?: string | null
          atualizado_em?: string
          chave?: string
          confirmado_em?: string | null
          confirmado_por?: string | null
          criado_em?: string
          etapa?: string | null
          id?: string
          referencia?: string
          rotina?: string
          status?: string
          telegram_chat_id?: number | null
          telegram_message_id?: number | null
          unidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "retencao_execucoes_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      reuniao_anexos: {
        Row: {
          created_at: string
          file_name: string
          file_path: string
          id: string
          mime_type: string | null
          reuniao_id: string
          size_bytes: number | null
          unidade_id: string
          uploaded_by: string | null
          uploaded_by_name: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          file_path: string
          id?: string
          mime_type?: string | null
          reuniao_id: string
          size_bytes?: number | null
          unidade_id: string
          uploaded_by?: string | null
          uploaded_by_name?: string | null
        }
        Update: {
          created_at?: string
          file_name?: string
          file_path?: string
          id?: string
          mime_type?: string | null
          reuniao_id?: string
          size_bytes?: number | null
          unidade_id?: string
          uploaded_by?: string | null
          uploaded_by_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reuniao_anexos_reuniao_id_fkey"
            columns: ["reuniao_id"]
            isOneToOne: false
            referencedRelation: "reunioes"
            referencedColumns: ["id"]
          },
        ]
      }
      reuniao_comentarios: {
        Row: {
          autor_id: string
          autor_nome: string
          conteudo: string
          created_at: string
          id: string
          reuniao_id: string
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          autor_id: string
          autor_nome: string
          conteudo: string
          created_at?: string
          id?: string
          reuniao_id: string
          unidade_id: string
          updated_at?: string
        }
        Update: {
          autor_id?: string
          autor_nome?: string
          conteudo?: string
          created_at?: string
          id?: string
          reuniao_id?: string
          unidade_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      reunioes: {
        Row: {
          created_at: string
          criado_por: string | null
          data: string
          decisoes: string | null
          feedback: string | null
          id: string
          numeros_periodo: NonNullable<Json>
          participantes: string[]
          pauta: string | null
          responsavel: string | null
          resumo: string | null
          status: string
          tipo: string
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por?: string | null
          data: string
          decisoes?: string | null
          feedback?: string | null
          id?: string
          numeros_periodo?: NonNullable<Json>
          participantes?: string[]
          pauta?: string | null
          responsavel?: string | null
          resumo?: string | null
          status?: string
          tipo: string
          unidade_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          criado_por?: string | null
          data?: string
          decisoes?: string | null
          feedback?: string | null
          id?: string
          numeros_periodo?: NonNullable<Json>
          participantes?: string[]
          pauta?: string | null
          responsavel?: string | null
          resumo?: string | null
          status?: string
          tipo?: string
          unidade_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      reunioes_encaminhamentos: {
        Row: {
          acao: string
          created_at: string
          id: string
          prazo: string | null
          responsavel_id: string | null
          responsavel_nome: string | null
          reuniao_id: string
          status: string
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          created_at?: string
          id?: string
          prazo?: string | null
          responsavel_id?: string | null
          responsavel_nome?: string | null
          reuniao_id: string
          status?: string
          unidade_id: string
          updated_at?: string
        }
        Update: {
          acao?: string
          created_at?: string
          id?: string
          prazo?: string | null
          responsavel_id?: string | null
          responsavel_nome?: string | null
          reuniao_id?: string
          status?: string
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reunioes_encaminhamentos_reuniao_id_fkey"
            columns: ["reuniao_id"]
            isOneToOne: false
            referencedRelation: "reunioes"
            referencedColumns: ["id"]
          },
        ]
      }
      rotina_atividades: {
        Row: {
          created_at: string
          horario: string | null
          id: string
          observacao: string | null
          ordem: number
          responsavel: string | null
          rotina_id: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          horario?: string | null
          id?: string
          observacao?: string | null
          ordem?: number
          responsavel?: string | null
          rotina_id: string
          titulo: string
        }
        Update: {
          created_at?: string
          horario?: string | null
          id?: string
          observacao?: string | null
          ordem?: number
          responsavel?: string | null
          rotina_id?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "rotina_atividades_rotina_id_fkey"
            columns: ["rotina_id"]
            isOneToOne: false
            referencedRelation: "rotinas"
            referencedColumns: ["id"]
          },
        ]
      }
      rotina_execucoes: {
        Row: {
          atividade_id: string | null
          concluida: boolean
          concluida_em: string | null
          concluida_por: string | null
          created_at: string
          data_execucao: string
          foto_url: string | null
          id: string
          observacao: string | null
          rotina_id: string
          unidade_id: string
        }
        ComputedFields: never
        Insert: {
          atividade_id?: string | null
          concluida?: boolean
          concluida_em?: string | null
          concluida_por?: string | null
          created_at?: string
          data_execucao?: string
          foto_url?: string | null
          id?: string
          observacao?: string | null
          rotina_id: string
          unidade_id: string
        }
        Update: {
          atividade_id?: string | null
          concluida?: boolean
          concluida_em?: string | null
          concluida_por?: string | null
          created_at?: string
          data_execucao?: string
          foto_url?: string | null
          id?: string
          observacao?: string | null
          rotina_id?: string
          unidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rotina_execucoes_atividade_id_fkey"
            columns: ["atividade_id"]
            isOneToOne: false
            referencedRelation: "rotina_atividades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rotina_execucoes_rotina_id_fkey"
            columns: ["rotina_id"]
            isOneToOne: false
            referencedRelation: "rotinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rotina_execucoes_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      rotina_notificacoes: {
        Row: {
          data_envio: string
          enviado_em: string | null
          id: string
          rotina_id: string
          status: string | null
        }
        ComputedFields: never
        Insert: {
          data_envio: string
          enviado_em?: string | null
          id?: string
          rotina_id: string
          status?: string | null
        }
        Update: {
          data_envio?: string
          enviado_em?: string | null
          id?: string
          rotina_id?: string
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rotina_notificacoes_rotina_id_fkey"
            columns: ["rotina_id"]
            isOneToOne: false
            referencedRelation: "rotinas"
            referencedColumns: ["id"]
          },
        ]
      }
      rotina_webhook_auditoria: {
        Row: {
          auth_method: string | null
          autorizado: boolean
          canal_origem: string | null
          created_at: string
          id: string
          instance_id: string | null
          message_id: string | null
          motivo_bloqueio: string | null
          payload_resumo: Json | null
          rotina_id: string | null
          status_aplicado: string | null
          telefone_mascarado: string | null
        }
        ComputedFields: never
        Insert: {
          auth_method?: string | null
          autorizado: boolean
          canal_origem?: string | null
          created_at?: string
          id?: string
          instance_id?: string | null
          message_id?: string | null
          motivo_bloqueio?: string | null
          payload_resumo?: Json | null
          rotina_id?: string | null
          status_aplicado?: string | null
          telefone_mascarado?: string | null
        }
        Update: {
          auth_method?: string | null
          autorizado?: boolean
          canal_origem?: string | null
          created_at?: string
          id?: string
          instance_id?: string | null
          message_id?: string | null
          motivo_bloqueio?: string | null
          payload_resumo?: Json | null
          rotina_id?: string | null
          status_aplicado?: string | null
          telefone_mascarado?: string | null
        }
        Relationships: []
      }
      rotinas: {
        Row: {
          arquivada: boolean
          ativo: boolean
          created_at: string
          created_by: string | null
          descricao: string | null
          frequencia: string
          horario_esperado: string | null
          id: string
          nome: string
          prioridade: string
          responsavel_conferencia: string | null
          responsavel_principal: string | null
          setor: string
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arquivada?: boolean
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          frequencia?: string
          horario_esperado?: string | null
          id?: string
          nome: string
          prioridade?: string
          responsavel_conferencia?: string | null
          responsavel_principal?: string | null
          setor?: string
          unidade_id: string
          updated_at?: string
        }
        Update: {
          arquivada?: boolean
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          frequencia?: string
          horario_esperado?: string | null
          id?: string
          nome?: string
          prioridade?: string
          responsavel_conferencia?: string | null
          responsavel_principal?: string | null
          setor?: string
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rotinas_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      seguranca_controles: {
        Row: {
          acao: string
          alvo_unidade_id: string | null
          alvo_user_id: string | null
          criado_em: string
          criado_por: string
          escopo: string
          id: string
          motivo: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          alvo_unidade_id?: string | null
          alvo_user_id?: string | null
          criado_em?: string
          criado_por: string
          escopo: string
          id?: string
          motivo?: string | null
        }
        Update: {
          acao?: string
          alvo_unidade_id?: string | null
          alvo_user_id?: string | null
          criado_em?: string
          criado_por?: string
          escopo?: string
          id?: string
          motivo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "seguranca_controles_alvo_unidade_id_fkey"
            columns: ["alvo_unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      seguranca_eventos: {
        Row: {
          criado_em: string
          detalhes: NonNullable<Json>
          email: string | null
          id: string
          ip: string | null
          origem: string
          severidade: string
          tipo: string
          unidade_ref: string | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          detalhes?: NonNullable<Json>
          email?: string | null
          id?: string
          ip?: string | null
          origem?: string
          severidade?: string
          tipo: string
          unidade_ref?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          criado_em?: string
          detalhes?: NonNullable<Json>
          email?: string | null
          id?: string
          ip?: string | null
          origem?: string
          severidade?: string
          tipo?: string
          unidade_ref?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      solicitacoes_acesso: {
        Row: {
          cargo: string | null
          created_at: string
          decidido_em: string | null
          decidido_por: string | null
          email: string
          id: string
          nome: string
          status: string
          telefone: string | null
          unidade_id: string | null
        }
        ComputedFields: never
        Insert: {
          cargo?: string | null
          created_at?: string
          decidido_em?: string | null
          decidido_por?: string | null
          email: string
          id?: string
          nome: string
          status?: string
          telefone?: string | null
          unidade_id?: string | null
        }
        Update: {
          cargo?: string | null
          created_at?: string
          decidido_em?: string | null
          decidido_por?: string | null
          email?: string
          id?: string
          nome?: string
          status?: string
          telefone?: string | null
          unidade_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "solicitacoes_acesso_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      task_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          task_id: string
          user_id: string | null
          user_name: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          task_id: string
          user_id?: string | null
          user_name: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          task_id?: string
          user_id?: string | null
          user_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_comments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_history: {
        Row: {
          campo: string
          created_at: string
          id: string
          task_id: string
          user_id: string | null
          user_name: string
          valor_anterior: string | null
          valor_novo: string | null
        }
        ComputedFields: never
        Insert: {
          campo: string
          created_at?: string
          id?: string
          task_id: string
          user_id?: string | null
          user_name: string
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Update: {
          campo?: string
          created_at?: string
          id?: string
          task_id?: string
          user_id?: string | null
          user_name?: string
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "task_history_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_notifications: {
        Row: {
          created_at: string
          id: string
          lida: boolean
          mensagem: string | null
          task_id: string | null
          tipo: string
          titulo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          lida?: boolean
          mensagem?: string | null
          task_id?: string | null
          tipo?: string
          titulo: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          lida?: boolean
          mensagem?: string | null
          task_id?: string | null
          tipo?: string
          titulo?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_notifications_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_subtasks: {
        Row: {
          concluido: boolean
          created_at: string
          id: string
          ordem: number
          task_id: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          concluido?: boolean
          created_at?: string
          id?: string
          ordem?: number
          task_id: string
          titulo: string
        }
        Update: {
          concluido?: boolean
          created_at?: string
          id?: string
          ordem?: number
          task_id?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_subtasks_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          arquivada: boolean
          concluida_em: string | null
          created_at: string
          created_by: string | null
          descricao: string | null
          fu_gerencial_concluido_em: string | null
          fu_gerencial_confirmado_em: string | null
          fu_gerencial_confirmado_nome: string | null
          fu_gerencial_confirmado_por: string | null
          fu_gerencial_confirmado_telegram_id: number | null
          fu_gerencial_contexto: Json | null
          fu_gerencial_envio_dia: string | null
          fu_gerencial_envio_erro: string | null
          fu_gerencial_envio_status: string | null
          fu_gerencial_etapa: string | null
          fu_gerencial_lead_id: string | null
          fu_gerencial_matricula_id: string | null
          fu_gerencial_registro: Json | null
          fu_gerencial_status: string | null
          fu_gerencial_telegram_chat_id: number | null
          fu_gerencial_telegram_message_id: number | null
          fu_matriculados_chat_id: number | null
          fu_matriculados_confirmado_em: string | null
          fu_matriculados_confirmado_nome: string | null
          fu_matriculados_confirmado_por: string | null
          fu_matriculados_envio_dia: string | null
          fu_matriculados_envio_erro: string | null
          fu_matriculados_etapa: string
          fu_matriculados_lead_id: string | null
          fu_matriculados_matricula_id: string | null
          fu_matriculados_message_id: number | null
          fu_tecnico_confirmado_em: string | null
          fu_tecnico_confirmado_nome: string | null
          fu_tecnico_confirmado_por: string | null
          fu_tecnico_confirmado_telegram_id: number | null
          fu_tecnico_envio_dia: string | null
          fu_tecnico_envio_erro: string | null
          fu_tecnico_envio_status: string | null
          fu_tecnico_etapa: string | null
          fu_tecnico_lead_id: string | null
          fu_tecnico_matricula_id: string | null
          fu_tecnico_registro: Json | null
          fu_tecnico_status: string | null
          fu_tecnico_telegram_chat_id: number | null
          fu_tecnico_telegram_message_id: number | null
          hora_prazo: string | null
          id: string
          notificado_24h: boolean | null
          notificado_prazo: boolean | null
          prazo: string | null
          prioridade: string
          recorrencia: string | null
          recorrencia_fim: string | null
          responsavel: string
          setor: string | null
          status: string
          titulo: string
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arquivada?: boolean
          concluida_em?: string | null
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          fu_gerencial_concluido_em?: string | null
          fu_gerencial_confirmado_em?: string | null
          fu_gerencial_confirmado_nome?: string | null
          fu_gerencial_confirmado_por?: string | null
          fu_gerencial_confirmado_telegram_id?: number | null
          fu_gerencial_contexto?: Json | null
          fu_gerencial_envio_dia?: string | null
          fu_gerencial_envio_erro?: string | null
          fu_gerencial_envio_status?: string | null
          fu_gerencial_etapa?: string | null
          fu_gerencial_lead_id?: string | null
          fu_gerencial_matricula_id?: string | null
          fu_gerencial_registro?: Json | null
          fu_gerencial_status?: string | null
          fu_gerencial_telegram_chat_id?: number | null
          fu_gerencial_telegram_message_id?: number | null
          fu_matriculados_chat_id?: number | null
          fu_matriculados_confirmado_em?: string | null
          fu_matriculados_confirmado_nome?: string | null
          fu_matriculados_confirmado_por?: string | null
          fu_matriculados_envio_dia?: string | null
          fu_matriculados_envio_erro?: string | null
          fu_matriculados_etapa?: string
          fu_matriculados_lead_id?: string | null
          fu_matriculados_matricula_id?: string | null
          fu_matriculados_message_id?: number | null
          fu_tecnico_confirmado_em?: string | null
          fu_tecnico_confirmado_nome?: string | null
          fu_tecnico_confirmado_por?: string | null
          fu_tecnico_confirmado_telegram_id?: number | null
          fu_tecnico_envio_dia?: string | null
          fu_tecnico_envio_erro?: string | null
          fu_tecnico_envio_status?: string | null
          fu_tecnico_etapa?: string | null
          fu_tecnico_lead_id?: string | null
          fu_tecnico_matricula_id?: string | null
          fu_tecnico_registro?: Json | null
          fu_tecnico_status?: string | null
          fu_tecnico_telegram_chat_id?: number | null
          fu_tecnico_telegram_message_id?: number | null
          hora_prazo?: string | null
          id?: string
          notificado_24h?: boolean | null
          notificado_prazo?: boolean | null
          prazo?: string | null
          prioridade?: string
          recorrencia?: string | null
          recorrencia_fim?: string | null
          responsavel: string
          setor?: string | null
          status?: string
          titulo: string
          unidade_id: string
          updated_at?: string
        }
        Update: {
          arquivada?: boolean
          concluida_em?: string | null
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          fu_gerencial_concluido_em?: string | null
          fu_gerencial_confirmado_em?: string | null
          fu_gerencial_confirmado_nome?: string | null
          fu_gerencial_confirmado_por?: string | null
          fu_gerencial_confirmado_telegram_id?: number | null
          fu_gerencial_contexto?: Json | null
          fu_gerencial_envio_dia?: string | null
          fu_gerencial_envio_erro?: string | null
          fu_gerencial_envio_status?: string | null
          fu_gerencial_etapa?: string | null
          fu_gerencial_lead_id?: string | null
          fu_gerencial_matricula_id?: string | null
          fu_gerencial_registro?: Json | null
          fu_gerencial_status?: string | null
          fu_gerencial_telegram_chat_id?: number | null
          fu_gerencial_telegram_message_id?: number | null
          fu_matriculados_chat_id?: number | null
          fu_matriculados_confirmado_em?: string | null
          fu_matriculados_confirmado_nome?: string | null
          fu_matriculados_confirmado_por?: string | null
          fu_matriculados_envio_dia?: string | null
          fu_matriculados_envio_erro?: string | null
          fu_matriculados_etapa?: string
          fu_matriculados_lead_id?: string | null
          fu_matriculados_matricula_id?: string | null
          fu_matriculados_message_id?: number | null
          fu_tecnico_confirmado_em?: string | null
          fu_tecnico_confirmado_nome?: string | null
          fu_tecnico_confirmado_por?: string | null
          fu_tecnico_confirmado_telegram_id?: number | null
          fu_tecnico_envio_dia?: string | null
          fu_tecnico_envio_erro?: string | null
          fu_tecnico_envio_status?: string | null
          fu_tecnico_etapa?: string | null
          fu_tecnico_lead_id?: string | null
          fu_tecnico_matricula_id?: string | null
          fu_tecnico_registro?: Json | null
          fu_tecnico_status?: string | null
          fu_tecnico_telegram_chat_id?: number | null
          fu_tecnico_telegram_message_id?: number | null
          hora_prazo?: string | null
          id?: string
          notificado_24h?: boolean | null
          notificado_prazo?: boolean | null
          prazo?: string | null
          prioridade?: string
          recorrencia?: string | null
          recorrencia_fim?: string | null
          responsavel?: string
          setor?: string | null
          status?: string
          titulo?: string
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_fu_gerencial_lead_id_fkey"
            columns: ["fu_gerencial_lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_fu_gerencial_matricula_id_fkey"
            columns: ["fu_gerencial_matricula_id"]
            isOneToOne: false
            referencedRelation: "interacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_fu_matriculados_lead_id_fkey"
            columns: ["fu_matriculados_lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_fu_matriculados_matricula_id_fkey"
            columns: ["fu_matriculados_matricula_id"]
            isOneToOne: false
            referencedRelation: "interacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_fu_tecnico_lead_id_fkey"
            columns: ["fu_tecnico_lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_fu_tecnico_matricula_id_fkey"
            columns: ["fu_tecnico_matricula_id"]
            isOneToOne: false
            referencedRelation: "interacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      telegram_connection_tokens: {
        Row: {
          created_at: string
          expires_at: string
          funcionario_id: string | null
          id: string
          token: string
          used_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          funcionario_id?: string | null
          id?: string
          token: string
          used_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          expires_at?: string
          funcionario_id?: string | null
          id?: string
          token?: string
          used_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "telegram_connection_tokens_funcionario_id_fkey"
            columns: ["funcionario_id"]
            isOneToOne: false
            referencedRelation: "cronograma_funcionarios"
            referencedColumns: ["id"]
          },
        ]
      }
      telegram_convites_whatsapp: {
        Row: {
          created_at: string
          enviar_em: string
          erro: string | null
          funcionario_id: string | null
          id: string
          link: string
          nome: string
          sent_at: string | null
          status: string
          telefone: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enviar_em?: string
          erro?: string | null
          funcionario_id?: string | null
          id?: string
          link: string
          nome: string
          sent_at?: string | null
          status?: string
          telefone: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          enviar_em?: string
          erro?: string | null
          funcionario_id?: string | null
          id?: string
          link?: string
          nome?: string
          sent_at?: string | null
          status?: string
          telefone?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "telegram_convites_whatsapp_funcionario_id_fkey"
            columns: ["funcionario_id"]
            isOneToOne: false
            referencedRelation: "cronograma_funcionarios"
            referencedColumns: ["id"]
          },
        ]
      }
      telegram_detected_chats: {
        Row: {
          chat_type: string | null
          created_at: string
          id: string
          last_seen_at: string
          telegram_chat_id: number
          title: string | null
        }
        ComputedFields: never
        Insert: {
          chat_type?: string | null
          created_at?: string
          id?: string
          last_seen_at?: string
          telegram_chat_id: number
          title?: string | null
        }
        Update: {
          chat_type?: string | null
          created_at?: string
          id?: string
          last_seen_at?: string
          telegram_chat_id?: number
          title?: string | null
        }
        Relationships: []
      }
      telegram_funcionarios: {
        Row: {
          connected_at: string | null
          created_at: string
          funcionario_id: string
          id: string
          nome: string | null
          status: string
          telefone: string | null
          telegram_first_name: string | null
          telegram_last_name: string | null
          telegram_user_id: number | null
          telegram_username: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          connected_at?: string | null
          created_at?: string
          funcionario_id: string
          id?: string
          nome?: string | null
          status?: string
          telefone?: string | null
          telegram_first_name?: string | null
          telegram_last_name?: string | null
          telegram_user_id?: number | null
          telegram_username?: string | null
          updated_at?: string
        }
        Update: {
          connected_at?: string | null
          created_at?: string
          funcionario_id?: string
          id?: string
          nome?: string | null
          status?: string
          telefone?: string | null
          telegram_first_name?: string | null
          telegram_last_name?: string | null
          telegram_user_id?: number | null
          telegram_username?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "telegram_funcionarios_funcionario_id_fkey"
            columns: ["funcionario_id"]
            isOneToOne: true
            referencedRelation: "cronograma_funcionarios"
            referencedColumns: ["id"]
          },
        ]
      }
      telegram_groups: {
        Row: {
          connected_at: string | null
          created_at: string
          group_type: string
          id: string
          name: string
          status: string
          telegram_chat_id: number | null
          telegram_title: string | null
          unidade_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          connected_at?: string | null
          created_at?: string
          group_type: string
          id?: string
          name: string
          status?: string
          telegram_chat_id?: number | null
          telegram_title?: string | null
          unidade_id?: string | null
          updated_at?: string
        }
        Update: {
          connected_at?: string | null
          created_at?: string
          group_type?: string
          id?: string
          name?: string
          status?: string
          telegram_chat_id?: number | null
          telegram_title?: string | null
          unidade_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "telegram_groups_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      telegram_message_logs: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_type: string
          recipient_id: string | null
          recipient_type: string
          status: string
          telegram_chat_id: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_type?: string
          recipient_id?: string | null
          recipient_type: string
          status: string
          telegram_chat_id?: number | null
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_type?: string
          recipient_id?: string | null
          recipient_type?: string
          status?: string
          telegram_chat_id?: number | null
        }
        Relationships: []
      }
      telegram_users: {
        Row: {
          connected_at: string | null
          created_at: string
          id: string
          status: string
          telegram_first_name: string | null
          telegram_last_name: string | null
          telegram_user_id: number | null
          telegram_username: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          connected_at?: string | null
          created_at?: string
          id?: string
          status?: string
          telegram_first_name?: string | null
          telegram_last_name?: string | null
          telegram_user_id?: number | null
          telegram_username?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          connected_at?: string | null
          created_at?: string
          id?: string
          status?: string
          telegram_first_name?: string | null
          telegram_last_name?: string | null
          telegram_user_id?: number | null
          telegram_username?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      termo_notificacoes_telegram: {
        Row: {
          aceite_id: string | null
          atualizado_em: string
          chave: string
          criado_em: string
          destinatario: string
          enviado_em: string | null
          id: string
          proxima_tentativa_em: string
          status: string
          telegram_message_id: number | null
          tentativas: number
          termo_versao_id: string
          texto: string
          tipo: string
          ultimo_erro: string | null
          unidade_id: string | null
        }
        ComputedFields: never
        Insert: {
          aceite_id?: string | null
          atualizado_em?: string
          chave: string
          criado_em?: string
          destinatario: string
          enviado_em?: string | null
          id?: string
          proxima_tentativa_em?: string
          status?: string
          telegram_message_id?: number | null
          tentativas?: number
          termo_versao_id: string
          texto: string
          tipo: string
          ultimo_erro?: string | null
          unidade_id?: string | null
        }
        Update: {
          aceite_id?: string | null
          atualizado_em?: string
          chave?: string
          criado_em?: string
          destinatario?: string
          enviado_em?: string | null
          id?: string
          proxima_tentativa_em?: string
          status?: string
          telegram_message_id?: number | null
          tentativas?: number
          termo_versao_id?: string
          texto?: string
          tipo?: string
          ultimo_erro?: string | null
          unidade_id?: string | null
        }
        Relationships: []
      }
      termos_aceites: {
        Row: {
          aceito_em: string
          conteudo: string
          conteudo_hash: string
          email: string | null
          id: string
          ip: string | null
          nome: string | null
          termo_versao_id: string
          titulo: string
          unidades_ids: string[]
          unidades_nomes: string[]
          user_agent: string | null
          user_id: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          aceito_em?: string
          conteudo?: string
          conteudo_hash?: string
          email?: string | null
          id?: string
          ip?: string | null
          nome?: string | null
          termo_versao_id: string
          titulo?: string
          unidades_ids?: string[]
          unidades_nomes?: string[]
          user_agent?: string | null
          user_id: string
          versao?: number
        }
        Update: {
          aceito_em?: string
          conteudo?: string
          conteudo_hash?: string
          email?: string | null
          id?: string
          ip?: string | null
          nome?: string | null
          termo_versao_id?: string
          titulo?: string
          unidades_ids?: string[]
          unidades_nomes?: string[]
          user_agent?: string | null
          user_id?: string
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "termos_aceites_termo_versao_id_fkey"
            columns: ["termo_versao_id"]
            isOneToOne: false
            referencedRelation: "termos_versoes"
            referencedColumns: ["id"]
          },
        ]
      }
      termos_versoes: {
        Row: {
          ativo: boolean
          codigo: string
          conteudo: string
          conteudo_hash: string
          id: string
          publicado_em: string
          titulo: string
          unidades_alvo: string[]
          versao: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          codigo?: string
          conteudo: string
          conteudo_hash?: string
          id?: string
          publicado_em?: string
          titulo: string
          unidades_alvo: string[]
          versao: number
        }
        Update: {
          ativo?: boolean
          codigo?: string
          conteudo?: string
          conteudo_hash?: string
          id?: string
          publicado_em?: string
          titulo?: string
          unidades_alvo?: string[]
          versao?: number
        }
        Relationships: []
      }
      transacoes_bancarias_evo_os: {
        Row: {
          autenticacao: string | null
          beneficiario: string | null
          conciliado_em: string | null
          conta_bancaria: string | null
          conta_pagar_id: string | null
          created_at: string
          data: string
          descricao: string | null
          documento: string | null
          external_id: string
          id: string
          pix_id: string | null
          raw: Json | null
          tipo: string
          unidade_id: string | null
          unidade_origem: string | null
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          autenticacao?: string | null
          beneficiario?: string | null
          conciliado_em?: string | null
          conta_bancaria?: string | null
          conta_pagar_id?: string | null
          created_at?: string
          data: string
          descricao?: string | null
          documento?: string | null
          external_id: string
          id?: string
          pix_id?: string | null
          raw?: Json | null
          tipo?: string
          unidade_id?: string | null
          unidade_origem?: string | null
          updated_at?: string
          valor: number
        }
        Update: {
          autenticacao?: string | null
          beneficiario?: string | null
          conciliado_em?: string | null
          conta_bancaria?: string | null
          conta_pagar_id?: string | null
          created_at?: string
          data?: string
          descricao?: string | null
          documento?: string | null
          external_id?: string
          id?: string
          pix_id?: string | null
          raw?: Json | null
          tipo?: string
          unidade_id?: string | null
          unidade_origem?: string | null
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "transacoes_bancarias_evo_os_conta_pagar_id_fkey"
            columns: ["conta_pagar_id"]
            isOneToOne: true
            referencedRelation: "contas_pagar"
            referencedColumns: ["id"]
          },
        ]
      }
      unidade_operacao_auditoria: {
        Row: {
          alterado_por: string | null
          alterado_por_nome: string | null
          ativo_anterior: boolean
          ativo_novo: boolean
          backup_arquivo: string | null
          backup_sha256: string | null
          created_at: string
          historicos_exportados: number
          id: string
          leads_exportados: number
          motivo: string
          unidade_id: string
        }
        ComputedFields: never
        Insert: {
          alterado_por?: string | null
          alterado_por_nome?: string | null
          ativo_anterior: boolean
          ativo_novo: boolean
          backup_arquivo?: string | null
          backup_sha256?: string | null
          created_at?: string
          historicos_exportados?: number
          id?: string
          leads_exportados?: number
          motivo: string
          unidade_id: string
        }
        Update: {
          alterado_por?: string | null
          alterado_por_nome?: string | null
          ativo_anterior?: boolean
          ativo_novo?: boolean
          backup_arquivo?: string | null
          backup_sha256?: string | null
          created_at?: string
          historicos_exportados?: number
          id?: string
          leads_exportados?: number
          motivo?: string
          unidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "unidade_operacao_auditoria_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      unidade_whatsapp_config: {
        Row: {
          ativo: boolean
          created_at: string
          grupo_anamnese_id: string | null
          grupo_anamnese_nome: string | null
          grupo_contas_pagar_id: string | null
          grupo_contas_pagar_nome: string | null
          grupo_fu_id: string | null
          grupo_fu_nome: string | null
          telefone_recepcao: string | null
          unidade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          grupo_anamnese_id?: string | null
          grupo_anamnese_nome?: string | null
          grupo_contas_pagar_id?: string | null
          grupo_contas_pagar_nome?: string | null
          grupo_fu_id?: string | null
          grupo_fu_nome?: string | null
          telefone_recepcao?: string | null
          unidade_id: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          grupo_anamnese_id?: string | null
          grupo_anamnese_nome?: string | null
          grupo_contas_pagar_id?: string | null
          grupo_contas_pagar_nome?: string | null
          grupo_fu_id?: string | null
          grupo_fu_nome?: string | null
          telefone_recepcao?: string | null
          unidade_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      unidades: {
        Row: {
          ativo: boolean
          cnpj: string | null
          created_at: string
          id: string
          nome: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cnpj?: string | null
          created_at?: string
          id?: string
          nome: string
          slug: string
        }
        Update: {
          ativo?: boolean
          cnpj?: string | null
          created_at?: string
          id?: string
          nome?: string
          slug?: string
        }
        Relationships: []
      }
      user_paginas_permitidas: {
        Row: {
          atualizado_por: string | null
          observacao: string | null
          paginas: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_por?: string | null
          observacao?: string | null
          paginas: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          atualizado_por?: string | null
          observacao?: string | null
          paginas?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_profiles: {
        Row: {
          created_at: string
          id: string
          must_change_password: boolean
          telefone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          must_change_password?: boolean
          telefone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          must_change_password?: boolean
          telefone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_unidades: {
        Row: {
          created_at: string
          id: string
          is_default: boolean
          unidade_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_default?: boolean
          unidade_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_default?: boolean
          unidade_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_unidades_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_conversations: {
        Row: {
          contact_name: string | null
          created_at: string | null
          first_inbound_at: string | null
          first_response_at: string | null
          id: string
          is_cliente: boolean | null
          is_linked_to_lead: boolean | null
          last_message_at: string | null
          last_message_direction: string | null
          last_message_text: string | null
          lead_id: string | null
          phone: string
          phone_normalized: string
          status_conversa: string | null
          unidade_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          contact_name?: string | null
          created_at?: string | null
          first_inbound_at?: string | null
          first_response_at?: string | null
          id?: string
          is_cliente?: boolean | null
          is_linked_to_lead?: boolean | null
          last_message_at?: string | null
          last_message_direction?: string | null
          last_message_text?: string | null
          lead_id?: string | null
          phone: string
          phone_normalized: string
          status_conversa?: string | null
          unidade_id: string
          updated_at?: string | null
        }
        Update: {
          contact_name?: string | null
          created_at?: string | null
          first_inbound_at?: string | null
          first_response_at?: string | null
          id?: string
          is_cliente?: boolean | null
          is_linked_to_lead?: boolean | null
          last_message_at?: string | null
          last_message_direction?: string | null
          last_message_text?: string | null
          lead_id?: string | null
          phone?: string
          phone_normalized?: string
          status_conversa?: string | null
          unidade_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_conversations_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversations_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_envios_log: {
        Row: {
          canal: string
          created_at: string
          destino: string | null
          erro_msg: string | null
          funcao: string
          id: string
          motivo_skip: string | null
          resposta_completa: Json | null
          status_envio: string | null
          sucesso: boolean
          tipo_destino: string | null
          unidade_id: string | null
          zapi_status_code: number | null
        }
        ComputedFields: never
        Insert: {
          canal?: string
          created_at?: string
          destino?: string | null
          erro_msg?: string | null
          funcao: string
          id?: string
          motivo_skip?: string | null
          resposta_completa?: Json | null
          status_envio?: string | null
          sucesso?: boolean
          tipo_destino?: string | null
          unidade_id?: string | null
          zapi_status_code?: number | null
        }
        Update: {
          canal?: string
          created_at?: string
          destino?: string | null
          erro_msg?: string | null
          funcao?: string
          id?: string
          motivo_skip?: string | null
          resposta_completa?: Json | null
          status_envio?: string | null
          sucesso?: boolean
          tipo_destino?: string | null
          unidade_id?: string | null
          zapi_status_code?: number | null
        }
        Relationships: []
      }
      whatsapp_idempotencia: {
        Row: {
          canal: string | null
          chave: string
          created_at: string
          destino: string | null
          expires_at: string
          funcao: string
          id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          canal?: string | null
          chave: string
          created_at?: string
          destino?: string | null
          expires_at?: string
          funcao: string
          id?: string
          status?: string
          updated_at?: string
        }
        Update: {
          canal?: string | null
          chave?: string
          created_at?: string
          destino?: string | null
          expires_at?: string
          funcao?: string
          id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      whatsapp_messages: {
        Row: {
          contact_name: string | null
          created_at: string | null
          direction: string
          first_response_at: string | null
          id: string
          lead_id: string | null
          message_id: string | null
          message_text: string | null
          message_type: string | null
          phone: string
          phone_normalized: string
          received_at: string | null
          replied_at: string | null
          status: string | null
          timestamp: string | null
          unidade_id: string
        }
        ComputedFields: never
        Insert: {
          contact_name?: string | null
          created_at?: string | null
          direction: string
          first_response_at?: string | null
          id?: string
          lead_id?: string | null
          message_id?: string | null
          message_text?: string | null
          message_type?: string | null
          phone: string
          phone_normalized: string
          received_at?: string | null
          replied_at?: string | null
          status?: string | null
          timestamp?: string | null
          unidade_id: string
        }
        Update: {
          contact_name?: string | null
          created_at?: string | null
          direction?: string
          first_response_at?: string | null
          id?: string
          lead_id?: string | null
          message_id?: string | null
          message_text?: string | null
          message_type?: string | null
          phone?: string
          phone_normalized?: string
          received_at?: string | null
          replied_at?: string | null
          status?: string | null
          timestamp?: string | null
          unidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_messages_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_messages_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      v_operacional_atendimentos: {
        Row: {
          data: string | null
          formulario_id: string | null
          origem: string | null
          pendente_revisao: boolean | null
          quantidade: number | null
          responsavel: string | null
          treinador: string | null
          turno: string | null
          unidade: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      acompanhamento_oauth_consumir: {
        Args: { p_hash: string; p_sessao: string; p_usuario: string }
        Returns: {
          consumido_em: string | null
          expira: string
          hash: string
          segredo: string
          sessao: string
          unidade: string
          usuario: string
        }[]
        SetofOptions: {
          from: "*"
          to: "acompanhamento_oauth_estados"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      acompanhamento_oauth_sessao: {
        Args: { p_sessao: string; p_usuario: string }
        Returns: boolean
      }
      admin_assert_admin: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      admin_bulk_update_cronograma: {
        Args: {
          p_add_dias?: number[]
          p_delete?: boolean
          p_duplicate?: boolean
          p_ids: string[]
          p_patch?: Json
          p_replace_dias?: number[]
        }
        Returns: Json
      }
      admin_cleanup_duplicate_leads: {
        Args: { lead_ids: string[] }
        Returns: number
      }
      admin_list_cron_jobs: {
        Args: Record<PropertyKey, never>
        Returns: {
          active: boolean
          command: string
          jobid: number
          jobname: string
          schedule: string
        }[]
      }
      admin_list_cronograma_historico: {
        Args: { p_limit?: number }
        Returns: {
          atividade_id: string
          atividade_titulo: string
          bulk_operation_id: string
          campo: string
          created_at: string
          id: string
          user_name: string
          valor_anterior: string
          valor_novo: string
        }[]
      }
      admin_standardize_origem: {
        Args: { new_value: string; old_value: string }
        Returns: number
      }
      admin_standardize_treinador: {
        Args: { new_value: string; old_value: string }
        Returns: number
      }
      admin_toggle_cron_job: {
        Args: { p_active: boolean; p_jobid: number }
        Returns: undefined
      }
      admin_update_cadastrador: {
        Args: { new_name: string; old_name: string }
        Returns: number
      }
      admin_update_cron_schedule: {
        Args: { p_jobid: number; p_schedule: string }
        Returns: undefined
      }
      ajustar_comissao_manual: {
        Args: {
          p_comissao_cadastrador: number
          p_comissao_comercial: number
          p_comissao_recepcao: number
          p_interacao_id: string
          p_justificativa: string
        }
        Returns: undefined
      }
      can_manage_contas_pagar: { Args: { _user_id: string }; Returns: boolean }
      canonical_phone: { Args: { phone: string }; Returns: string }
      claim_whatsapp_envio: {
        Args: {
          p_canal?: string
          p_chave: string
          p_destino?: string
          p_funcao: string
          p_ttl_minutes?: number
        }
        Returns: boolean
      }
      contato_avaliar: {
        Args: {
          p_agora?: string
          p_chave: string
          p_ciclo: string
          p_excecao: string
          p_lead: string
          p_nao_urgente: boolean
          p_objetivo: string
          p_prioridade: number
        }
        Returns: Json
      }
      contato_evidencias: {
        Args: { p_lead: string }
        Returns: {
          at: string
          chave: string
          ciclo_id: string
          excecao: string
          objetivo: string
        }[]
      }
      contato_intencao: {
        Args: { p_intencao: Json; p_reservar: boolean }
        Returns: Json
      }
      contato_modo: {
        Args: { p_fluxo: string; p_unidade: string }
        Returns: string
      }
      contato_observar: { Args: { p_intencao: Json }; Returns: Json }
      contato_registrar_evidencia: {
        Args: {
          p_canal: string
          p_chave: string
          p_ciclo: string
          p_data: string
          p_excecao?: string
          p_fluxo: string
          p_lead: string
          p_objetivo: string
          p_prioridade: number
          p_responsavel: string
          p_resultado: string
          p_setor: string
          p_tipo: string
          p_unidade: string
        }
        Returns: undefined
      }
      contato_reservar: { Args: { p_intencao: Json }; Returns: Json }
      contato_resultado: {
        Args: { p_estado: string; p_id: string; p_resultado: string }
        Returns: undefined
      }
      encerramento_tecnico_arquivar: {
        Args: { p_resposta_id: string }
        Returns: undefined
      }
      encerramento_tecnico_existente: {
        Args: { p_coordenador: string; p_data: string; p_unidade_id: string }
        Returns: string
      }
      evo_chave_telefone: { Args: { p: string }; Returns: string }
      evo_conferencia: {
        Args: { p_unidade: string }
        Returns: {
          evo_id: number
          lead_id: string
          nome: string
          telefone_crm: string
          telefone_evo: string
          tipo: string
        }[]
      }
      evo_os_catalogo_utilizavel: {
        Args: { _unidade: string }
        Returns: boolean
      }
      evo_os_categorias_substituir: {
        Args: { _etag: string; _itens: Json; _unidade: string; _versao: string }
        Returns: number
      }
      folha_apagar_contracheque: {
        Args: { p_id: string; p_usuario: string }
        Returns: Json
      }
      folha_chamador_pode_consultar: {
        Args: { _user_id: string }
        Returns: boolean
      }
      folha_corrigir_contracheque_item: {
        Args: {
          p_item: string
          p_liquido: number
          p_motivo: string
          p_usuario: string
        }
        Returns: Json
      }
      folha_hash_entrada: {
        Args: { p_comp: string; p_unidade: string }
        Returns: string
      }
      folha_lote_ajuda: {
        Args: {
          p_comp: string
          p_exportar?: boolean
          p_hash?: string
          p_ids?: string[]
          p_opcoes?: Json
          p_parcela: number
          p_reexportar?: boolean
          p_unidade: string
          p_usuario: string
        }
        Returns: Json
      }
      folha_lote_clara: {
        Args: {
          p_comp: string
          p_exportar?: boolean
          p_hash?: string
          p_ids?: string[]
          p_opcoes?: Json
          p_reexportar?: boolean
          p_unidade: string
          p_usuario: string
        }
        Returns: Json
      }
      folha_minhas_permissoes: {
        Args: { _unidade_id: string }
        Returns: string[]
      }
      folha_pode: {
        Args: { _acao: string; _unidade_id: string; _user_id: string }
        Returns: boolean
      }
      folha_pode_acessar: {
        Args: { _unidade_id: string; _user_id: string }
        Returns: boolean
      }
      folha_pode_global: {
        Args: { _acao: string; _user_id: string }
        Returns: boolean
      }
      folha_registrar_contracheque: {
        Args: {
          p_comp: string
          p_extracao: string
          p_formato: string
          p_hash: string
          p_itens: Json
          p_nome: string
          p_path: string
          p_ref: string
          p_unidade: string
          p_usuario: string
        }
        Returns: Json
      }
      folha_registrar_fechamento: {
        Args: {
          p_comp: string
          p_hash: string
          p_pagamentos: Json
          p_regras: Json
          p_snapshot: Json
          p_total: number
          p_unidade: string
          p_usuario: string
          p_versao: string
        }
        Returns: Json
      }
      folha_registrar_pagamento: {
        Args: {
          p_acao: string
          p_pagamento: string
          p_usuario: string
          p_valor: number
        }
        Returns: Json
      }
      folha_registrar_pagamento_interno: {
        Args: {
          p_acao: string
          p_motivo?: string
          p_pagamento: string
          p_usuario: string
          p_valor: number
        }
        Returns: Json
      }
      folha_registrar_reabertura: {
        Args: { p_competencia: string; p_usuario: string }
        Returns: Json
      }
      folha_salvar_vinculo: {
        Args: {
          p_dados: Json
          p_id: string
          p_unidade: string
          p_usuario: string
        }
        Returns: Json
      }
      folha_upload_permitido: { Args: { _name: string }; Returns: boolean }
      fu_add_business_days: {
        Args: { p_date: string; p_days: number }
        Returns: string
      }
      fu_comercial_confirmar_transacional:
        | {
            Args: {
              p_actor: string
              p_etapa: string
              p_fu: string
              p_lead: string
              p_unidade: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_actor: string
              p_chat: number
              p_etapa: string
              p_fu: string
              p_lead: string
              p_message: number
              p_telegram_user: number
              p_unidade: string
            }
            Returns: Json
          }
      fu_confirmador_liberado: {
        Args: { _uid: string; _unidade: string }
        Returns: boolean
      }
      fu_crm_confirmar_envio: {
        Args: {
          p_actor: string
          p_etapa: string
          p_lead: string
          p_matricula: string
          p_task: string
          p_unidade: string
        }
        Returns: Json
      }
      fu_gerencial_claim: {
        Args: { p_dia: string; p_task: string }
        Returns: boolean
      }
      fu_gerencial_confirmar_envio: {
        Args: {
          p_chat: number
          p_message: number
          p_task: string
          p_telegram_user: number
        }
        Returns: Json
      }
      fu_gerencial_contexto: {
        Args: { p_agora?: string; p_task: string }
        Returns: Json
      }
      fu_gerencial_inicio: { Args: Record<PropertyKey, never>; Returns: string }
      fu_gerencial_m15_inicio: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      fu_matriculados_claim: {
        Args: { p_dia: string; p_task: string }
        Returns: boolean
      }
      fu_matriculados_confirmar_envio: {
        Args: {
          p_chat: number
          p_message: number
          p_task: string
          p_telegram_user: number
        }
        Returns: Json
      }
      fu_matriculados_inicio: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      fu_next_weekday: { Args: { p_date: string }; Returns: string }
      fu_reag_finalizar: {
        Args: {
          p_chave: string
          p_estado: string
          p_id: string
          p_status: number
        }
        Returns: undefined
      }
      fu_reag_reservar: {
        Args: {
          p_chave: string
          p_interacao: string
          p_lead: string
          p_responsavel: string
        }
        Returns: Json
      }
      fu_recepcao_inicio: { Args: Record<PropertyKey, never>; Returns: string }
      fu_tecnico_claim: {
        Args: { p_dia: string; p_task: string }
        Returns: boolean
      }
      fu_tecnico_confirmar_crm: { Args: { p_task: string }; Returns: Json }
      fu_tecnico_confirmar_envio: {
        Args: {
          p_chat: number
          p_message: number
          p_task: string
          p_telegram_user: number
        }
        Returns: Json
      }
      fu_tecnico_reagendar_crm: {
        Args: { p_dia: string; p_task: string }
        Returns: Json
      }
      fu_transicao_avaliar: {
        Args: { p_candidato: Json; p_registrar?: boolean }
        Returns: Json
      }
      fu_transicao_filtrar: {
        Args: { p_candidatos: Json; p_familia: string; p_unidade: string }
        Returns: Json
      }
      fu_transicao_homologado: {
        Args: { p_substituto: string; p_unidade: string }
        Returns: boolean
      }
      fu_transicao_matriz: {
        Args: { p_etapa: string; p_familia: string }
        Returns: string[]
      }
      generate_follow_ups_for_lead: {
        Args: { p_lead_id: string }
        Returns: undefined
      }
      gestao_operacional_contagens: {
        Args: {
          _ant_fim: string
          _ant_fim_ts: string
          _ant_ini: string
          _ant_ini_ts: string
          _fu_limite: string
          _mes_ant_fim: string
          _mes_ant_ini: string
          _mes_fim: string
          _mes_fim_ts: string
          _mes_ini: string
          _mes_ini_ts: string
          _sem_fim: string
          _sem_fim_ts: string
          _sem_ini: string
          _sem_ini_ts: string
          _unidade_ids: string[]
        }
        Returns: {
          cancelamentos_mes: number
          cancelamentos_semana: number
          cancelamentos_semana_anterior: number
          comparecimentos_semana: number
          comparecimentos_semana_anterior: number
          experimentais_semana: number
          experimentais_semana_anterior: number
          follow_ups_atrasados: number
          follow_ups_pendentes: number
          investimento_mes: number
          matriculas_mes: number
          matriculas_semana: number
          matriculas_semana_anterior: number
          receita_mes: number
          receita_mes_anterior: number
          unidade_id: string
        }[]
      }
      get_cron_secret: { Args: Record<PropertyKey, never>; Returns: string }
      get_cronograma_funcionarios_full: {
        Args: { p_unidade_id: string }
        Returns: {
          ativo: boolean
          cargo: string | null
          created_at: string
          id: string
          nome: string
          setor: string
          telefone: string | null
          turno: string
          unidade_id: string
          updated_at: string
          user_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "cronograma_funcionarios"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_user_phone_by_name: { Args: { p_name: string }; Returns: string }
      get_user_role: { Args: { p_user_id: string }; Returns: string }
      get_user_unidades: { Args: { _user_id: string }; Returns: string[] }
      gmail_financeiro_correspondencia: {
        Args: {
          _barras?: string
          _chave?: string
          _fornecedor?: string
          _linha?: string
          _numero?: string
          _unidade_id: string
          _valor?: number
          _vencimento?: string
        }
        Returns: {
          conta_id: string
          divergente: boolean
          tipo: string
        }[]
      }
      gmail_financeiro_correspondencia_auditoria: {
        Args: {
          _anexo_id: string
          _chave: string
          _fornecedor: string
          _linha: string
          _message_id: string
          _numero: string
          _unidade_id: string
          _valor: number
          _vencimento: string
        }
        Returns: {
          divergente: boolean
          documento_id: string
          tipo: string
        }[]
      }
      gmail_financeiro_correspondencia_telegram: {
        Args: {
          _barras: string
          _chave: string
          _linha: string
          _unidade_id: string
        }
        Returns: {
          conta_id: string
          telegram_doc_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      inativar_aluno: { Args: { p_lead_id: string }; Returns: undefined }
      indicacao_registrar: {
        Args: {
          p_acao: string
          p_canal_atendimento?: string
          p_indicado_abc_id: number
          p_indicador_abc_id: number
          p_interacao_id?: string
          p_lead_indicado_id?: string
          p_motivo?: string
          p_origem_aquisicao?: string
          p_unidade_id: string
        }
        Returns: string
      }
      indicacoes_cadastro: {
        Args: { p_ate?: number; p_de?: number; p_unidade_id: string }
        Returns: {
          evo_id: number
          nome: string
          sincronizado_em: string
          status: string
        }[]
      }
      indicacoes_fase5_pode_ler: {
        Args: { p_unidade_id: string }
        Returns: boolean
      }
      indicacoes_simulacao_registrar: {
        Args: {
          p_competencia: string
          p_evidencia: Json
          p_indicador_abc_id: number
          p_motivo: string
          p_resultado: Json
          p_unidade_id: string
          p_versao: string
        }
        Returns: string
      }
      migrar_lead_unidade: {
        Args: {
          p_lead_id: string
          p_motivo?: string
          p_unidade_destino: string
        }
        Returns: Json
      }
      normalize_cronograma_tipo: { Args: { p_titulo: string }; Returns: string }
      normalize_phone: { Args: { phone: string }; Returns: string }
      nps_convite_confirmar: {
        Args: {
          p_chat: number
          p_id: string
          p_message: number
          p_telegram_user: number
        }
        Returns: Json
      }
      nps_convite_confirmar_crm: { Args: { p_id: string }; Returns: Json }
      nps_resposta_tratar: {
        Args: {
          p_chat: number
          p_id: string
          p_message: number
          p_telegram_user: number
        }
        Returns: Json
      }
      ops_can_access_atividade: {
        Args: { _atividade_id: string; _user_id: string }
        Returns: boolean
      }
      ops_can_execute_atividade: {
        Args: { _atividade_id: string; _user_id: string }
        Returns: boolean
      }
      ops_evidencia_atividade_id: {
        Args: { _object_name: string }
        Returns: string
      }
      ops_is_gestao: { Args: { _user_id: string }; Returns: boolean }
      ops_setores_do_usuario: {
        Args: { _user_id: string }
        Returns: {
          setor: string
        }[]
      }
      parse_atendimentos: {
        Args: { p_text: string }
        Returns: {
          quantidade: number
          treinador: string
        }[]
      }
      release_whatsapp_envio: { Args: { p_chave: string }; Returns: undefined }
      reservar_envio_conta: {
        Args: { p_conta_id: string; p_tipo: string }
        Returns: {
          conta_id: string
          created_at: string
          erro_msg: string | null
          grupo_destino: string | null
          id: string
          instancia_id: string | null
          mensagem_enviada: string | null
          proxima_tentativa_em: string | null
          status: string
          tentativas: number
          tipo_envio: string
          ultima_tentativa_em: string | null
          unidade_id: string
          updated_at: string
          zapi_message_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "contas_pagar_envios"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      retencao_aniversario_confirmar: {
        Args: {
          p_chat: number
          p_id: string
          p_message: number
          p_telegram_user: number
        }
        Returns: Json
      }
      seguranca_admin_geral: { Args: { _uid: string }; Returns: boolean }
      seguranca_ativar_aviso: {
        Args: { _executor: string; _ip?: string; _ua?: string }
        Returns: Json
      }
      seguranca_config_lista: { Args: { _chave: string }; Returns: string[] }
      seguranca_encerrar_sessoes: {
        Args: {
          _executor: string
          _ip?: string
          _simular: boolean
          _ua?: string
        }
        Returns: Json
      }
      seguranca_sessao_encerrada: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      seguranca_sessoes_encerradas_em: {
        Args: { _uid: string }
        Returns: string
      }
      submit_nps_resposta: {
        Args: {
          p_comentario?: string
          p_estrelas_equipe: number
          p_estrelas_estrutura: number
          p_estrelas_treino: number
          p_nome: string
          p_nota_nps: number
          p_pontos_melhoria: string[]
          p_pontos_positivos: string[]
          p_tempo_aluno: string
          p_unidade_nome: string
          p_whatsapp: string
        }
        Returns: string
      }
      termo_isento: { Args: { _uid: string }; Returns: boolean }
      termo_meu_status: { Args: Record<PropertyKey, never>; Returns: Json }
      termo_resumo_unidades: {
        Args: { _termo: string; _unidades: string[] }
        Returns: Json
      }
      termo_situacao: { Args: { _uid: string }; Returns: Json }
      termo_unidades_bloqueadas: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      unaccent: { Args: { "": string }; Returns: string }
      unidade_esta_ativa: { Args: { p_unidade_id: string }; Returns: boolean }
      user_can_access_conta_pagar_doc: {
        Args: { _object_name: string; _user_id: string }
        Returns: boolean
      }
      user_can_access_reuniao_anexo: {
        Args: { _object_name: string; _user_id: string }
        Returns: boolean
      }
      user_can_access_rotina_comprovante_by_unidade: {
        Args: { _object_name: string; _user_id: string }
        Returns: boolean
      }
      user_can_insert_rotina_comprovante: {
        Args: { _object_name: string; _user_id: string }
        Returns: boolean
      }
      user_has_unidade_access: {
        Args: { _unidade_id: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user" | "coordenador" | "gerente"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user", "coordenador", "gerente"],
    },
  },
} as const
