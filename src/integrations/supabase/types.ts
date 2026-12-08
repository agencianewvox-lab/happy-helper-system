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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      ai_chat_messages: {
        Row: {
          content: string
          conversation_id: string | null
          created_at: string
          id: string
          role: string
        }
        Insert: {
          content: string
          conversation_id?: string | null
          created_at?: string
          id?: string
          role: string
        }
        Update: {
          content?: string
          conversation_id?: string | null
          created_at?: string
          id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_chat_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_conversations: {
        Row: {
          created_at: string
          folder: string
          id: string
          title: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          folder: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          folder?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      ai_prompts_config: {
        Row: {
          description: string | null
          id: string
          prompt_category: string
          prompt_key: string
          prompt_label: string
          prompt_value: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          description?: string | null
          id?: string
          prompt_category?: string
          prompt_key: string
          prompt_label: string
          prompt_value: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          description?: string | null
          id?: string
          prompt_category?: string
          prompt_key?: string
          prompt_label?: string
          prompt_value?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      calendar_events: {
        Row: {
          color: string | null
          created_at: string
          created_by: string
          description: string | null
          end_time: string
          event_type: string
          group_id: string | null
          id: string
          location: string | null
          participants: string[] | null
          start_time: string
          title: string
          updated_at: string
        }
        Insert: {
          color?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          end_time: string
          event_type?: string
          group_id?: string | null
          id?: string
          location?: string | null
          participants?: string[] | null
          start_time: string
          title: string
          updated_at?: string
        }
        Update: {
          color?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          end_time?: string
          event_type?: string
          group_id?: string | null
          id?: string
          location?: string | null
          participants?: string[] | null
          start_time?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      client_notes: {
        Row: {
          author_name: string
          content: string
          created_at: string
          group_id: string
          id: string
        }
        Insert: {
          author_name: string
          content: string
          created_at?: string
          group_id: string
          id?: string
        }
        Update: {
          author_name?: string
          content?: string
          created_at?: string
          group_id?: string
          id?: string
        }
        Relationships: []
      }
      coach_config: {
        Row: {
          ativo: boolean | null
          created_at: string | null
          horario_fim: string | null
          horario_inicio: string | null
          id: string
          intervalo_minimo_minutos: number | null
          max_mensagens_dia_por_pessoa: number | null
          tipos_ativos: string[] | null
          tom: string | null
        }
        Insert: {
          ativo?: boolean | null
          created_at?: string | null
          horario_fim?: string | null
          horario_inicio?: string | null
          id?: string
          intervalo_minimo_minutos?: number | null
          max_mensagens_dia_por_pessoa?: number | null
          tipos_ativos?: string[] | null
          tom?: string | null
        }
        Update: {
          ativo?: boolean | null
          created_at?: string | null
          horario_fim?: string | null
          horario_inicio?: string | null
          id?: string
          intervalo_minimo_minutos?: number | null
          max_mensagens_dia_por_pessoa?: number | null
          tipos_ativos?: string[] | null
          tom?: string | null
        }
        Relationships: []
      }
      coach_messages: {
        Row: {
          created_at: string | null
          destinatario_nome: string
          destinatario_telefone: string | null
          enviada: boolean | null
          enviada_em: string | null
          group_id: string | null
          id: string
          mensagem: string
          resultado: string | null
          tipo: string
        }
        Insert: {
          created_at?: string | null
          destinatario_nome: string
          destinatario_telefone?: string | null
          enviada?: boolean | null
          enviada_em?: string | null
          group_id?: string | null
          id?: string
          mensagem: string
          resultado?: string | null
          tipo: string
        }
        Update: {
          created_at?: string | null
          destinatario_nome?: string
          destinatario_telefone?: string | null
          enviada?: boolean | null
          enviada_em?: string | null
          group_id?: string | null
          id?: string
          mensagem?: string
          resultado?: string | null
          tipo?: string
        }
        Relationships: []
      }
      daily_feedback_log: {
        Row: {
          created_at: string
          feedback_date: string
          feedback_message: string
          id: string
          member_name: string
        }
        Insert: {
          created_at?: string
          feedback_date?: string
          feedback_message: string
          id?: string
          member_name: string
        }
        Update: {
          created_at?: string
          feedback_date?: string
          feedback_message?: string
          id?: string
          member_name?: string
        }
        Relationships: []
      }
      executive_briefings: {
        Row: {
          briefing_date: string
          conteudo: string
          created_at: string
          dados_base: Json | null
          enviado_alisson: boolean
          enviado_priscilla: boolean
          id: string
        }
        Insert: {
          briefing_date: string
          conteudo: string
          created_at?: string
          dados_base?: Json | null
          enviado_alisson?: boolean
          enviado_priscilla?: boolean
          id?: string
        }
        Update: {
          briefing_date?: string
          conteudo?: string
          created_at?: string
          dados_base?: Json | null
          enviado_alisson?: boolean
          enviado_priscilla?: boolean
          id?: string
        }
        Relationships: []
      }
      master_actions_log: {
        Row: {
          action_type: string
          dados_antes: Json | null
          dados_depois: Json | null
          description: string
          executed_at: string
          executed_by: string
          id: string
          target_group_id: string | null
        }
        Insert: {
          action_type: string
          dados_antes?: Json | null
          dados_depois?: Json | null
          description: string
          executed_at?: string
          executed_by: string
          id?: string
          target_group_id?: string | null
        }
        Update: {
          action_type?: string
          dados_antes?: Json | null
          dados_depois?: Json | null
          description?: string
          executed_at?: string
          executed_by?: string
          id?: string
          target_group_id?: string | null
        }
        Relationships: []
      }
      master_notifications: {
        Row: {
          created_at: string
          dados_relacionados: Json | null
          destinatario: string
          enviada_em: string
          group_id: string | null
          id: string
          lida: boolean
          mensagem: string
          tipo: string
          titulo: string
        }
        Insert: {
          created_at?: string
          dados_relacionados?: Json | null
          destinatario: string
          enviada_em?: string
          group_id?: string | null
          id?: string
          lida?: boolean
          mensagem: string
          tipo: string
          titulo: string
        }
        Update: {
          created_at?: string
          dados_relacionados?: Json | null
          destinatario?: string
          enviada_em?: string
          group_id?: string | null
          id?: string
          lida?: boolean
          mensagem?: string
          tipo?: string
          titulo?: string
        }
        Relationships: []
      }
      nps_prediction_history: {
        Row: {
          group_id: string
          id: string
          nps_categoria: string
          nps_score: number
          recorded_at: string
        }
        Insert: {
          group_id: string
          id?: string
          nps_categoria: string
          nps_score: number
          recorded_at?: string
        }
        Update: {
          group_id?: string
          id?: string
          nps_categoria?: string
          nps_score?: number
          recorded_at?: string
        }
        Relationships: []
      }
      nps_predictions: {
        Row: {
          calculated_at: string
          confianca: number
          dimension_scores: Json
          fator_principal: string | null
          fatores_negativos: Json
          fatores_positivos: Json
          group_id: string
          id: string
          nps_categoria: string
          nps_score: number
          recomendacao: string | null
          score_anterior: number | null
          tendencia: string | null
        }
        Insert: {
          calculated_at?: string
          confianca?: number
          dimension_scores?: Json
          fator_principal?: string | null
          fatores_negativos?: Json
          fatores_positivos?: Json
          group_id: string
          id?: string
          nps_categoria?: string
          nps_score?: number
          recomendacao?: string | null
          score_anterior?: number | null
          tendencia?: string | null
        }
        Update: {
          calculated_at?: string
          confianca?: number
          dimension_scores?: Json
          fator_principal?: string | null
          fatores_negativos?: Json
          fatores_positivos?: Json
          group_id?: string
          id?: string
          nps_categoria?: string
          nps_score?: number
          recomendacao?: string | null
          score_anterior?: number | null
          tendencia?: string | null
        }
        Relationships: []
      }
      nps_surveys: {
        Row: {
          comment: string | null
          communication_rating: string | null
          created_at: string
          group_id: string
          id: string
          improvement_comment: string | null
          manager_rating: string | null
          quality_rating: string | null
          referral_1_company: string | null
          referral_1_contact: string | null
          referral_1_name: string | null
          referral_2_company: string | null
          referral_2_contact: string | null
          referral_2_name: string | null
          referral_3_company: string | null
          referral_3_contact: string | null
          referral_3_name: string | null
          respondent_email: string | null
          respondent_name: string | null
          results_rating: string | null
          score: number
          survey_type: string
        }
        Insert: {
          comment?: string | null
          communication_rating?: string | null
          created_at?: string
          group_id: string
          id?: string
          improvement_comment?: string | null
          manager_rating?: string | null
          quality_rating?: string | null
          referral_1_company?: string | null
          referral_1_contact?: string | null
          referral_1_name?: string | null
          referral_2_company?: string | null
          referral_2_contact?: string | null
          referral_2_name?: string | null
          referral_3_company?: string | null
          referral_3_contact?: string | null
          referral_3_name?: string | null
          respondent_email?: string | null
          respondent_name?: string | null
          results_rating?: string | null
          score: number
          survey_type?: string
        }
        Update: {
          comment?: string | null
          communication_rating?: string | null
          created_at?: string
          group_id?: string
          id?: string
          improvement_comment?: string | null
          manager_rating?: string | null
          quality_rating?: string | null
          referral_1_company?: string | null
          referral_1_contact?: string | null
          referral_1_name?: string | null
          referral_2_company?: string | null
          referral_2_contact?: string | null
          referral_2_name?: string | null
          referral_3_company?: string | null
          referral_3_contact?: string | null
          referral_3_name?: string | null
          respondent_email?: string | null
          respondent_name?: string | null
          results_rating?: string | null
          score?: number
          survey_type?: string
        }
        Relationships: []
      }
      office_direct_messages: {
        Row: {
          content: string
          created_at: string
          from_user_id: string
          from_user_name: string
          id: string
          read: boolean | null
          to_user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          from_user_id: string
          from_user_name: string
          id?: string
          read?: boolean | null
          to_user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          from_user_id?: string
          from_user_name?: string
          id?: string
          read?: boolean | null
          to_user_id?: string
        }
        Relationships: []
      }
      office_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          room_id: string
          tipo: string
          user_avatar_color: string | null
          user_id: string
          user_name: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          room_id: string
          tipo?: string
          user_avatar_color?: string | null
          user_id: string
          user_name: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          room_id?: string
          tipo?: string
          user_avatar_color?: string | null
          user_id?: string
          user_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "office_messages_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "office_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      office_presence: {
        Row: {
          avatar_color: string
          cam_enabled: boolean | null
          created_at: string
          current_room: string | null
          id: string
          joined_room_at: string | null
          last_seen: string
          mic_enabled: boolean | null
          room_id: string | null
          status: string
          status_message: string | null
          user_avatar_color: string | null
          user_id: string
          user_name: string
          x: number
          y: number
        }
        Insert: {
          avatar_color?: string
          cam_enabled?: boolean | null
          created_at?: string
          current_room?: string | null
          id?: string
          joined_room_at?: string | null
          last_seen?: string
          mic_enabled?: boolean | null
          room_id?: string | null
          status?: string
          status_message?: string | null
          user_avatar_color?: string | null
          user_id: string
          user_name: string
          x?: number
          y?: number
        }
        Update: {
          avatar_color?: string
          cam_enabled?: boolean | null
          created_at?: string
          current_room?: string | null
          id?: string
          joined_room_at?: string | null
          last_seen?: string
          mic_enabled?: boolean | null
          room_id?: string | null
          status?: string
          status_message?: string | null
          user_avatar_color?: string | null
          user_id?: string
          user_name?: string
          x?: number
          y?: number
        }
        Relationships: [
          {
            foreignKeyName: "office_presence_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "office_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      office_rooms: {
        Row: {
          ativo: boolean | null
          capacidade_max: number | null
          cor: string | null
          created_at: string
          descricao: string | null
          icone: string | null
          id: string
          locked_by: string | null
          locked_by_name: string | null
          nome: string
          ordem: number | null
          voz_ativa_padrao: boolean | null
        }
        Insert: {
          ativo?: boolean | null
          capacidade_max?: number | null
          cor?: string | null
          created_at?: string
          descricao?: string | null
          icone?: string | null
          id?: string
          locked_by?: string | null
          locked_by_name?: string | null
          nome: string
          ordem?: number | null
          voz_ativa_padrao?: boolean | null
        }
        Update: {
          ativo?: boolean | null
          capacidade_max?: number | null
          cor?: string | null
          created_at?: string
          descricao?: string | null
          icone?: string | null
          id?: string
          locked_by?: string | null
          locked_by_name?: string | null
          nome?: string
          ordem?: number | null
          voz_ativa_padrao?: boolean | null
        }
        Relationships: []
      }
      office_voice_sessions: {
        Row: {
          ended_at: string | null
          id: string
          participantes: string[] | null
          room_id: string | null
          started_at: string
        }
        Insert: {
          ended_at?: string | null
          id?: string
          participantes?: string[] | null
          room_id?: string | null
          started_at?: string
        }
        Update: {
          ended_at?: string | null
          id?: string
          participantes?: string[] | null
          room_id?: string | null
          started_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "office_voice_sessions_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "office_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_responses: {
        Row: {
          created_at: string
          group_id: string
          id: string
          respondent_email: string | null
          respondent_name: string | null
          responses: Json
          survey_type: string
        }
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          respondent_email?: string | null
          respondent_name?: string | null
          responses?: Json
          survey_type?: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          respondent_email?: string | null
          respondent_name?: string | null
          responses?: Json
          survey_type?: string
        }
        Relationships: []
      }
      pending_demand_resolutions: {
        Row: {
          source_message_id: string | null
          assignee_user_id: string | null
          evidence: string | null
          proposed_action: string | null
          created_at: string
          due_date: string | null
          group_id: string
          id: string
          requested_at: string
          resolved: boolean
          resolved_at: string | null
          resolved_by: string | null
          status: string
          term: string
        }
        Insert: {
          source_message_id?: string | null
          assignee_user_id?: string | null
          evidence?: string | null
          proposed_action?: string | null
          created_at?: string
          due_date?: string | null
          group_id: string
          id?: string
          requested_at: string
          resolved?: boolean
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          term: string
        }
        Update: {
          created_at?: string
          due_date?: string | null
          group_id?: string
          id?: string
          requested_at?: string
          resolved?: boolean
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          term?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          disabled_at: string | null
          created_at: string
          full_name: string
          id: string
          is_master: boolean
          role: string
          telefone: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          full_name: string
          id?: string
          is_master?: boolean
          role?: string
          telefone?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          is_master?: boolean
          role?: string
          telefone?: string | null
          user_id?: string
        }
        Relationships: []
      }
      system_configs: {
        Row: {
          config_category: string
          config_key: string
          config_label: string
          config_type: string
          config_value: string
          description: string | null
          id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          config_category?: string
          config_key: string
          config_label: string
          config_type?: string
          config_value: string
          description?: string | null
          id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          config_category?: string
          config_key?: string
          config_label?: string
          config_type?: string
          config_value?: string
          description?: string | null
          id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      tasks: {
        Row: {
          assigned_to: string
          completed_by: string | null
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          group_id: string | null
          id: string
          priority: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          assigned_to: string
          completed_by?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          group_id?: string | null
          id?: string
          priority?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string
          completed_by?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          group_id?: string | null
          id?: string
          priority?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      team_feedback_log: {
        Row: {
          category: string
          created_at: string
          extracted_action: string | null
          group_id: string | null
          group_name: string | null
          id: string
          member_name: string
          message: string
          relevance: string
        }
        Insert: {
          category?: string
          created_at?: string
          extracted_action?: string | null
          group_id?: string | null
          group_name?: string | null
          id?: string
          member_name: string
          message: string
          relevance?: string
        }
        Update: {
          category?: string
          created_at?: string
          extracted_action?: string | null
          group_id?: string | null
          group_name?: string | null
          id?: string
          member_name?: string
          message?: string
          relevance?: string
        }
        Relationships: []
      }
      webrtc_signals: {
        Row: {
          created_at: string
          from_user_id: string
          id: string
          room_id: string
          signal_data: Json
          signal_type: string
          to_user_id: string
        }
        Insert: {
          created_at?: string
          from_user_id: string
          id?: string
          room_id: string
          signal_data?: Json
          signal_type: string
          to_user_id: string
        }
        Update: {
          created_at?: string
          from_user_id?: string
          id?: string
          room_id?: string
          signal_data?: Json
          signal_type?: string
          to_user_id?: string
        }
        Relationships: []
      }
      whatsapp_conversas: {
        Row: {
          created_at: string
          dados_extras: Json | null
          direcao: string | null
          group_id: string | null
          id: string
          mensagem: string | null
          nome_contato: string | null
          recebido_em: string
          status: string | null
          telefone: string | null
        }
        Insert: {
          created_at?: string
          dados_extras?: Json | null
          direcao?: string | null
          group_id?: string | null
          id?: string
          mensagem?: string | null
          nome_contato?: string | null
          recebido_em?: string
          status?: string | null
          telefone?: string | null
        }
        Update: {
          created_at?: string
          dados_extras?: Json | null
          direcao?: string | null
          group_id?: string | null
          id?: string
          mensagem?: string | null
          nome_contato?: string | null
          recebido_em?: string
          status?: string | null
          telefone?: string | null
        }
        Relationships: []
      }
      whatsapp_grupos: {
        Row: {
          manager_user_id: string | null
          archived_at: string | null
          archived_by: string | null
          acessos_cliente: string | null
          ad_account_id: string | null
          aniversario_cliente: string | null
          aniversario_empresa: string | null
          briefing: string | null
          categoria: string | null
          created_at: string
          data_ciclo_ads: string | null
          data_entrada: string | null
          estrelas_dificuldade: number | null
          estrelas_financeiro: number | null
          estrelas_temperamento: number | null
          gestor_responsavel: string | null
          group_id: string
          id: string
          investimento_ads: number | null
          investimento_google_ads: number | null
          nome: string
          plano: string | null
          plataforma_ads: string | null
          responsavel_master: string | null
          responsavel_socio: string | null
        }
        Insert: {
          manager_user_id?: string | null
          archived_at?: string | null
          archived_by?: string | null
          acessos_cliente?: string | null
          ad_account_id?: string | null
          aniversario_cliente?: string | null
          aniversario_empresa?: string | null
          briefing?: string | null
          categoria?: string | null
          created_at?: string
          data_ciclo_ads?: string | null
          data_entrada?: string | null
          estrelas_dificuldade?: number | null
          estrelas_financeiro?: number | null
          estrelas_temperamento?: number | null
          gestor_responsavel?: string | null
          group_id: string
          id?: string
          investimento_ads?: number | null
          investimento_google_ads?: number | null
          nome: string
          plano?: string | null
          plataforma_ads?: string | null
          responsavel_master?: string | null
          responsavel_socio?: string | null
        }
        Update: {
          manager_user_id?: string | null
          archived_at?: string | null
          archived_by?: string | null
          acessos_cliente?: string | null
          ad_account_id?: string | null
          aniversario_cliente?: string | null
          aniversario_empresa?: string | null
          briefing?: string | null
          categoria?: string | null
          created_at?: string
          data_ciclo_ads?: string | null
          data_entrada?: string | null
          estrelas_dificuldade?: number | null
          estrelas_financeiro?: number | null
          estrelas_temperamento?: number | null
          gestor_responsavel?: string | null
          group_id?: string
          id?: string
          investimento_ads?: number | null
          investimento_google_ads?: number | null
          nome?: string
          plano?: string | null
          plataforma_ads?: string | null
          responsavel_master?: string | null
          responsavel_socio?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_admin: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
