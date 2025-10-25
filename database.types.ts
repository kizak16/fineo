export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      admin_settings: {
        Row: {
          custom_messages: Json | null
          id: number
          plan_details: Json | null
        }
        Insert: {
          custom_messages?: Json | null
          id?: number
          plan_details?: Json | null
        }
        Update: {
          custom_messages?: Json | null
          id?: number
          plan_details?: Json | null
        }
        Relationships: []
      }
      expenses: {
        Row: {
          amount: number
          created_at: string
          date: string
          description: string
          id: number
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          date: string
          description: string
          id?: number
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          date?: string
          description?: string
          id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          created_at: string
          id: number
          is_read_by_admin: boolean
          is_read_by_user: boolean
          sender_id: string
          text: string
          thread_id: string
        }
        Insert: {
          created_at?: string
          id?: number
          is_read_by_admin?: boolean
          is_read_by_user?: boolean
          sender_id: string
          text: string
          thread_id: string
        }
        Update: {
          created_at?: string
          id?: number
          is_read_by_admin?: boolean
          is_read_by_user?: boolean
          sender_id?: string
          text?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      people: {
        Row: {
          created_at: string
          email: string | null
          id: number
          name: string
          phone: string | null
          type: Database["public"]["Enums"]["person_type"]
          user_id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          id?: number
          name: string
          phone?: string | null
          type: Database["public"]["Enums"]["person_type"]
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: number
          name?: string
          phone?: string | null
          type?: Database["public"]["Enums"]["person_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "people_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          created_at: string
          id: number
          name: string
          purchase_price: number | null
          quantity_on_hand: number
          sale_price: number | null
          unit: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: number
          name: string
          purchase_price?: number | null
          quantity_on_hand?: number
          sale_price?: number | null
          unit?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: number
          name?: string
          purchase_price?: number | null
          quantity_on_hand?: number
          sale_price?: number | null
          unit?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          email: string
          id: string
          inventory_tracking_enabled: boolean
          role: string
        }
        Insert: {
          email: string
          id: string
          inventory_tracking_enabled?: boolean
          role?: string
        }
        Update: {
          email?: string
          id?: string
          inventory_tracking_enabled?: boolean
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      receipt_items: {
        Row: {
          id: number
          name: string
          price: number
          product_id: number | null
          quantity: number
          receipt_id: number
          unit: string | null
        }
        Insert: {
          id?: number
          name: string
          price: number
          product_id?: number | null
          quantity: number
          receipt_id: number
          unit?: string | null
        }
        Update: {
          id?: number
          name?: string
          price?: number
          product_id?: number | null
          quantity?: number
          receipt_id?: number
          unit?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "receipt_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receipt_items_receipt_id_fkey"
            columns: ["receipt_id"]
            isOneToOne: false
            referencedRelation: "receipts"
            referencedColumns: ["id"]
          },
        ]
      }
      receipts: {
        Row: {
          amount_paid: number
          created_at: string
          date: string
          id: number
          person_id: number
          receipt_number: string | null
          status: Database["public"]["Enums"]["payment_status"]
          total: number
          type: Database["public"]["Enums"]["receipt_type"]
          user_id: string
        }
        Insert: {
          amount_paid?: number
          created_at?: string
          date: string
          id?: number
          person_id: number
          receipt_number?: string | null
          status: Database["public"]["Enums"]["payment_status"]
          total: number
          type: Database["public"]["Enums"]["receipt_type"]
          user_id: string
        }
        Update: {
          amount_paid?: number
          created_at?: string
          date?: string
          id?: number
          person_id?: number
          receipt_number?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          total?: number
          type?: Database["public"]["Enums"]["receipt_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "receipts_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receipts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          created_at: string
          expires_at: string | null
          id: number
          plan: string
          request_date: string | null
          requested_billing_cycle: string | null
          requested_plan: string | null
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: number
          plan?: string
          request_date?: string | null
          requested_billing_cycle?: string | null
          requested_plan?: string | null
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: number
          plan?: string
          request_date?: string | null
          requested_billing_cycle?: string | null
          requested_plan?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_transactions: {
        Row: {
          amount: number
          billing_cycle: string
          created_at: string
          id: number
          plan: string
          subscription_id: number
          user_id: string
        }
        Insert: {
          amount: number
          billing_cycle: string
          created_at?: string
          id?: number
          plan: string
          subscription_id: number
          user_id: string
        }
        Update: {
          amount?: number
          billing_cycle?: string
          created_at?: string
          id?: number
          plan?: string
          subscription_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_transactions_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      generate_monthly_receipt_number: {
        Args: {
          receipt_date: string
        }
        Returns: string
      }
      update_product_stock: {
        Args: {
          product_id_in: number
          quantity_change_in: number
        }
        Returns: undefined
      }
    }
    Enums: {
      payment_status: "paid" | "unpaid" | "partial"
      person_type: "customer" | "supplier"
      receipt_type: "sale" | "purchase"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  PublicTableNameOrOptions extends
    | keyof (PublicSchema["Tables"] & PublicSchema["Views"])
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
        Database[PublicTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
      Database[PublicTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : PublicTableNameOrOptions extends keyof (PublicSchema["Tables"] &
        PublicSchema["Views"])
    ? (PublicSchema["Tables"] &
        PublicSchema["Views"])[PublicTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  PublicEnumNameOrOptions extends
    | keyof PublicSchema["Enums"]
    | { schema: keyof Database },
  EnumName extends PublicEnumNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = PublicEnumNameOrOptions extends { schema: keyof Database }
  ? Database[PublicEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : PublicEnumNameOrOptions extends keyof PublicSchema["Enums"]
    ? PublicSchema["Enums"][PublicEnumNameOrOptions]
    : never