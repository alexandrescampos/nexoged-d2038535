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
      custom_fields: {
        Row: {
          created_at: string
          description: string | null
          field_type: string
          id: string
          is_required: boolean | null
          list_id: string | null
          name: string
          organization_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          field_type: string
          id?: string
          is_required?: boolean | null
          list_id?: string | null
          name: string
          organization_id?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          field_type?: string
          id?: string
          is_required?: boolean | null
          list_id?: string | null
          name?: string
          organization_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "custom_fields_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custom_fields_list_same_organization"
            columns: ["list_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "lists"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "custom_fields_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "custom_fields_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          dept_cd_departamento: string | null
          dept_ds_departamento: string | null
          dept_dt_cadastro: string | null
          dept_id: string
          dept_in_ativo: boolean | null
          dept_nm_departamento: string
          dept_usuario_responsavel: string | null
          organization_id: string
          parent_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          dept_cd_departamento?: string | null
          dept_ds_departamento?: string | null
          dept_dt_cadastro?: string | null
          dept_id?: string
          dept_in_ativo?: boolean | null
          dept_nm_departamento: string
          dept_usuario_responsavel?: string | null
          organization_id: string
          parent_id?: string | null
          updated_at?: string | null
        }
        Update: {
          dept_cd_departamento?: string | null
          dept_ds_departamento?: string | null
          dept_dt_cadastro?: string | null
          dept_id?: string
          dept_in_ativo?: boolean | null
          dept_nm_departamento?: string
          dept_usuario_responsavel?: string | null
          organization_id?: string
          parent_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "departments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "departments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "departments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["dept_id"]
          },
        ]
      }
      digital_certificates: {
        Row: {
          created_at: string
          created_by: string | null
          emissor: string | null
          fingerprint: string | null
          id: string
          organization_id: string
          owner_type: string
          pfx_enc: string
          senha_enc: string
          serial_number: string | null
          status: string
          titular_documento: string | null
          titular_nome: string
          updated_at: string
          user_id: string | null
          valido_ate: string
          valido_de: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          emissor?: string | null
          fingerprint?: string | null
          id?: string
          organization_id: string
          owner_type: string
          pfx_enc: string
          senha_enc: string
          serial_number?: string | null
          status?: string
          titular_documento?: string | null
          titular_nome: string
          updated_at?: string
          user_id?: string | null
          valido_ate: string
          valido_de?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          emissor?: string | null
          fingerprint?: string | null
          id?: string
          organization_id?: string
          owner_type?: string
          pfx_enc?: string
          senha_enc?: string
          serial_number?: string | null
          status?: string
          titular_documento?: string | null
          titular_nome?: string
          updated_at?: string
          user_id?: string | null
          valido_ate?: string
          valido_de?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "digital_certificates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "digital_certificates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      documento_aprovacao: {
        Row: {
          aprovador_id: string | null
          comentario: string | null
          created_at: string
          decidido_em: string | null
          documento_id: string
          etapa_id: string | null
          fluxo_id: string | null
          id: string
          nome_etapa: string
          ordem: number
          organization_id: string
          perfil_responsavel_id: string | null
          status: Database["public"]["Enums"]["status_etapa_aprovacao"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aprovador_id?: string | null
          comentario?: string | null
          created_at?: string
          decidido_em?: string | null
          documento_id: string
          etapa_id?: string | null
          fluxo_id?: string | null
          id?: string
          nome_etapa: string
          ordem: number
          organization_id: string
          perfil_responsavel_id?: string | null
          status?: Database["public"]["Enums"]["status_etapa_aprovacao"]
          updated_at?: string
        }
        Update: {
          aprovador_id?: string | null
          comentario?: string | null
          created_at?: string
          decidido_em?: string | null
          documento_id?: string
          etapa_id?: string | null
          fluxo_id?: string | null
          id?: string
          nome_etapa?: string
          ordem?: number
          organization_id?: string
          perfil_responsavel_id?: string | null
          status?: Database["public"]["Enums"]["status_etapa_aprovacao"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "documento_aprovacao_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "ged_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documento_aprovacao_etapa_id_fkey"
            columns: ["etapa_id"]
            isOneToOne: false
            referencedRelation: "fluxo_aprovacao_etapa"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documento_aprovacao_fluxo_id_fkey"
            columns: ["fluxo_id"]
            isOneToOne: false
            referencedRelation: "fluxo_aprovacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documento_aprovacao_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "documento_aprovacao_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documento_aprovacao_perfil_responsavel_id_fkey"
            columns: ["perfil_responsavel_id"]
            isOneToOne: false
            referencedRelation: "perfil"
            referencedColumns: ["perfil_id"]
          },
        ]
      }
      documento_assinatura: {
        Row: {
          assinado_em: string | null
          assinante_id: string | null
          assinatura_obrigatoria: boolean
          certificado_info: Json | null
          created_at: string
          documento_id: string
          hash_evidencia: string | null
          id: string
          ordem: number
          organization_id: string
          perfil_assinante_id: string | null
          status: Database["public"]["Enums"]["status_assinatura"]
          tipo_assinatura: Database["public"]["Enums"]["tipo_assinatura"]
          updated_at: string
          versao_id: string | null
        }
        ComputedFields: never
        Insert: {
          assinado_em?: string | null
          assinante_id?: string | null
          assinatura_obrigatoria?: boolean
          certificado_info?: Json | null
          created_at?: string
          documento_id: string
          hash_evidencia?: string | null
          id?: string
          ordem: number
          organization_id: string
          perfil_assinante_id?: string | null
          status?: Database["public"]["Enums"]["status_assinatura"]
          tipo_assinatura?: Database["public"]["Enums"]["tipo_assinatura"]
          updated_at?: string
          versao_id?: string | null
        }
        Update: {
          assinado_em?: string | null
          assinante_id?: string | null
          assinatura_obrigatoria?: boolean
          certificado_info?: Json | null
          created_at?: string
          documento_id?: string
          hash_evidencia?: string | null
          id?: string
          ordem?: number
          organization_id?: string
          perfil_assinante_id?: string | null
          status?: Database["public"]["Enums"]["status_assinatura"]
          tipo_assinatura?: Database["public"]["Enums"]["tipo_assinatura"]
          updated_at?: string
          versao_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documento_assinatura_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "ged_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documento_assinatura_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "documento_assinatura_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documento_assinatura_perfil_assinante_id_fkey"
            columns: ["perfil_assinante_id"]
            isOneToOne: false
            referencedRelation: "perfil"
            referencedColumns: ["perfil_id"]
          },
          {
            foreignKeyName: "documento_assinatura_versao_id_fkey"
            columns: ["versao_id"]
            isOneToOne: false
            referencedRelation: "ged_document_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      documento_ocr: {
        Row: {
          created_at: string
          data_processamento: string | null
          documento_id: string
          erro_processamento: string | null
          idioma: string
          metadata: NonNullable<Json>
          ocr_id: string
          organization_id: string
          status: Database["public"]["Enums"]["ocr_status"]
          tempo_processamento_ms: number | null
          tentativas: number
          texto_extraido: string | null
          texto_normalizado: string | null
          texto_original: string | null
          texto_tsv: unknown
          total_paginas: number | null
          updated_at: string
          versao_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_processamento?: string | null
          documento_id: string
          erro_processamento?: string | null
          idioma?: string
          metadata?: NonNullable<Json>
          ocr_id?: string
          organization_id: string
          status?: Database["public"]["Enums"]["ocr_status"]
          tempo_processamento_ms?: number | null
          tentativas?: number
          texto_extraido?: string | null
          texto_normalizado?: string | null
          texto_original?: string | null
          texto_tsv?: never
          total_paginas?: number | null
          updated_at?: string
          versao_id?: string | null
        }
        Update: {
          created_at?: string
          data_processamento?: string | null
          documento_id?: string
          erro_processamento?: string | null
          idioma?: string
          metadata?: NonNullable<Json>
          ocr_id?: string
          organization_id?: string
          status?: Database["public"]["Enums"]["ocr_status"]
          tempo_processamento_ms?: number | null
          tentativas?: number
          texto_extraido?: string | null
          texto_normalizado?: string | null
          texto_original?: string | null
          texto_tsv?: never
          total_paginas?: number | null
          updated_at?: string
          versao_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documento_ocr_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "ged_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documento_ocr_versao_id_fkey"
            columns: ["versao_id"]
            isOneToOne: false
            referencedRelation: "ged_document_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      documento_ocr_auditoria: {
        Row: {
          acao: Database["public"]["Enums"]["ocr_audit_action"]
          created_at: string
          documento_id: string | null
          id: string
          organization_id: string
          payload: NonNullable<Json>
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: Database["public"]["Enums"]["ocr_audit_action"]
          created_at?: string
          documento_id?: string | null
          id?: string
          organization_id: string
          payload?: NonNullable<Json>
          user_id?: string | null
        }
        Update: {
          acao?: Database["public"]["Enums"]["ocr_audit_action"]
          created_at?: string
          documento_id?: string | null
          id?: string
          organization_id?: string
          payload?: NonNullable<Json>
          user_id?: string | null
        }
        Relationships: []
      }
      documento_ocr_fila: {
        Row: {
          agendado_para: string
          created_at: string
          documento_id: string
          finalizado_em: string | null
          id: string
          iniciado_em: string | null
          organization_id: string
          prioridade: number
          status: Database["public"]["Enums"]["ocr_status"]
          tentativas: number
          ultimo_erro: string | null
          updated_at: string
          versao_id: string | null
          worker_id: string | null
        }
        ComputedFields: never
        Insert: {
          agendado_para?: string
          created_at?: string
          documento_id: string
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string | null
          organization_id: string
          prioridade?: number
          status?: Database["public"]["Enums"]["ocr_status"]
          tentativas?: number
          ultimo_erro?: string | null
          updated_at?: string
          versao_id?: string | null
          worker_id?: string | null
        }
        Update: {
          agendado_para?: string
          created_at?: string
          documento_id?: string
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string | null
          organization_id?: string
          prioridade?: number
          status?: Database["public"]["Enums"]["ocr_status"]
          tentativas?: number
          ultimo_erro?: string | null
          updated_at?: string
          versao_id?: string | null
          worker_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documento_ocr_fila_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "ged_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documento_ocr_fila_versao_id_fkey"
            columns: ["versao_id"]
            isOneToOne: false
            referencedRelation: "ged_document_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      documento_ocr_pagina: {
        Row: {
          created_at: string
          documento_id: string
          numero_pagina: number
          ocr_id: string
          ocr_pagina_id: string
          organization_id: string
          texto_normalizado: string | null
          texto_original: string | null
          texto_pagina: string | null
          texto_tsv: unknown
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          documento_id: string
          numero_pagina: number
          ocr_id: string
          ocr_pagina_id?: string
          organization_id: string
          texto_normalizado?: string | null
          texto_original?: string | null
          texto_pagina?: string | null
          texto_tsv?: never
        }
        Update: {
          created_at?: string
          documento_id?: string
          numero_pagina?: number
          ocr_id?: string
          ocr_pagina_id?: string
          organization_id?: string
          texto_normalizado?: string | null
          texto_original?: string | null
          texto_pagina?: string | null
          texto_tsv?: never
        }
        Relationships: [
          {
            foreignKeyName: "documento_ocr_pagina_ocr_id_fkey"
            columns: ["ocr_id"]
            isOneToOne: false
            referencedRelation: "documento_ocr"
            referencedColumns: ["ocr_id"]
          },
        ]
      }
      documento_usuario_autorizado: {
        Row: {
          created_at: string | null
          documento_id: string | null
          id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          documento_id?: string | null
          id?: string
          usuario_id?: string | null
        }
        Update: {
          created_at?: string | null
          documento_id?: string | null
          id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documento_usuario_autorizado_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "ged_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_documents: {
        Row: {
          created_at: string
          description: string | null
          document_date: string | null
          document_type: string
          employee_id: string
          file_name: string
          file_size: number | null
          file_url: string
          id: string
          organization_id: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          document_date?: string | null
          document_type?: string
          employee_id: string
          file_name: string
          file_size?: number | null
          file_url: string
          id?: string
          organization_id: string
          uploaded_by: string
        }
        Update: {
          created_at?: string
          description?: string | null
          document_date?: string | null
          document_type?: string
          employee_id?: string
          file_name?: string
          file_size?: number | null
          file_url?: string
          id?: string
          organization_id?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "employee_documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      fluxo_aprovacao: {
        Row: {
          ativo: boolean
          created_at: string
          created_by: string | null
          descricao: string | null
          id: string
          nome: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          nome: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          nome?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fluxo_aprovacao_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "fluxo_aprovacao_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      fluxo_aprovacao_etapa: {
        Row: {
          aprovacao_obrigatoria: boolean
          created_at: string
          fluxo_id: string
          id: string
          nome_etapa: string
          ordem: number
          perfil_responsavel_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aprovacao_obrigatoria?: boolean
          created_at?: string
          fluxo_id: string
          id?: string
          nome_etapa: string
          ordem: number
          perfil_responsavel_id?: string | null
          updated_at?: string
        }
        Update: {
          aprovacao_obrigatoria?: boolean
          created_at?: string
          fluxo_id?: string
          id?: string
          nome_etapa?: string
          ordem?: number
          perfil_responsavel_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fluxo_aprovacao_etapa_fluxo_id_fkey"
            columns: ["fluxo_id"]
            isOneToOne: false
            referencedRelation: "fluxo_aprovacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fluxo_aprovacao_etapa_perfil_responsavel_id_fkey"
            columns: ["perfil_responsavel_id"]
            isOneToOne: false
            referencedRelation: "perfil"
            referencedColumns: ["perfil_id"]
          },
        ]
      }
      fluxo_assinatura: {
        Row: {
          assinatura_obrigatoria: boolean
          created_at: string
          id: string
          ordem: number
          perfil_assinante_id: string | null
          tipo_assinatura: Database["public"]["Enums"]["tipo_assinatura"]
          tipo_documento_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assinatura_obrigatoria?: boolean
          created_at?: string
          id?: string
          ordem: number
          perfil_assinante_id?: string | null
          tipo_assinatura?: Database["public"]["Enums"]["tipo_assinatura"]
          tipo_documento_id: string
          updated_at?: string
        }
        Update: {
          assinatura_obrigatoria?: boolean
          created_at?: string
          id?: string
          ordem?: number
          perfil_assinante_id?: string | null
          tipo_assinatura?: Database["public"]["Enums"]["tipo_assinatura"]
          tipo_documento_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fluxo_assinatura_perfil_assinante_id_fkey"
            columns: ["perfil_assinante_id"]
            isOneToOne: false
            referencedRelation: "perfil"
            referencedColumns: ["perfil_id"]
          },
          {
            foreignKeyName: "fluxo_assinatura_tipo_documento_id_fkey"
            columns: ["tipo_documento_id"]
            isOneToOne: false
            referencedRelation: "ged_document_types"
            referencedColumns: ["id"]
          },
        ]
      }
      folder_authorized_users: {
        Row: {
          created_at: string | null
          id: string
          past_id: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          past_id?: string | null
          usuario_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          past_id?: string | null
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "folder_authorized_users_past_id_fkey"
            columns: ["past_id"]
            isOneToOne: false
            referencedRelation: "folders"
            referencedColumns: ["past_id"]
          },
        ]
      }
      folder_document_types: {
        Row: {
          created_at: string | null
          id: string
          past_id: string | null
          tipo_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          past_id?: string | null
          tipo_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          past_id?: string | null
          tipo_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "folder_document_types_past_id_fkey"
            columns: ["past_id"]
            isOneToOne: false
            referencedRelation: "folders"
            referencedColumns: ["past_id"]
          },
          {
            foreignKeyName: "folder_document_types_tipo_id_fkey"
            columns: ["tipo_id"]
            isOneToOne: false
            referencedRelation: "ged_document_types"
            referencedColumns: ["id"]
          },
        ]
      }
      folders: {
        Row: {
          organization_id: string
          past_cd_pasta: string | null
          past_ds_pasta: string | null
          past_dt_cadastro: string | null
          past_id: string
          past_id_pai: string | null
          past_in_ativa: boolean | null
          past_in_permite_subpastas: boolean | null
          past_in_restrita: boolean | null
          past_nm_pasta: string
          past_usuario_responsavel: string | null
          set_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          organization_id: string
          past_cd_pasta?: string | null
          past_ds_pasta?: string | null
          past_dt_cadastro?: string | null
          past_id?: string
          past_id_pai?: string | null
          past_in_ativa?: boolean | null
          past_in_permite_subpastas?: boolean | null
          past_in_restrita?: boolean | null
          past_nm_pasta: string
          past_usuario_responsavel?: string | null
          set_id?: string | null
          updated_at?: string | null
        }
        Update: {
          organization_id?: string
          past_cd_pasta?: string | null
          past_ds_pasta?: string | null
          past_dt_cadastro?: string | null
          past_id?: string
          past_id_pai?: string | null
          past_in_ativa?: boolean | null
          past_in_permite_subpastas?: boolean | null
          past_in_restrita?: boolean | null
          past_nm_pasta?: string
          past_usuario_responsavel?: string | null
          set_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "folders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "folders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "folders_parent_id_fkey"
            columns: ["past_id_pai"]
            isOneToOne: false
            referencedRelation: "folders"
            referencedColumns: ["past_id"]
          },
          {
            foreignKeyName: "folders_sector_id_fkey"
            columns: ["set_id"]
            isOneToOne: false
            referencedRelation: "sectors"
            referencedColumns: ["set_id"]
          },
        ]
      }
      ged_audit_log: {
        Row: {
          action: string
          created_at: string | null
          details: Json | null
          document_id: string | null
          id: string
          ip_address: string | null
          organization_id: string | null
          user_id: string | null
          version_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string | null
          details?: Json | null
          document_id?: string | null
          id?: string
          ip_address?: string | null
          organization_id?: string | null
          user_id?: string | null
          version_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          details?: Json | null
          document_id?: string | null
          id?: string
          ip_address?: string | null
          organization_id?: string | null
          user_id?: string | null
          version_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ged_audit_log_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "ged_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ged_audit_log_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "ged_audit_log_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ged_audit_log_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "ged_document_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      ged_document_custom_field_values: {
        Row: {
          created_at: string | null
          custom_field_id: string
          document_id: string
          id: string
          updated_at: string | null
          value: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          custom_field_id: string
          document_id: string
          id?: string
          updated_at?: string | null
          value?: string | null
        }
        Update: {
          created_at?: string | null
          custom_field_id?: string
          document_id?: string
          id?: string
          updated_at?: string | null
          value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ged_document_custom_field_values_custom_field_id_fkey"
            columns: ["custom_field_id"]
            isOneToOne: false
            referencedRelation: "custom_fields"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ged_document_custom_field_values_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "ged_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      ged_document_shares: {
        Row: {
          created_at: string
          created_by: string
          document_id: string
          download_count: number
          expires_at: string | null
          id: string
          max_downloads: number | null
          organization_id: string
          password_hash: string | null
          revoked: boolean
          token: string
          version_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          document_id: string
          download_count?: number
          expires_at?: string | null
          id?: string
          max_downloads?: number | null
          organization_id: string
          password_hash?: string | null
          revoked?: boolean
          token: string
          version_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          document_id?: string
          download_count?: number
          expires_at?: string | null
          id?: string
          max_downloads?: number | null
          organization_id?: string
          password_hash?: string | null
          revoked?: boolean
          token?: string
          version_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ged_document_shares_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "ged_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ged_document_shares_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "ged_document_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      ged_document_type_custom_fields: {
        Row: {
          created_at: string | null
          custom_field_id: string
          document_type_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          custom_field_id: string
          document_type_id: string
          id?: string
        }
        Update: {
          created_at?: string | null
          custom_field_id?: string
          document_type_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ged_document_type_custom_fields_custom_field_id_fkey"
            columns: ["custom_field_id"]
            isOneToOne: false
            referencedRelation: "custom_fields"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ged_document_type_custom_fields_document_type_id_fkey"
            columns: ["document_type_id"]
            isOneToOne: false
            referencedRelation: "ged_document_types"
            referencedColumns: ["id"]
          },
        ]
      }
      ged_document_types: {
        Row: {
          ativo: boolean
          created_at: string
          created_by: string | null
          description: string | null
          dias_retencao: number | null
          fluxo_aprovacao_id: string | null
          id: string
          initials: string
          name: string
          nivel_sigilo_padrao: string | null
          ocr_obrigatorio: boolean
          organization_id: string
          pdfa_obrigatorio: boolean
          politica_assinatura_id: string | null
          requires_creation_date: boolean | null
          requires_expiration_date: boolean | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          description?: string | null
          dias_retencao?: number | null
          fluxo_aprovacao_id?: string | null
          id?: string
          initials: string
          name: string
          nivel_sigilo_padrao?: string | null
          ocr_obrigatorio?: boolean
          organization_id: string
          pdfa_obrigatorio?: boolean
          politica_assinatura_id?: string | null
          requires_creation_date?: boolean | null
          requires_expiration_date?: boolean | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          description?: string | null
          dias_retencao?: number | null
          fluxo_aprovacao_id?: string | null
          id?: string
          initials?: string
          name?: string
          nivel_sigilo_padrao?: string | null
          ocr_obrigatorio?: boolean
          organization_id?: string
          pdfa_obrigatorio?: boolean
          politica_assinatura_id?: string | null
          requires_creation_date?: boolean | null
          requires_expiration_date?: boolean | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ged_document_types_fluxo_aprovacao_id_fkey"
            columns: ["fluxo_aprovacao_id"]
            isOneToOne: false
            referencedRelation: "fluxo_aprovacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ged_document_types_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "ged_document_types_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ged_document_types_politica_assinatura_id_fkey"
            columns: ["politica_assinatura_id"]
            isOneToOne: false
            referencedRelation: "politica_assinatura"
            referencedColumns: ["id"]
          },
        ]
      }
      ged_document_versions: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          based_on_version_id: string | null
          change_description: string | null
          checksum: string | null
          created_at: string | null
          created_by: string | null
          document_id: string
          file_name: string
          file_path: string
          file_size: number | null
          id: string
          is_restoration: boolean
          mime_type: string | null
          organization_id: string | null
          status: string
          title: string | null
          version_label: string
          version_major: number
          version_minor: number
          version_number: number
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          based_on_version_id?: string | null
          change_description?: string | null
          checksum?: string | null
          created_at?: string | null
          created_by?: string | null
          document_id: string
          file_name: string
          file_path: string
          file_size?: number | null
          id?: string
          is_restoration?: boolean
          mime_type?: string | null
          organization_id?: string | null
          status?: string
          title?: string | null
          version_label?: string
          version_major?: number
          version_minor?: number
          version_number: number
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          based_on_version_id?: string | null
          change_description?: string | null
          checksum?: string | null
          created_at?: string | null
          created_by?: string | null
          document_id?: string
          file_name?: string
          file_path?: string
          file_size?: number | null
          id?: string
          is_restoration?: boolean
          mime_type?: string | null
          organization_id?: string | null
          status?: string
          title?: string | null
          version_label?: string
          version_major?: number
          version_minor?: number
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "ged_document_versions_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "ged_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      ged_documents: {
        Row: {
          created_at: string | null
          created_by: string | null
          current_version_id: string | null
          deleted_at: string | null
          description: string | null
          document_creation_date: string | null
          document_type: string | null
          document_type_id: string | null
          expiration_date: string | null
          folder_id: string | null
          id: string
          is_favorite: boolean | null
          keywords: string[] | null
          latest_version_at: string | null
          latest_version_number: string | null
          organization_id: string
          owner_id: string | null
          page_count: number | null
          past_id: string | null
          sigilo: Database["public"]["Enums"]["sigilo_nivel"] | null
          status: string | null
          tags: string[] | null
          taxonomy: string | null
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          current_version_id?: string | null
          deleted_at?: string | null
          description?: string | null
          document_creation_date?: string | null
          document_type?: string | null
          document_type_id?: string | null
          expiration_date?: string | null
          folder_id?: string | null
          id?: string
          is_favorite?: boolean | null
          keywords?: string[] | null
          latest_version_at?: string | null
          latest_version_number?: string | null
          organization_id: string
          owner_id?: string | null
          page_count?: number | null
          past_id?: string | null
          sigilo?: Database["public"]["Enums"]["sigilo_nivel"] | null
          status?: string | null
          tags?: string[] | null
          taxonomy?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          current_version_id?: string | null
          deleted_at?: string | null
          description?: string | null
          document_creation_date?: string | null
          document_type?: string | null
          document_type_id?: string | null
          expiration_date?: string | null
          folder_id?: string | null
          id?: string
          is_favorite?: boolean | null
          keywords?: string[] | null
          latest_version_at?: string | null
          latest_version_number?: string | null
          organization_id?: string
          owner_id?: string | null
          page_count?: number | null
          past_id?: string | null
          sigilo?: Database["public"]["Enums"]["sigilo_nivel"] | null
          status?: string | null
          tags?: string[] | null
          taxonomy?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ged_documents_document_type_id_fkey"
            columns: ["document_type_id"]
            isOneToOne: false
            referencedRelation: "ged_document_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ged_documents_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "folders"
            referencedColumns: ["past_id"]
          },
          {
            foreignKeyName: "ged_documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "ged_documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ged_documents_past_id_fkey"
            columns: ["past_id"]
            isOneToOne: false
            referencedRelation: "folders"
            referencedColumns: ["past_id"]
          },
        ]
      }
      ged_hierarchy_audit: {
        Row: {
          acao: string
          created_at: string | null
          detalhes: Json | null
          entidade_id: string | null
          entidade_tipo: string | null
          id: string
          organization_id: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          created_at?: string | null
          detalhes?: Json | null
          entidade_id?: string | null
          entidade_tipo?: string | null
          id?: string
          organization_id?: string | null
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          created_at?: string | null
          detalhes?: Json | null
          entidade_id?: string | null
          entidade_tipo?: string | null
          id?: string
          organization_id?: string | null
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ged_hierarchy_audit_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "ged_hierarchy_audit_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      ged_user_favorites: {
        Row: {
          created_at: string | null
          document_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          document_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          document_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ged_user_favorites_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "ged_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      google_oauth_states: {
        Row: {
          created_at: string
          expires_at: string
          organization_id: string
          redirect_path: string | null
          state: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          organization_id: string
          redirect_path?: string | null
          state: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          organization_id?: string
          redirect_path?: string | null
          state?: string
          user_id?: string
        }
        Relationships: []
      }
      list_items: {
        Row: {
          created_at: string
          id: string
          list_id: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          list_id: string
          value: string
        }
        Update: {
          created_at?: string
          id?: string
          list_id?: string
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "list_items_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "lists"
            referencedColumns: ["id"]
          },
        ]
      }
      lists: {
        Row: {
          created_at: string
          id: string
          name: string
          organization_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          organization_id?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          organization_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lists_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "lists_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_api_keys: {
        Row: {
          created_at: string
          created_by: string
          id: string
          is_active: boolean
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          name: string
          organization_id: string
          revoked_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          is_active?: boolean
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          name?: string
          organization_id: string
          revoked_at?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          is_active?: boolean
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          name?: string
          organization_id?: string
          revoked_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_api_keys_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "organization_api_keys_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_api_usage_log: {
        Row: {
          api_key_id: string | null
          created_at: string
          endpoint: string
          error_message: string | null
          id: string
          ip_address: string | null
          method: string
          organization_id: string
          status_code: number
          success: boolean
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          api_key_id?: string | null
          created_at?: string
          endpoint: string
          error_message?: string | null
          id?: string
          ip_address?: string | null
          method: string
          organization_id: string
          status_code: number
          success?: boolean
          user_agent?: string | null
        }
        Update: {
          api_key_id?: string | null
          created_at?: string
          endpoint?: string
          error_message?: string | null
          id?: string
          ip_address?: string | null
          method?: string
          organization_id?: string
          status_code?: number
          success?: boolean
          user_agent?: string | null
        }
        Relationships: []
      }
      organization_cnpjs: {
        Row: {
          cnpj: string
          company_name: string
          created_at: string
          id: string
          is_active: boolean
          is_main: boolean
          logo_url: string | null
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cnpj: string
          company_name: string
          created_at?: string
          id?: string
          is_active?: boolean
          is_main?: boolean
          logo_url?: string | null
          organization_id: string
          updated_at?: string
        }
        Update: {
          cnpj?: string
          company_name?: string
          created_at?: string
          id?: string
          is_active?: boolean
          is_main?: boolean
          logo_url?: string | null
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_cnpjs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "organization_cnpjs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_google_drive_connections: {
        Row: {
          access_token_enc: string | null
          connected_by: string | null
          created_at: string
          google_display_name: string | null
          google_email: string
          google_photo_url: string | null
          last_error: string | null
          last_used_at: string | null
          organization_id: string
          refresh_token_enc: string | null
          scope: string
          status: string
          token_expires_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token_enc?: string | null
          connected_by?: string | null
          created_at?: string
          google_display_name?: string | null
          google_email: string
          google_photo_url?: string | null
          last_error?: string | null
          last_used_at?: string | null
          organization_id: string
          refresh_token_enc?: string | null
          scope: string
          status?: string
          token_expires_at: string
          updated_at?: string
        }
        Update: {
          access_token_enc?: string | null
          connected_by?: string | null
          created_at?: string
          google_display_name?: string | null
          google_email?: string
          google_photo_url?: string | null
          last_error?: string | null
          last_used_at?: string | null
          organization_id?: string
          refresh_token_enc?: string | null
          scope?: string
          status?: string
          token_expires_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_google_drive_connections_connected_by_fkey"
            columns: ["connected_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_google_drive_connections_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "organization_google_drive_connections_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_integrations: {
        Row: {
          created_at: string
          credentials_enc: string | null
          id: string
          is_active: boolean
          organization_id: string
          provider: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credentials_enc?: string | null
          id?: string
          is_active?: boolean
          organization_id: string
          provider: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          credentials_enc?: string | null
          id?: string
          is_active?: boolean
          organization_id?: string
          provider?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_integrations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "organization_integrations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          address: string | null
          address_complement: string | null
          address_number: string | null
          city: string | null
          cnpj: string | null
          contracted_pages: number | null
          contracted_storage_gb: number | null
          created_at: string
          email: string | null
          id: string
          is_plan_managed: boolean | null
          logo_url: string | null
          max_users: number | null
          name: string
          neighborhood: string | null
          phone: string | null
          plan: string | null
          slug: string
          state: string | null
          status: Database["public"]["Enums"]["org_status"]
          terms_accepted_at: string | null
          terms_accepted_version: string | null
          theme_mode: string | null
          theme_palette: string | null
          updated_at: string
          zip_code: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          address_complement?: string | null
          address_number?: string | null
          city?: string | null
          cnpj?: string | null
          contracted_pages?: number | null
          contracted_storage_gb?: number | null
          created_at?: string
          email?: string | null
          id?: string
          is_plan_managed?: boolean | null
          logo_url?: string | null
          max_users?: number | null
          name: string
          neighborhood?: string | null
          phone?: string | null
          plan?: string | null
          slug: string
          state?: string | null
          status?: Database["public"]["Enums"]["org_status"]
          terms_accepted_at?: string | null
          terms_accepted_version?: string | null
          theme_mode?: string | null
          theme_palette?: string | null
          updated_at?: string
          zip_code?: string | null
        }
        Update: {
          address?: string | null
          address_complement?: string | null
          address_number?: string | null
          city?: string | null
          cnpj?: string | null
          contracted_pages?: number | null
          contracted_storage_gb?: number | null
          created_at?: string
          email?: string | null
          id?: string
          is_plan_managed?: boolean | null
          logo_url?: string | null
          max_users?: number | null
          name?: string
          neighborhood?: string | null
          phone?: string | null
          plan?: string | null
          slug?: string
          state?: string | null
          status?: Database["public"]["Enums"]["org_status"]
          terms_accepted_at?: string | null
          terms_accepted_version?: string | null
          theme_mode?: string | null
          theme_palette?: string | null
          updated_at?: string
          zip_code?: string | null
        }
        Relationships: []
      }
      password_history: {
        Row: {
          created_at: string | null
          id: string
          password_hash: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          password_hash: string
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          password_hash?: string
          user_id?: string | null
        }
        Relationships: []
      }
      perfil: {
        Row: {
          ativo: boolean | null
          created_at: string | null
          niveis_sigilo_permitidos: string[] | null
          organization_id: string | null
          perfil_descricao: string | null
          perfil_id: string
          perfil_nome: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          created_at?: string | null
          niveis_sigilo_permitidos?: string[] | null
          organization_id?: string | null
          perfil_descricao?: string | null
          perfil_id?: string
          perfil_nome: string
        }
        Update: {
          ativo?: boolean | null
          created_at?: string | null
          niveis_sigilo_permitidos?: string[] | null
          organization_id?: string | null
          perfil_descricao?: string | null
          perfil_id?: string
          perfil_nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "perfil_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "perfil_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      perfil_escopo: {
        Row: {
          created_at: string | null
          id: string
          organization_id: string
          perfil_id: string
          referencia_id: string
          tipo_escopo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          organization_id: string
          perfil_id: string
          referencia_id: string
          tipo_escopo: string
        }
        Update: {
          created_at?: string | null
          id?: string
          organization_id?: string
          perfil_id?: string
          referencia_id?: string
          tipo_escopo?: string
        }
        Relationships: [
          {
            foreignKeyName: "perfil_escopo_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "perfil_escopo_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "perfil_escopo_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfil"
            referencedColumns: ["perfil_id"]
          },
        ]
      }
      perfil_permissao: {
        Row: {
          perfil_id: string
          perm_id: string
        }
        ComputedFields: never
        Insert: {
          perfil_id: string
          perm_id: string
        }
        Update: {
          perfil_id?: string
          perm_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "perfil_permissao_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfil"
            referencedColumns: ["perfil_id"]
          },
          {
            foreignKeyName: "perfil_permissao_perm_id_fkey"
            columns: ["perm_id"]
            isOneToOne: false
            referencedRelation: "permissao"
            referencedColumns: ["perm_id"]
          },
        ]
      }
      permissao: {
        Row: {
          created_at: string | null
          perm_codigo: string
          perm_descricao: string | null
          perm_id: string
          perm_nome: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          perm_codigo: string
          perm_descricao?: string | null
          perm_id?: string
          perm_nome: string
        }
        Update: {
          created_at?: string | null
          perm_codigo?: string
          perm_descricao?: string | null
          perm_id?: string
          perm_nome?: string
        }
        Relationships: []
      }
      plans: {
        Row: {
          created_at: string | null
          description: string | null
          display_order: number | null
          features: Json | null
          id: string
          is_active: boolean | null
          is_highlighted: boolean | null
          max_pages: number | null
          max_storage_gb: number | null
          max_users: number | null
          name: string
          price_monthly: number | null
          price_yearly: number | null
          slug: string
          stripe_price_id_monthly: string | null
          stripe_price_id_yearly: string | null
          stripe_product_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          features?: Json | null
          id?: string
          is_active?: boolean | null
          is_highlighted?: boolean | null
          max_pages?: number | null
          max_storage_gb?: number | null
          max_users?: number | null
          name: string
          price_monthly?: number | null
          price_yearly?: number | null
          slug: string
          stripe_price_id_monthly?: string | null
          stripe_price_id_yearly?: string | null
          stripe_product_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          features?: Json | null
          id?: string
          is_active?: boolean | null
          is_highlighted?: boolean | null
          max_pages?: number | null
          max_storage_gb?: number | null
          max_users?: number | null
          name?: string
          price_monthly?: number | null
          price_yearly?: number | null
          slug?: string
          stripe_price_id_monthly?: string | null
          stripe_price_id_yearly?: string | null
          stripe_product_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      politica_assinatura: {
        Row: {
          assinatura_obrigatoria: boolean
          ativo: boolean
          carimbo_tempo: boolean
          certificado_obrigatorio: boolean
          created_at: string
          created_by: string | null
          descricao: string | null
          id: string
          nome: string
          ordem_assinatura: boolean
          organization_id: string
          permite_coassinatura: boolean
          quantidade_minima_assinaturas: number
          tipo_assinatura: Database["public"]["Enums"]["tipo_assinatura"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assinatura_obrigatoria?: boolean
          ativo?: boolean
          carimbo_tempo?: boolean
          certificado_obrigatorio?: boolean
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          nome: string
          ordem_assinatura?: boolean
          organization_id: string
          permite_coassinatura?: boolean
          quantidade_minima_assinaturas?: number
          tipo_assinatura?: Database["public"]["Enums"]["tipo_assinatura"]
          updated_at?: string
        }
        Update: {
          assinatura_obrigatoria?: boolean
          ativo?: boolean
          carimbo_tempo?: boolean
          certificado_obrigatorio?: boolean
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          nome?: string
          ordem_assinatura?: boolean
          organization_id?: string
          permite_coassinatura?: boolean
          quantidade_minima_assinaturas?: number
          tipo_assinatura?: Database["public"]["Enums"]["tipo_assinatura"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "politica_assinatura_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "politica_assinatura_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          created_by: string | null
          department_id: string | null
          email: string | null
          full_name: string | null
          hourly_rate: number | null
          id: string
          is_active: boolean | null
          must_reset_password: boolean | null
          organization_id: string | null
          password_updated_at: string | null
          phone: string | null
          theme_mode: string | null
          theme_palette: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          email?: string | null
          full_name?: string | null
          hourly_rate?: number | null
          id: string
          is_active?: boolean | null
          must_reset_password?: boolean | null
          organization_id?: string | null
          password_updated_at?: string | null
          phone?: string | null
          theme_mode?: string | null
          theme_palette?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          email?: string | null
          full_name?: string | null
          hourly_rate?: number | null
          id?: string
          is_active?: boolean | null
          must_reset_password?: boolean | null
          organization_id?: string | null
          password_updated_at?: string | null
          phone?: string | null
          theme_mode?: string | null
          theme_palette?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["dept_id"]
          },
          {
            foreignKeyName: "profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      sectors: {
        Row: {
          dept_id: string
          organization_id: string
          set_cd_setor: string | null
          set_ds_setor: string | null
          set_dt_cadastro: string | null
          set_id: string
          set_in_ativo: boolean | null
          set_nm_setor: string
          set_usuario_responsavel: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          dept_id: string
          organization_id: string
          set_cd_setor?: string | null
          set_ds_setor?: string | null
          set_dt_cadastro?: string | null
          set_id?: string
          set_in_ativo?: boolean | null
          set_nm_setor: string
          set_usuario_responsavel?: string | null
          updated_at?: string | null
        }
        Update: {
          dept_id?: string
          organization_id?: string
          set_cd_setor?: string | null
          set_ds_setor?: string | null
          set_dt_cadastro?: string | null
          set_id?: string
          set_in_ativo?: boolean | null
          set_nm_setor?: string
          set_usuario_responsavel?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sectors_department_id_fkey"
            columns: ["dept_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["dept_id"]
          },
          {
            foreignKeyName: "sectors_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "sectors_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      stripe_config: {
        Row: {
          created_at: string | null
          current_period_end: string | null
          id: string
          organization_id: string
          pause_collection_behavior: string | null
          pause_collection_resumes_at: string | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          subscription_status: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          current_period_end?: string | null
          id?: string
          organization_id: string
          pause_collection_behavior?: string | null
          pause_collection_resumes_at?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          subscription_status?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          current_period_end?: string | null
          id?: string
          organization_id?: string
          pause_collection_behavior?: string | null
          pause_collection_resumes_at?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          subscription_status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stripe_config_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "stripe_config_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_cancellations: {
        Row: {
          canceled_at: string | null
          created_at: string | null
          feedback: string | null
          id: string
          organization_id: string
          plan_name: string | null
          reason: string
          subscription_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          canceled_at?: string | null
          created_at?: string | null
          feedback?: string | null
          id?: string
          organization_id: string
          plan_name?: string | null
          reason: string
          subscription_id?: string | null
          user_id: string
        }
        Update: {
          canceled_at?: string | null
          created_at?: string | null
          feedback?: string | null
          id?: string
          organization_id?: string
          plan_name?: string | null
          reason?: string
          subscription_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_cancellations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "subscription_cancellations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      support_chat_logs: {
        Row: {
          assistant_response: string | null
          category: string | null
          cnpj_id: string | null
          completion_tokens: number | null
          id: string
          inserted_at: string
          model: string | null
          organization_id: string | null
          prompt_tokens: number | null
          total_tokens: number | null
          user_id: string | null
          user_name: string | null
          user_question: string
          user_role: string | null
        }
        ComputedFields: never
        Insert: {
          assistant_response?: string | null
          category?: string | null
          cnpj_id?: string | null
          completion_tokens?: number | null
          id?: string
          inserted_at?: string
          model?: string | null
          organization_id?: string | null
          prompt_tokens?: number | null
          total_tokens?: number | null
          user_id?: string | null
          user_name?: string | null
          user_question: string
          user_role?: string | null
        }
        Update: {
          assistant_response?: string | null
          category?: string | null
          cnpj_id?: string | null
          completion_tokens?: number | null
          id?: string
          inserted_at?: string
          model?: string | null
          organization_id?: string | null
          prompt_tokens?: number | null
          total_tokens?: number | null
          user_id?: string | null
          user_name?: string | null
          user_question?: string
          user_role?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "support_chat_logs_cnpj_id_fkey"
            columns: ["cnpj_id"]
            isOneToOne: false
            referencedRelation: "organization_cnpjs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_chat_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "support_chat_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      system_audit_log: {
        Row: {
          action: string
          created_at: string | null
          details: Json | null
          entity_id: string | null
          entity_type: string | null
          id: string
          ip_address: string | null
          organization_id: string | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string | null
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip_address?: string | null
          organization_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip_address?: string | null
          organization_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "system_audit_log_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "system_audit_log_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      system_settings: {
        Row: {
          created_at: string | null
          id: string
          key: string
          updated_at: string | null
          value: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          key: string
          updated_at?: string | null
          value?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          key?: string
          updated_at?: string | null
          value?: string | null
        }
        Relationships: []
      }
      user_audit_log: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          id: string
          ip_address: string | null
          metadata: Json | null
          method: string | null
          organization_id: string | null
          performed_by: string | null
          source: string
          target_user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          method?: string | null
          organization_id?: string | null
          performed_by?: string | null
          source: string
          target_user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          method?: string | null
          organization_id?: string | null
          performed_by?: string | null
          source?: string
          target_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_audit_log_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "user_audit_log_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_audit_log_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_audit_log_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_permissions: {
        Row: {
          created_at: string | null
          id: string
          organization_id: string
          permission: Database["public"]["Enums"]["ged_permission"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          organization_id: string
          permission: Database["public"]["Enums"]["ged_permission"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          organization_id?: string
          permission?: Database["public"]["Enums"]["ged_permission"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_permissions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "user_permissions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          organization_id: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          organization_id?: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "user_roles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_scope: {
        Row: {
          created_at: string | null
          escopo_id: string
          herda_permissoes: boolean | null
          id: string
          tipo_escopo: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          escopo_id: string
          herda_permissoes?: boolean | null
          id?: string
          tipo_escopo: string
          usuario_id?: string | null
        }
        Update: {
          created_at?: string | null
          escopo_id?: string
          herda_permissoes?: boolean | null
          id?: string
          tipo_escopo?: string
          usuario_id?: string | null
        }
        Relationships: []
      }
      usuario_escopo: {
        Row: {
          data_cadastro: string | null
          escopo_id: string
          escopo_referencia_id: string
          herda_permissoes: boolean | null
          organization_id: string | null
          tipo_escopo: Database["public"]["Enums"]["tipo_escopo_enum"]
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          data_cadastro?: string | null
          escopo_id?: string
          escopo_referencia_id: string
          herda_permissoes?: boolean | null
          organization_id?: string | null
          tipo_escopo: Database["public"]["Enums"]["tipo_escopo_enum"]
          usuario_id?: string | null
        }
        Update: {
          data_cadastro?: string | null
          escopo_id?: string
          escopo_referencia_id?: string
          herda_permissoes?: boolean | null
          organization_id?: string | null
          tipo_escopo?: Database["public"]["Enums"]["tipo_escopo_enum"]
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "usuario_escopo_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "usuario_escopo_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      usuario_perfil: {
        Row: {
          organization_id: string | null
          perfil_id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          organization_id?: string | null
          perfil_id: string
          usuario_id: string
        }
        Update: {
          organization_id?: string | null
          perfil_id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "usuario_perfil_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_usage"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "usuario_perfil_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usuario_perfil_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfil"
            referencedColumns: ["perfil_id"]
          },
        ]
      }
    }
    Views: {
      organization_usage: {
        Row: {
          contracted_pages: number | null
          contracted_storage_gb: number | null
          organization_id: string | null
          organization_name: string | null
          used_pages: number | null
          used_storage_bytes: number | null
          used_storage_gb: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      _app_enc_key: { Args: Record<PropertyKey, never>; Returns: string }
      _ged_assert_approval_step: {
        Args: { p_etapa_id: string }
        Returns: undefined
      }
      _ged_assert_doc: {
        Args: { p_document_id: string; p_level?: string }
        Returns: undefined
      }
      _ged_assert_signer: {
        Args: { p_assinatura_id: string }
        Returns: undefined
      }
      _ged_is_backend: { Args: Record<PropertyKey, never>; Returns: boolean }
      apply_document_type_policy: {
        Args: { p_document_id: string }
        Returns: Json
      }
      approve_document_version: {
        Args: { p_version_id: string }
        Returns: undefined
      }
      approve_step: {
        Args: { p_comentario?: string; p_etapa_instancia_id: string }
        Returns: undefined
      }
      archive_document: { Args: { p_document_id: string }; Returns: undefined }
      can_org_add_user: { Args: { _org_id: string }; Returns: boolean }
      cancel_document_version: {
        Args: { p_reason?: string; p_version_id: string }
        Returns: undefined
      }
      cert_get_material: {
        Args: { p_id: string }
        Returns: {
          emissor: string
          organization_id: string
          owner_type: string
          pfx_b64: string
          senha: string
          serial_number: string
          titular_documento: string
          titular_nome: string
          user_id: string
          valido_ate: string
        }[]
      }
      cert_list_available: {
        Args: Record<PropertyKey, never>
        Returns: {
          emissor: string
          id: string
          organization_id: string
          owner_type: string
          status: string
          titular_documento: string
          titular_nome: string
          valido_ate: string
          valido_de: string
        }[]
      }
      cert_upsert: {
        Args: {
          p_emissor: string
          p_fingerprint: string
          p_organization_id: string
          p_owner_type: string
          p_pfx_b64: string
          p_senha: string
          p_serial_number: string
          p_titular_documento: string
          p_titular_nome: string
          p_user_id: string
          p_valido_ate: string
          p_valido_de: string
        }
        Returns: string
      }
      check_password_is_not_repeated: {
        Args: { p_new_password: string; p_user_id: string }
        Returns: boolean
      }
      check_user_has_history: { Args: { p_user_id: string }; Returns: boolean }
      check_user_is_admin: { Args: { user_id: string }; Returns: boolean }
      cleanup_api_usage_log: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      create_document_share: {
        Args: {
          p_document_id: string
          p_expires_at?: string
          p_max_downloads?: number
          p_password?: string
        }
        Returns: {
          created_at: string
          created_by: string
          document_id: string
          download_count: number
          expires_at: string | null
          id: string
          max_downloads: number | null
          organization_id: string
          password_hash: string | null
          revoked: boolean
          token: string
          version_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "ged_document_shares"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_document_version: {
        Args: {
          p_based_on?: string
          p_bump_type: string
          p_change_description: string
          p_document_id: string
          p_file_name: string
          p_file_path: string
          p_file_size: number
          p_is_restoration?: boolean
          p_mime_type: string
          p_title?: string
        }
        Returns: {
          approved_at: string | null
          approved_by: string | null
          based_on_version_id: string | null
          change_description: string | null
          checksum: string | null
          created_at: string | null
          created_by: string | null
          document_id: string
          file_name: string
          file_path: string
          file_size: number | null
          id: string
          is_restoration: boolean
          mime_type: string | null
          organization_id: string | null
          status: string
          title: string | null
          version_label: string
          version_major: number
          version_minor: number
          version_number: number
        }
        SetofOptions: {
          from: "*"
          to: "ged_document_versions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      dashboard_indicators: {
        Args: { p_end_date?: string; p_org_id: string; p_start_date?: string }
        Returns: Json
      }
      enqueue_document_ocr: {
        Args: {
          p_documento_id: string
          p_prioridade?: number
          p_versao_id?: string
        }
        Returns: string
      }
      gdrive_get_connection: {
        Args: { p_org_id: string }
        Returns: {
          access_token: string
          google_display_name: string
          google_email: string
          organization_id: string
          refresh_token: string
          scope: string
          status: string
          token_expires_at: string
        }[]
      }
      gdrive_update_access_token: {
        Args: {
          p_access_token: string
          p_org_id: string
          p_token_expires_at: string
        }
        Returns: undefined
      }
      gdrive_upsert_connection: {
        Args: {
          p_access_token: string
          p_connected_by: string
          p_google_display_name: string
          p_google_email: string
          p_google_photo_url: string
          p_org_id: string
          p_refresh_token: string
          p_scope: string
          p_status: string
          p_token_expires_at: string
        }
        Returns: undefined
      }
      ged_document_in_scope: {
        Args: { p_document_id: string }
        Returns: boolean
      }
      ged_my_structure_scopes: {
        Args: Record<PropertyKey, never>
        Returns: {
          herda_permissoes: boolean
          referencia_id: string
          tipo_escopo: string
        }[]
      }
      ged_structure_in_scope: {
        Args: {
          p_id: string
          p_kind: string
          p_navigation?: boolean
          p_org: string
        }
        Returns: boolean
      }
      get_org_gdrive_status: { Args: { p_org_id: string }; Returns: Json }
      get_org_max_users: { Args: { _org_id: string }; Returns: number }
      get_org_user_count: { Args: { _org_id: string }; Returns: number }
      get_super_admin_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      get_user_org_id: { Args: { _user_id: string }; Returns: string }
      has_permission: {
        Args: {
          _permission: Database["public"]["Enums"]["ged_permission"]
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_role_in_org: {
        Args: {
          _org_id: string
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      integrations_get_credentials: { Args: { p_id: string }; Returns: Json }
      integrations_set_credentials: {
        Args: { p_credentials: Json; p_id: string }
        Returns: undefined
      }
      is_password_in_history: {
        Args: { p_new_password: string; p_user_id: string }
        Returns: boolean
      }
      normalize_name: { Args: { input: string }; Returns: string }
      normalize_text: { Args: { input_text: string }; Returns: string }
      ocr_cron_secret: { Args: Record<PropertyKey, never>; Returns: string }
      ocr_dashboard_stats: { Args: { p_org_id: string }; Returns: Json }
      org_has_active_gdrive: { Args: { p_org_id: string }; Returns: boolean }
      record_password_change: {
        Args: { p_new_password: string; p_user_id: string }
        Returns: undefined
      }
      reject_step: {
        Args: { p_comentario: string; p_etapa_instancia_id: string }
        Returns: undefined
      }
      restore_document_version: {
        Args: { p_version_id: string }
        Returns: {
          approved_at: string | null
          approved_by: string | null
          based_on_version_id: string | null
          change_description: string | null
          checksum: string | null
          created_at: string | null
          created_by: string | null
          document_id: string
          file_name: string
          file_path: string
          file_size: number | null
          id: string
          is_restoration: boolean
          mime_type: string | null
          organization_id: string | null
          status: string
          title: string | null
          version_label: string
          version_major: number
          version_minor: number
          version_number: number
        }
        SetofOptions: {
          from: "*"
          to: "ged_document_versions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      search_documents_fts: {
        Args: {
          p_filters?: Json
          p_limit?: number
          p_offset?: number
          p_query: string
        }
        Returns: {
          classificacao: string
          created_at: string
          documento_id: string
          documento_nome: string
          folder_id: string
          numero_pagina: number
          rank: number
          tipo_documento_id: string
          total_count: number
          trecho: string
          versao_id: string
        }[]
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      sign_document: {
        Args: {
          p_assinatura_id: string
          p_certificado?: Json
          p_hash_evidencia?: string
          p_tipo: Database["public"]["Enums"]["tipo_assinatura"]
        }
        Returns: undefined
      }
      sign_document_adhoc: {
        Args: {
          p_certificado: Json
          p_documento_id: string
          p_hash: string
          p_intent?: string
          p_versao_id: string
        }
        Returns: string
      }
      submit_for_approval: {
        Args: { p_document_id: string }
        Returns: undefined
      }
      sum_org_document_size: { Args: { p_org_id: string }; Returns: number }
      super_admin_org_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_users: number
          contracted_pages: number
          contracted_storage_gb: number
          created_at: string
          documents_last_30d: number
          organization_id: string
          organization_name: string
          plan: string
          status: Database["public"]["Enums"]["org_status"]
          total_documents: number
          total_users: number
          used_pages: number
          used_storage_bytes: number
          used_storage_gb: number
        }[]
      }
      trigger_ocr_queue: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      unaccent: { Args: { "": string }; Returns: string }
      validate_document_share: {
        Args: { p_password?: string; p_token: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "super_admin" | "org_admin" | "manager" | "user"
      ged_permission:
        | "visualizar_documento"
        | "inserir_documento"
        | "editar_documento"
        | "excluir_documento"
        | "restaurar_documento"
        | "assinar_documento"
        | "administrar_sistema"
      ocr_audit_action:
        | "ocr_executado"
        | "ocr_erro"
        | "pesquisa"
        | "resultado_aberto"
        | "pagina_visualizada"
        | "reprocessar"
      ocr_status: "pendente" | "processando" | "processado" | "erro"
      org_status: "active" | "suspended" | "trial"
      sigilo_nivel:
        | "PUBLICO"
        | "INTERNO"
        | "RESTRITO"
        | "CONFIDENCIAL"
        | "SIGILOSO"
      status_assinatura: "PENDENTE" | "ASSINADA" | "RECUSADA" | "CANCELADA"
      status_etapa_aprovacao: "PENDENTE" | "APROVADA" | "REPROVADA" | "PULADA"
      tipo_assinatura: "NENHUMA" | "SIMPLES" | "AVANCADA" | "QUALIFICADA"
      tipo_escopo_enum: "DEPARTAMENTO" | "SETOR" | "PASTA"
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
      app_role: ["super_admin", "org_admin", "manager", "user"],
      ged_permission: [
        "visualizar_documento",
        "inserir_documento",
        "editar_documento",
        "excluir_documento",
        "restaurar_documento",
        "assinar_documento",
        "administrar_sistema",
      ],
      ocr_audit_action: [
        "ocr_executado",
        "ocr_erro",
        "pesquisa",
        "resultado_aberto",
        "pagina_visualizada",
        "reprocessar",
      ],
      ocr_status: ["pendente", "processando", "processado", "erro"],
      org_status: ["active", "suspended", "trial"],
      sigilo_nivel: [
        "PUBLICO",
        "INTERNO",
        "RESTRITO",
        "CONFIDENCIAL",
        "SIGILOSO",
      ],
      status_assinatura: ["PENDENTE", "ASSINADA", "RECUSADA", "CANCELADA"],
      status_etapa_aprovacao: ["PENDENTE", "APROVADA", "REPROVADA", "PULADA"],
      tipo_assinatura: ["NENHUMA", "SIMPLES", "AVANCADA", "QUALIFICADA"],
      tipo_escopo_enum: ["DEPARTAMENTO", "SETOR", "PASTA"],
    },
  },
} as const
