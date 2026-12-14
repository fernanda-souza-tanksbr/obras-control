export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      feriados_obras_control: {
        Row: {
          data: string;
          descricao: string;
          ativo: boolean;
          criado_em: string;
          criado_por: string | null;
          atualizado_em: string;
          atualizado_por: string | null;
        };
        Insert: {
          data: string;
          descricao: string;
          ativo?: boolean;
          criado_em?: string;
          criado_por?: string | null;
          atualizado_em?: string;
          atualizado_por?: string | null;
        };
        Update: {
          data?: string;
          descricao?: string;
          ativo?: boolean;
          criado_em?: string;
          criado_por?: string | null;
          atualizado_em?: string;
          atualizado_por?: string | null;
        };
        Relationships: [];
      };
      alocacoes: {
        Row: {
          created_at: string;
          created_by: string | null;
          data: string;
          funcionario_id: string;
          hora_entrada: string | null;
          hora_saida: string | null;
          id: string;
          intervalo_padrao_minutos: number;
          obra_id: string;
          especialidade_ajudante: "civil" | "montagem" | null;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          data: string;
          funcionario_id: string;
          hora_entrada?: string | null;
          hora_saida?: string | null;
          id?: string;
          intervalo_padrao_minutos?: number;
          obra_id: string;
          especialidade_ajudante?: "civil" | "montagem" | null;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          data?: string;
          funcionario_id?: string;
          hora_entrada?: string | null;
          hora_saida?: string | null;
          id?: string;
          intervalo_padrao_minutos?: number;
          obra_id?: string;
          especialidade_ajudante?: "civil" | "montagem" | null;
        };
        Relationships: [
          {
            foreignKeyName: "alocacoes_funcionario_id_fkey";
            columns: ["funcionario_id"];
            isOneToOne: false;
            referencedRelation: "funcionarios";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "alocacoes_funcionario_id_fkey";
            columns: ["funcionario_id"];
            isOneToOne: false;
            referencedRelation: "funcionarios_safe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "alocacoes_obra_id_fkey";
            columns: ["obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["id"];
          },
        ];
      };
      beneficios_config: {
        Row: {
          assistencia_medica: number;
          assistencia_odontologica: number;
          id: boolean;
          multibeneficio: number;
          updated_at: string;
          vale_alimentacao: number;
        };
        Insert: {
          assistencia_medica?: number;
          assistencia_odontologica?: number;
          id?: boolean;
          multibeneficio?: number;
          updated_at?: string;
          vale_alimentacao?: number;
        };
        Update: {
          assistencia_medica?: number;
          assistencia_odontologica?: number;
          id?: boolean;
          multibeneficio?: number;
          updated_at?: string;
          vale_alimentacao?: number;
        };
        Relationships: [];
      };
      categoria_salarios: {
        Row: {
          categoria: string;
          encargos: number;
          salario: number;
          seguro_vida: number;
          updated_at: string;
        };
        Insert: {
          categoria: string;
          encargos?: number;
          salario?: number;
          seguro_vida?: number;
          updated_at?: string;
        };
        Update: {
          categoria?: string;
          encargos?: number;
          salario?: number;
          seguro_vida?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "categoria_salarios_categoria_fkey";
            columns: ["categoria"];
            isOneToOne: true;
            referencedRelation: "categorias";
            referencedColumns: ["nome"];
          },
        ];
      };
      categorias: {
        Row: {
          created_at: string;
          nome: string;
          tipo: string;
        };
        Insert: {
          created_at?: string;
          nome: string;
          tipo: string;
        };
        Update: {
          created_at?: string;
          nome?: string;
          tipo?: string;
        };
        Relationships: [];
      };
      custos_indiretos: {
        Row: {
          categoria_id: string;
          created_at: string;
          data: string;
          descricao: string;
          id: string;
          obra_id: string;
          responsavel_id: string;
          updated_at: string;
          valor: number;
        };
        Insert: {
          categoria_id: string;
          created_at?: string;
          data: string;
          descricao: string;
          id?: string;
          obra_id: string;
          responsavel_id: string;
          updated_at?: string;
          valor: number;
        };
        Update: {
          categoria_id?: string;
          created_at?: string;
          data?: string;
          descricao?: string;
          id?: string;
          obra_id?: string;
          responsavel_id?: string;
          updated_at?: string;
          valor?: number;
        };
        Relationships: [
          {
            foreignKeyName: "custos_indiretos_categoria_id_fkey";
            columns: ["categoria_id"];
            isOneToOne: false;
            referencedRelation: "custos_indiretos_categorias";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "custos_indiretos_obra_id_fkey";
            columns: ["obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["id"];
          },
        ];
      };
      custos_indiretos_categorias: {
        Row: {
          created_at: string;
          id: string;
          nome: string;
          predefinida: boolean;
        };
        Insert: {
          created_at?: string;
          id?: string;
          nome: string;
          predefinida?: boolean;
        };
        Update: {
          created_at?: string;
          id?: string;
          nome?: string;
          predefinida?: boolean;
        };
        Relationships: [];
      };
      funcionarios: {
        Row: {
          ativo: boolean;
          categoria_mo: string;
          created_at: string;
          data_admissao: string | null;
          data_desligamento: string | null;
          deleted_at: string | null;
          deleted_by: string | null;
          encargos: number;
          id: string;
          nome: string;
          salario: number;
          visivel_obras_control: boolean;
          visivel_passagens: boolean;
          escopo_passagens: string;
        };
        Insert: {
          ativo?: boolean;
          categoria_mo: string;
          created_at?: string;
          data_admissao?: string | null;
          data_desligamento?: string | null;
          deleted_at?: string | null;
          deleted_by?: string | null;
          encargos?: number;
          id?: string;
          nome: string;
          salario?: number;
          visivel_obras_control?: boolean;
          visivel_passagens?: boolean;
          escopo_passagens?: string;
        };
        Update: {
          ativo?: boolean;
          categoria_mo?: string;
          created_at?: string;
          data_admissao?: string | null;
          data_desligamento?: string | null;
          deleted_at?: string | null;
          deleted_by?: string | null;
          encargos?: number;
          id?: string;
          nome?: string;
          salario?: number;
          visivel_obras_control?: boolean;
          visivel_passagens?: boolean;
          escopo_passagens?: string;
        };
        Relationships: [];
      };
      funcionario_estado_auditoria: {
        Row: {
          acao: "reativacao";
          ativo_anterior: boolean;
          ativo_novo: boolean;
          created_at: string;
          created_by: string;
          data_desligamento_anterior: string | null;
          data_desligamento_novo: string | null;
          deleted_at_anterior: string | null;
          deleted_at_novo: string | null;
          funcionario_id: string;
          id: string;
          motivo: string;
        };
        Insert: {
          acao: "reativacao";
          ativo_anterior: boolean;
          ativo_novo: boolean;
          created_at?: string;
          created_by: string;
          data_desligamento_anterior?: string | null;
          data_desligamento_novo?: string | null;
          deleted_at_anterior?: string | null;
          deleted_at_novo?: string | null;
          funcionario_id: string;
          id?: string;
          motivo: string;
        };
        Update: {
          acao?: "reativacao";
          ativo_anterior?: boolean;
          ativo_novo?: boolean;
          created_at?: string;
          created_by?: string;
          data_desligamento_anterior?: string | null;
          data_desligamento_novo?: string | null;
          deleted_at_anterior?: string | null;
          deleted_at_novo?: string | null;
          funcionario_id?: string;
          id?: string;
          motivo?: string;
        };
        Relationships: [
          {
            foreignKeyName: "funcionario_estado_auditoria_funcionario_id_fkey";
            columns: ["funcionario_id"];
            isOneToOne: false;
            referencedRelation: "funcionarios";
            referencedColumns: ["id"];
          },
        ];
      };
      funcionario_reativacao_autorizacoes: {
        Row: {
          created_by: string;
          funcionario_id: string;
          transacao_id: number;
        };
        Insert: {
          created_by: string;
          funcionario_id: string;
          transacao_id: number;
        };
        Update: {
          created_by?: string;
          funcionario_id?: string;
          transacao_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: "funcionario_reativacao_autorizacoes_funcionario_id_fkey";
            columns: ["funcionario_id"];
            isOneToOne: false;
            referencedRelation: "funcionarios";
            referencedColumns: ["id"];
          },
        ];
      };
      funcionario_regime_vigencias: {
        Row: {
          created_at: string;
          created_by: string;
          funcionario_id: string;
          id: string;
          origem: "cadastro" | "edicao" | "lote";
          regime: "local" | "alojado";
          vigencia_fim: string | null;
          vigencia_inicio: string;
        };
        Insert: {
          created_at?: string;
          created_by: string;
          funcionario_id: string;
          id?: string;
          origem: "cadastro" | "edicao" | "lote";
          regime: "local" | "alojado";
          vigencia_fim?: string | null;
          vigencia_inicio: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          funcionario_id?: string;
          id?: string;
          origem?: "cadastro" | "edicao" | "lote";
          regime?: "local" | "alojado";
          vigencia_fim?: string | null;
          vigencia_inicio?: string;
        };
        Relationships: [
          {
            foreignKeyName: "funcionario_regime_vigencias_funcionario_id_fkey";
            columns: ["funcionario_id"];
            isOneToOne: false;
            referencedRelation: "funcionarios";
            referencedColumns: ["id"];
          },
        ];
      };
      notificacao_config: {
        Row: {
          created_at: string;
          frequencia_email: string;
          thresholds: Json;
          tipos_ativos: Json;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          frequencia_email?: string;
          thresholds?: Json;
          tipos_ativos?: Json;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          frequencia_email?: string;
          thresholds?: Json;
          tipos_ativos?: Json;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      notificacoes: {
        Row: {
          created_at: string;
          dedupe_key: string | null;
          id: string;
          lida: boolean;
          mensagem: string;
          metadata: Json;
          resolvida: boolean;
          resolvida_em: string | null;
          resolvida_por: string | null;
          severidade: string;
          tipo: string;
          titulo: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          dedupe_key?: string | null;
          id?: string;
          lida?: boolean;
          mensagem: string;
          metadata?: Json;
          resolvida?: boolean;
          resolvida_em?: string | null;
          resolvida_por?: string | null;
          severidade?: string;
          tipo: string;
          titulo: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          dedupe_key?: string | null;
          id?: string;
          lida?: boolean;
          mensagem?: string;
          metadata?: Json;
          resolvida?: boolean;
          resolvida_em?: string | null;
          resolvida_por?: string | null;
          severidade?: string;
          tipo?: string;
          titulo?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      obra_responsabilidade_cargos: {
        Row: {
          cargo_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          obra_id: string;
        };
        Insert: {
          cargo_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          obra_id: string;
        };
        Update: {
          cargo_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          obra_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "obra_responsabilidade_cargos_cargo_id_fkey";
            columns: ["cargo_id"];
            isOneToOne: false;
            referencedRelation: "responsaveis_cargos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "obra_responsabilidade_cargos_obra_id_fkey";
            columns: ["obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["id"];
          },
        ];
      };
      obra_responsabilidade_pessoas: {
        Row: {
          created_at: string;
          created_by: string | null;
          id: string;
          obra_cargo_id: string;
          pessoa_id: string;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          obra_cargo_id: string;
          pessoa_id: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          obra_cargo_id?: string;
          pessoa_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "obra_responsabilidade_pessoas_obra_cargo_id_fkey";
            columns: ["obra_cargo_id"];
            isOneToOne: false;
            referencedRelation: "obra_responsabilidade_cargos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "obra_responsabilidade_pessoas_pessoa_id_fkey";
            columns: ["pessoa_id"];
            isOneToOne: false;
            referencedRelation: "responsaveis_pessoas";
            referencedColumns: ["id"];
          },
        ];
      };
      obras: {
        Row: {
          created_at: string;
          data_inicio: string | null;
          id: string;
          nome: string;
          status: string;
          visivel_obras_control: boolean;
          visivel_passagens: boolean;
          escopo_passagens: string;
          tipo_centro_custo: string | null;
        };
        Insert: {
          created_at?: string;
          data_inicio?: string | null;
          id?: string;
          nome: string;
          status?: string;
          visivel_obras_control?: boolean;
          visivel_passagens?: boolean;
          escopo_passagens?: string;
          tipo_centro_custo?: string | null;
        };
        Update: {
          created_at?: string;
          data_inicio?: string | null;
          id?: string;
          nome?: string;
          status?: string;
          visivel_obras_control?: boolean;
          visivel_passagens?: boolean;
          escopo_passagens?: string;
          tipo_centro_custo?: string | null;
        };
        Relationships: [];
      };
      responsaveis_cargos: {
        Row: {
          ativo: boolean;
          created_at: string;
          created_by: string | null;
          id: string;
          nome: string;
          ordem: number;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          ativo?: boolean;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          nome: string;
          ordem?: number;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          ativo?: boolean;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          nome?: string;
          ordem?: number;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      responsaveis_pessoas: {
        Row: {
          created_at: string;
          created_by: string | null;
          funcionario_id: string | null;
          id: string;
          nome_manual: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          funcionario_id?: string | null;
          id?: string;
          nome_manual?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          funcionario_id?: string | null;
          id?: string;
          nome_manual?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "responsaveis_pessoas_funcionario_id_fkey";
            columns: ["funcionario_id"];
            isOneToOne: true;
            referencedRelation: "funcionarios";
            referencedColumns: ["id"];
          },
        ];
      };
      registros_horas: {
        Row: {
          ausencia_periodo_id: string | null;
          ausencia: boolean;
          created_at: string;
          created_by: string | null;
          data: string;
          funcionario_id: string;
          horas_extras: number;
          horas_normais: number;
          id: string;
          justificativa_extras: string | null;
          falta_tipo: string | null;
          motivo_ausencia: string | null;
          obra_id: string;
          observacoes: string | null;
          tipo_registro: string;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          ausencia_periodo_id?: string | null;
          ausencia?: boolean;
          created_at?: string;
          created_by?: string | null;
          data: string;
          funcionario_id: string;
          horas_extras?: number;
          horas_normais?: number;
          id?: string;
          justificativa_extras?: string | null;
          falta_tipo?: string | null;
          motivo_ausencia?: string | null;
          obra_id: string;
          observacoes?: string | null;
          tipo_registro?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          ausencia_periodo_id?: string | null;
          ausencia?: boolean;
          created_at?: string;
          created_by?: string | null;
          data?: string;
          funcionario_id?: string;
          horas_extras?: number;
          horas_normais?: number;
          id?: string;
          justificativa_extras?: string | null;
          falta_tipo?: string | null;
          motivo_ausencia?: string | null;
          obra_id?: string;
          observacoes?: string | null;
          tipo_registro?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "registros_horas_funcionario_id_fkey";
            columns: ["funcionario_id"];
            isOneToOne: false;
            referencedRelation: "funcionarios";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "registros_horas_funcionario_id_fkey";
            columns: ["funcionario_id"];
            isOneToOne: false;
            referencedRelation: "funcionarios_safe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "registros_horas_obra_id_fkey";
            columns: ["obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["id"];
          },
        ];
      };
      user_permissions: {
        Row: {
          created_at: string;
          id: string;
          obra_id: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          obra_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          obra_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_permissions_obra_id_fkey";
            columns: ["obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      users_profiles: {
        Row: {
          created_at: string;
          full_name: string;
          id: string;
        };
        Insert: {
          created_at?: string;
          full_name?: string;
          id: string;
        };
        Update: {
          created_at?: string;
          full_name?: string;
          id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      funcionarios_safe: {
        Row: {
          ativo: boolean | null;
          categoria_mo: string | null;
          created_at: string | null;
          data_admissao: string | null;
          data_desligamento: string | null;
          deleted_at: string | null;
          deleted_by: string | null;
          encargos: number | null;
          id: string | null;
          nome: string | null;
          salario: number | null;
          visivel_obras_control: boolean | null;
        };
        Insert: {
          ativo?: boolean | null;
          categoria_mo?: string | null;
          created_at?: string | null;
          data_admissao?: string | null;
          data_desligamento?: string | null;
          deleted_at?: string | null;
          deleted_by?: string | null;
          encargos?: never;
          id?: string | null;
          nome?: string | null;
          salario?: never;
          visivel_obras_control?: boolean | null;
        };
        Update: {
          ativo?: boolean | null;
          categoria_mo?: string | null;
          created_at?: string | null;
          data_admissao?: string | null;
          data_desligamento?: string | null;
          deleted_at?: string | null;
          deleted_by?: string | null;
          encargos?: never;
          id?: string | null;
          nome?: string | null;
          salario?: never;
          visivel_obras_control?: boolean | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      relatorio_alocacao_centro_custo: {
        Args: {
          p_competencia: string;
          p_funcionario_id?: string | null;
          p_obra_id?: string | null;
          p_categoria?: string | null;
          p_somente_pendencias?: boolean;
        };
        Returns: {
          competencia: string;
          periodo_inicio: string;
          periodo_fim: string;
          funcionario_id: string;
          funcionario_nome: string;
          categoria: string;
          data: string;
          data_inicio: string | null;
          data_saida: string | null;
          hora_entrada: string | null;
          hora_saida: string | null;
          situacao: string;
          tipo_registro: string | null;
          falta_tipo: string | null;
          obra_id: string | null;
          obra_nome: string | null;
          minutos_normais: number;
          minutos_he_50: number;
          minutos_he_100: number;
          minutos_sem_adicional_he: number;
          minutos_noturnos: number;
          observacoes: string | null;
          possui_inconsistencia: boolean;
          tipo_inconsistencia: string | null;
          origem_horas: string;
          dia_esperado: boolean;
          dias_esperados_funcionario: number;
          data_admissao_funcionario: string | null;
          data_desligamento_funcionario: string | null;
        }[];
      };
      reativar_funcionario: {
        Args: { p_funcionario_id: string; p_motivo: string };
        Returns: {
          ativo: boolean;
          data_desligamento: string | null;
          funcionario_id: string;
        }[];
      };
      restaurar_funcionario_excluido: {
        Args: { p_funcionario_id: string; p_motivo: string };
        Returns: undefined;
      };
      obras_control_responsaveis_lista: {
        Args: Record<PropertyKey, never>;
        Returns: {
          obra_id: string;
          obra_nome: string;
          obra_status: string;
          obra_cargo_id: string | null;
          cargo_id: string | null;
          cargo_nome: string | null;
          cargo_ordem: number | null;
          vinculo_id: string | null;
          pessoa_id: string | null;
          pessoa_nome: string | null;
          pessoa_tipo: string | null;
          funcionario_id: string | null;
          total_obras_pessoa: number;
          compartilhado: boolean;
        }[];
      };
      obras_control_responsaveis_pessoas_opcoes: {
        Args: Record<PropertyKey, never>;
        Returns: {
          opcao_id: string;
          pessoa_id: string | null;
          funcionario_id: string | null;
          nome: string;
          tipo: string;
          detalhe: string | null;
        }[];
      };
      obras_criar_centro_custo: {
        Args: { p_codigo: string; p_descricao: string };
        Returns: string;
      };
      obras_salvar_ausencia_planejada_periodo: {
        Args: {
          p_data_fim: string;
          p_data_inicio: string;
          p_funcionario_id: string;
          p_observacoes?: string | null;
          p_obra_id: string;
          p_tipo_registro: string;
        };
        Returns: number;
      };
      obras_excluir_ausencia_planejada: {
        Args: { p_registro_id: string };
        Returns: Json;
      };
      obras_obter_ausencia_planejada_periodo: {
        Args: { p_registro_id: string };
        Returns: Json;
      };
      obras_editar_ausencia_planejada_periodo: {
        Args: {
          p_registro_id: string;
          p_data_inicio: string;
          p_data_fim: string;
          p_observacoes?: string | null;
        };
        Returns: Json;
      };
      obras_salvar_registro_horas: {
        Args: {
          p_data: string;
          p_falta_tipo?: string | null;
          p_funcionario_id: string;
          p_horas_extras?: number;
          p_horas_normais?: number;
          p_id: string | null;
          p_justificativa_extras?: string | null;
          p_obra_id: string;
          p_observacoes?: string | null;
          p_tipo_registro: string;
        };
        Returns: Database["public"]["Tables"]["registros_horas"]["Row"];
      };
      obras_control_funcionarios_por_ids: {
        Args: { p_ids: string[] };
        Returns: {
          ativo: boolean;
          categoria_mo: string | null;
          data_desligamento: string | null;
          deleted_at: string | null;
          id: string;
          nome: string;
          visivel_obras_control: boolean | null;
        }[];
      };
      obras_control_funcionarios_safe: {
        Args: Record<PropertyKey, never>;
        Returns: {
          ativo: boolean;
          categoria_mo: string;
          created_at: string;
          data_admissao: string | null;
          data_desligamento: string | null;
          deleted_at: string | null;
          deleted_by: string | null;
          encargos: number | null;
          id: string;
          nome: string;
          regime: "local" | "alojado" | null;
          regime_vigencia_inicio: string | null;
          salario: number | null;
          visivel_obras_control: boolean | null;
        }[];
      };
      definir_regime_funcionarios: {
        Args: {
          p_funcionario_ids: string[];
          p_origem?: "cadastro" | "edicao" | "lote";
          p_regime: "local" | "alojado";
          p_vigencia_inicio: string;
        };
        Returns: number;
      };
      obras_control_alocacoes_referencia_regime: {
        Args: { p_fim: string; p_inicio: string };
        Returns: {
          data: string;
          funcionario_id: string;
          obra_id: string;
        }[];
      };
      can_view_salario: { Args: { _user_id: string }; Returns: boolean };
      get_funcionario_salario_masked: {
        Args: { _id: string };
        Returns: {
          encargos: number;
          salario: number;
        }[];
      };
      get_user_level: { Args: { _user_id: string }; Returns: number };
      get_allocation_audit_users: {
        Args: { p_user_ids: string[] };
        Returns: {
          email: string | null;
          full_name: string | null;
          id: string;
        }[];
      };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
    };
    Enums: {
      app_role: "assistente" | "supervisor" | "coordenador" | "gerente" | "diretor";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["assistente", "supervisor", "coordenador", "gerente", "diretor"],
    },
  },
} as const;
