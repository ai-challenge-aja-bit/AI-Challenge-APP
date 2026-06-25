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
      ai_conversations: {
        Row: {
          action: Json | null
          content: string
          created_at: string
          id: string
          owner_id: string
          role: string
        }
        Insert: {
          action?: Json | null
          content: string
          created_at?: string
          id?: string
          owner_id: string
          role: string
        }
        Update: {
          action?: Json | null
          content?: string
          created_at?: string
          id?: string
          owner_id?: string
          role?: string
        }
        Relationships: []
      }
      businesses: {
        Row: {
          address: string | null
          created_at: string
          currency: string
          id: string
          logo_url: string | null
          name: string
          owner_id: string
          phone: string | null
          type: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          created_at?: string
          currency?: string
          id?: string
          logo_url?: string | null
          name: string
          owner_id: string
          phone?: string | null
          type?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          currency?: string
          id?: string
          logo_url?: string | null
          name?: string
          owner_id?: string
          phone?: string | null
          type?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      customers: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          gender: string | null
          id: string
          last_order: string | null
          location: string | null
          name: string
          orders_count: number
          origin: string
          owner_id: string
          phone: string | null
          segment: string
          synced_at: string | null
          total_spent: number
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          gender?: string | null
          id?: string
          last_order?: string | null
          location?: string | null
          name: string
          orders_count?: number
          origin?: string
          owner_id: string
          phone?: string | null
          segment?: string
          synced_at?: string | null
          total_spent?: number
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          gender?: string | null
          id?: string
          last_order?: string | null
          location?: string | null
          name?: string
          orders_count?: number
          origin?: string
          owner_id?: string
          phone?: string | null
          segment?: string
          synced_at?: string | null
          total_spent?: number
          updated_at?: string
        }
        Relationships: []
      }
      generated_videos: {
        Row: {
          captions: Json | null
          created_at: string
          id: string
          owner_id: string
          product_id: string | null
          promo_messages: Json | null
          prompt: string | null
          scenes: Json | null
          script: string | null
          status: string
          strategy: string | null
          thumbnail_url: string | null
          title: string | null
          video_url: string | null
          voiceover_text: string | null
        }
        Insert: {
          captions?: Json | null
          created_at?: string
          id?: string
          owner_id: string
          product_id?: string | null
          promo_messages?: Json | null
          prompt?: string | null
          scenes?: Json | null
          script?: string | null
          status?: string
          strategy?: string | null
          thumbnail_url?: string | null
          title?: string | null
          video_url?: string | null
          voiceover_text?: string | null
        }
        Update: {
          captions?: Json | null
          created_at?: string
          id?: string
          owner_id?: string
          product_id?: string | null
          promo_messages?: Json | null
          prompt?: string | null
          scenes?: Json | null
          script?: string | null
          status?: string
          strategy?: string | null
          thumbnail_url?: string | null
          title?: string | null
          video_url?: string | null
          voiceover_text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "generated_videos_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_transactions: {
        Row: {
          balance_after: number | null
          created_at: string
          id: string
          owner_id: string
          product_id: string
          quantity_change: number
          reason: string | null
          source: string
          type: string
        }
        Insert: {
          balance_after?: number | null
          created_at?: string
          id?: string
          owner_id: string
          product_id: string
          quantity_change: number
          reason?: string | null
          source?: string
          type?: string
        }
        Update: {
          balance_after?: number | null
          created_at?: string
          id?: string
          owner_id?: string
          product_id?: string
          quantity_change?: number
          reason?: string | null
          source?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_transactions_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_campaigns: {
        Row: {
          channel: string
          clicks: number
          content: string | null
          conversions: number
          created_at: string
          id: string
          owner_id: string
          product_id: string | null
          reach: number
          revenue: number
          sent_at: string | null
          status: string
          title: string | null
          updated_at: string
        }
        Insert: {
          channel?: string
          clicks?: number
          content?: string | null
          conversions?: number
          created_at?: string
          id?: string
          owner_id: string
          product_id?: string | null
          reach?: number
          revenue?: number
          sent_at?: string | null
          status?: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          channel?: string
          clicks?: number
          content?: string | null
          conversions?: number
          created_at?: string
          id?: string
          owner_id?: string
          product_id?: string | null
          reach?: number
          revenue?: number
          sent_at?: string | null
          status?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_campaigns_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          owner_id: string
          read: boolean
          title: string
          type: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          owner_id: string
          read?: boolean
          title: string
          type?: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          owner_id?: string
          read?: boolean
          title?: string
          type?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          name: string
          order_id: string
          owner_id: string
          product_id: string | null
          quantity: number
          subtotal: number
          unit_price: number
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          order_id: string
          owner_id: string
          product_id?: string | null
          quantity?: number
          subtotal?: number
          unit_price?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          order_id?: string
          owner_id?: string
          product_id?: string | null
          quantity?: number
          subtotal?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          channel: string
          created_at: string
          customer_id: string | null
          customer_name: string | null
          id: string
          owner_id: string
          payment_method: string | null
          source: string
          status: string
          synced_at: string | null
          total: number
          updated_at: string
        }
        Insert: {
          channel?: string
          created_at?: string
          customer_id?: string | null
          customer_name?: string | null
          id?: string
          owner_id: string
          payment_method?: string | null
          source?: string
          status?: string
          synced_at?: string | null
          total?: number
          updated_at?: string
        }
        Update: {
          channel?: string
          created_at?: string
          customer_id?: string | null
          customer_name?: string | null
          id?: string
          owner_id?: string
          payment_method?: string | null
          source?: string
          status?: string
          synced_at?: string | null
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      predictions: {
        Row: {
          body: string | null
          created_at: string
          data: Json | null
          id: string
          owner_id: string
          title: string | null
          type: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          data?: Json | null
          id?: string
          owner_id: string
          title?: string | null
          type?: string
        }
        Update: {
          body?: string | null
          created_at?: string
          data?: Json | null
          id?: string
          owner_id?: string
          title?: string | null
          type?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          barcode: string | null
          best_seller: boolean
          category: string | null
          classification: string | null
          cost_price: number
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          low_stock_threshold: number
          name: string
          new_arrival: boolean
          origin: string
          owner_id: string
          promo: number | null
          quantity: number
          selling_price: number
          sku: string | null
          synced_at: string | null
          thumbnail_url: string | null
          updated_at: string
          video_url: string | null
        }
        Insert: {
          barcode?: string | null
          best_seller?: boolean
          category?: string | null
          classification?: string | null
          cost_price?: number
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          low_stock_threshold?: number
          name: string
          new_arrival?: boolean
          origin?: string
          owner_id: string
          promo?: number | null
          quantity?: number
          selling_price?: number
          sku?: string | null
          synced_at?: string | null
          thumbnail_url?: string | null
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          barcode?: string | null
          best_seller?: boolean
          category?: string | null
          classification?: string | null
          cost_price?: number
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          low_stock_threshold?: number
          name?: string
          new_arrival?: boolean
          origin?: string
          owner_id?: string
          promo?: number | null
          quantity?: number
          selling_price?: number
          sku?: string | null
          synced_at?: string | null
          thumbnail_url?: string | null
          updated_at?: string
          video_url?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          language: string
          phone: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          language?: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          language?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      sales: {
        Row: {
          amount: number
          created_at: string
          id: string
          order_id: string | null
          owner_id: string
          product_id: string | null
          quantity: number
          source: string
          synced_at: string | null
        }
        Insert: {
          amount?: number
          created_at?: string
          id?: string
          order_id?: string | null
          owner_id: string
          product_id?: string | null
          quantity?: number
          source?: string
          synced_at?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          order_id?: string | null
          owner_id?: string
          product_id?: string | null
          quantity?: number
          source?: string
          synced_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sales_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          created_at: string
          description: string | null
          duration: string | null
          id: string
          name: string
          owner_id: string
          price: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          name: string
          owner_id: string
          price?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          name?: string
          owner_id?: string
          price?: number
          updated_at?: string
        }
        Relationships: []
      }
      settings: {
        Row: {
          created_at: string
          currency: string
          data: Json
          id: string
          language: string
          owner_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          currency?: string
          data?: Json
          id?: string
          language?: string
          owner_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          data?: Json
          id?: string
          language?: string
          owner_id?: string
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
      channel_summary: {
        Args: { _days?: number }
        Returns: {
          channel: string
          customers: number
          orders: number
          revenue: number
          units: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      refresh_product_classifications: { Args: never; Returns: undefined }
      register_sale:
        | {
            Args: {
              _customer_name?: string
              _customer_phone?: string
              _payment_method?: string
              _product_id: string
              _quantity: number
              _unit_price?: number
            }
            Returns: Json
          }
        | {
            Args: {
              _customer_name?: string
              _customer_phone?: string
              _payment_method?: string
              _product_id: string
              _quantity: number
              _source?: string
              _unit_price?: number
            }
            Returns: Json
          }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
