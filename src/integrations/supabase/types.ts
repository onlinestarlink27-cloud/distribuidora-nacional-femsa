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
      leads: {
        Row: {
          address: string
          approved_at: string | null
          business_name: string
          category: string
          city: string
          created_at: string
          doc: string
          facade_photo_path: string | null
          full_name: string
          id: string
          phone: string
          photo_upload_token: string
          status: string
          store_code_id: string | null
          submitted_at: string | null
          tenant_code: string
          tenant_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          approved_at?: string | null
          business_name?: string
          category?: string
          city?: string
          created_at?: string
          doc?: string
          facade_photo_path?: string | null
          full_name?: string
          id?: string
          phone?: string
          photo_upload_token?: string
          status?: string
          store_code_id?: string | null
          submitted_at?: string | null
          tenant_code?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          address?: string
          approved_at?: string | null
          business_name?: string
          category?: string
          city?: string
          created_at?: string
          doc?: string
          facade_photo_path?: string | null
          full_name?: string
          id?: string
          phone?: string
          photo_upload_token?: string
          status?: string
          store_code_id?: string | null
          submitted_at?: string | null
          tenant_code?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leads_store_code_id_fkey"
            columns: ["store_code_id"]
            isOneToOne: false
            referencedRelation: "store_access_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          active: boolean
          category: string
          created_at: string
          description: string
          id: string
          image_url: string
          name: string
          price: number | null
          sort_order: number
          units_per_pack: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string
          created_at?: string
          description?: string
          id?: string
          image_url?: string
          name?: string
          price?: number | null
          sort_order?: number
          units_per_pack?: number | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          category?: string
          created_at?: string
          description?: string
          id?: string
          image_url?: string
          name?: string
          price?: number | null
          sort_order?: number
          units_per_pack?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      registration_credentials: {
        Row: {
          document: string
          lead_id: string
          password_hash: string
        }
        ComputedFields: never
        Insert: {
          document: string
          lead_id: string
          password_hash: string
        }
        Update: {
          document?: string
          lead_id?: string
          password_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "registration_credentials_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: true
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      store_access_codes: {
        Row: {
          active: boolean
          background_path: string | null
          code: string
          comodato_validated_at: string | null
          created_at: string
          customer_name: string
          first_access_at: string | null
          id: string
          last_access_at: string | null
          photo_path: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          background_path?: string | null
          code: string
          comodato_validated_at?: string | null
          created_at?: string
          customer_name: string
          first_access_at?: string | null
          id?: string
          last_access_at?: string | null
          photo_path?: string | null
        }
        Update: {
          active?: boolean
          background_path?: string | null
          code?: string
          comodato_validated_at?: string | null
          created_at?: string
          customer_name?: string
          first_access_at?: string | null
          id?: string
          last_access_at?: string | null
          photo_path?: string | null
        }
        Relationships: []
      }
      store_access_sessions: {
        Row: {
          code_id: string
          expires_at: string
          token: string
        }
        ComputedFields: never
        Insert: {
          code_id: string
          expires_at?: string
          token?: string
        }
        Update: {
          code_id?: string
          expires_at?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_access_sessions_code_id_fkey"
            columns: ["code_id"]
            isOneToOne: false
            referencedRelation: "store_access_codes"
            referencedColumns: ["id"]
          },
        ]
      }
      store_order_items: {
        Row: {
          category: string
          id: string
          line_total: number
          order_id: string
          product_id: string | null
          product_name: string
          quantity: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          category?: string
          id?: string
          line_total: number
          order_id: string
          product_id?: string | null
          product_name: string
          quantity: number
          unit_price: number
        }
        Update: {
          category?: string
          id?: string
          line_total?: number
          order_id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "store_order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "store_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      store_orders: {
        Row: {
          admin_note: string
          code_id: string
          created_at: string
          delivered_at: string | null
          delivery_date: string | null
          id: string
          item_count: number
          order_number: number
          payment_status: string
          status: string
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string
          code_id: string
          created_at?: string
          delivered_at?: string | null
          delivery_date?: string | null
          id?: string
          item_count?: number
          order_number?: never
          payment_status?: string
          status?: string
          total?: number
          updated_at?: string
        }
        Update: {
          admin_note?: string
          code_id?: string
          created_at?: string
          delivered_at?: string | null
          delivery_date?: string | null
          id?: string
          item_count?: number
          order_number?: never
          payment_status?: string
          status?: string
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_orders_code_id_fkey"
            columns: ["code_id"]
            isOneToOne: false
            referencedRelation: "store_access_codes"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          active: boolean
          apk_path: string | null
          apk_version: string | null
          code: string
          created_at: string
          id: string
          name: string
          owner_user_id: string | null
          phone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          apk_path?: string | null
          apk_version?: string | null
          code: string
          created_at?: string
          id?: string
          name: string
          owner_user_id?: string | null
          phone?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          apk_path?: string | null
          apk_version?: string | null
          code?: string
          created_at?: string
          id?: string
          name?: string
          owner_user_id?: string | null
          phone?: string
          updated_at?: string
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      approve_registration: { Args: { _id: string }; Returns: string }
      check_store_access: { Args: { access_token: string }; Returns: boolean }
      create_registration_draft: {
        Args: { _tenant_code?: string }
        Returns: {
          id: string
          upload_token: string
        }[]
      }
      finish_registration: {
        Args: { _category: string; _id: string; _token: string }
        Returns: undefined
      }
      generate_store_access_code: {
        Args: { customer_name: string }
        Returns: string
      }
      get_store_customer_area: { Args: { access_token: string }; Returns: Json }
      get_tenant_public: {
        Args: { _code: string }
        Returns: {
          apk_path: string
          apk_version: string
          code: string
          id: string
          name: string
          phone: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      login_registration: {
        Args: { _document: string; _password: string }
        Returns: Json
      }
      open_store_access: { Args: { customer_code: string }; Returns: string }
      place_store_order: {
        Args: { access_token: string; items: Json }
        Returns: Json
      }
      registration_progress: {
        Args: { _id: string; _token: string }
        Returns: Json
      }
      save_lead: {
        Args: {
          _address: string
          _business_name: string
          _city: string
          _doc: string
          _full_name: string
          _id: string
          _phone: string
          _status: string
          _tenant_code: string
        }
        Returns: undefined
      }
      set_registration_password: {
        Args: { _id: string; _password: string; _token: string }
        Returns: undefined
      }
      store_session_code: { Args: { access_token: string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
