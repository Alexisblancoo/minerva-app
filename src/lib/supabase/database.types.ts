
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "pagos": {
                  Row: {
                    "fecha_inicio": string,"fecha_vencimiento": string,"id": string,"metodo": string,"monto_bs": number,"paid_at": string,"plan_id": string,"registrado_por": string,"socio_id": string,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "fecha_inicio": string,"fecha_vencimiento": string,"id"?: string,"metodo": string,"monto_bs": number,"paid_at"?: string,"plan_id": string,"registrado_por": string,"socio_id": string,"tenant_id": string
                  }
                  Update: {
                    "fecha_inicio"?: string,"fecha_vencimiento"?: string,"id"?: string,"metodo"?: string,"monto_bs"?: number,"paid_at"?: string,"plan_id"?: string,"registrado_por"?: string,"socio_id"?: string,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pagos_plan_id_tenant_id_fkey"
      columns: ["plan_id","tenant_id"]
isOneToOne: false
      referencedRelation: "planes"
      referencedColumns: ["id","tenant_id"]
    },{
      foreignKeyName: "pagos_socio_id_tenant_id_fkey"
      columns: ["socio_id","tenant_id"]
isOneToOne: false
      referencedRelation: "socios"
      referencedColumns: ["id","tenant_id"]
    },{
      foreignKeyName: "pagos_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"planes": {
                  Row: {
                    "activo": boolean,"created_at": string,"duracion_cantidad": number,"duracion_unidad": string,"id": string,"nombre": string,"precio_bs": number,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"created_at"?: string,"duracion_cantidad": number,"duracion_unidad": string,"id"?: string,"nombre": string,"precio_bs": number,"tenant_id": string
                  }
                  Update: {
                    "activo"?: boolean,"created_at"?: string,"duracion_cantidad"?: number,"duracion_unidad"?: string,"id"?: string,"nombre"?: string,"precio_bs"?: number,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "planes_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"socios": {
                  Row: {
                    "created_at": string,"documento": string | null,"estado": string,"fecha_vencimiento_actual": string | null,"id": string,"nombre_busqueda": string | null,"nombre_completo": string,"plan_actual_id": string | null,"telefono_whatsapp": string,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"documento"?: string | null,"estado"?: string,"fecha_vencimiento_actual"?: string | null,"id"?: string,"nombre_busqueda"?: never,"nombre_completo": string,"plan_actual_id"?: string | null,"telefono_whatsapp": string,"tenant_id": string
                  }
                  Update: {
                    "created_at"?: string,"documento"?: string | null,"estado"?: string,"fecha_vencimiento_actual"?: string | null,"id"?: string,"nombre_busqueda"?: never,"nombre_completo"?: string,"plan_actual_id"?: string | null,"telefono_whatsapp"?: string,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "socios_plan_actual_tenant_fkey"
      columns: ["plan_actual_id","tenant_id"]
isOneToOne: false
      referencedRelation: "planes"
      referencedColumns: ["id","tenant_id"]
    },{
      foreignKeyName: "socios_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"tenant_users": {
                  Row: {
                    "activo": boolean,"created_at": string,"id": string,"rol": string,"tenant_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"created_at"?: string,"id"?: string,"rol": string,"tenant_id": string,"user_id": string
                  }
                  Update: {
                    "activo"?: boolean,"created_at"?: string,"id"?: string,"rol"?: string,"tenant_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tenant_users_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"tenants": {
                  Row: {
                    "created_at": string,"estado_suscripcion": string,"id": string,"nombre": string,"telefono_contacto": string,"vigencia_hasta": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"estado_suscripcion"?: string,"id"?: string,"nombre": string,"telefono_contacto": string,"vigencia_hasta"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"estado_suscripcion"?: string,"id"?: string,"nombre"?: string,"telefono_contacto"?: string,"vigencia_hasta"?: string | null
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "calcular_periodo":
{ Args: { "p_cantidad": number,"p_hoy": string,"p_unidad": string,"p_vencimiento_actual": string }; Returns: {
              "fecha_inicio": string,"fecha_vencimiento": string
            }[]
                           },
"hoy_la_paz":
{ Args: { "p_ahora"?: string }; Returns: string
                           },
"registrar_pago":
{ Args: { "p_metodo": string,"p_monto_bs"?: number,"p_plan_id": string,"p_socio_id": string }; Returns: {
              "fecha_inicio": string,
"fecha_vencimiento": string,
"id": string,
"metodo": string,
"monto_bs": number,
"paid_at": string,
"plan_id": string,
"registrado_por": string,
"socio_id": string,
"tenant_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "pagos"
        isOneToOne: true
        isSetofReturn: false
      } },
"resumen_panel":
{ Args: { "p_hoy"?: string,"p_tenant_id": string }; Returns: {
              "hoy": string,"ingresos_mes_anterior_bs": number,"ingresos_mes_bs": number,"pagos_mes": number,"socios_activos": number,"vencen_semana": number,"vencidos": number
            }[]
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
