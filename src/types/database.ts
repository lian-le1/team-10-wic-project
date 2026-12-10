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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      care_contact_members: {
        Row: {
          care_contact_id: string
          family_member_id: string
        }
        Insert: {
          care_contact_id: string
          family_member_id: string
        }
        Update: {
          care_contact_id?: string
          family_member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "care_contact_members_care_contact_id_fkey"
            columns: ["care_contact_id"]
            isOneToOne: false
            referencedRelation: "care_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_contact_members_family_member_id_fkey"
            columns: ["family_member_id"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
      care_contacts: {
        Row: {
          family_id: string
          id: string
          name: string
          phone: string
          role: string
        }
        Insert: {
          family_id: string
          id?: string
          name: string
          phone?: string
          role?: string
        }
        Update: {
          family_id?: string
          id?: string
          name?: string
          phone?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "care_contacts_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      check_ins: {
        Row: {
          family_member_id: string
          id: string
          message: string
          sent_at: string
        }
        Insert: {
          family_member_id: string
          id?: string
          message: string
          sent_at?: string
        }
        Update: {
          family_member_id?: string
          id?: string
          message?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "check_ins_family_member_id_fkey"
            columns: ["family_member_id"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
      dose_logs: {
        Row: {
          due_at: string
          id: string
          medication_id: string
          taken_at: string
          taken_by: string | null
        }
        Insert: {
          due_at: string
          id?: string
          medication_id: string
          taken_at?: string
          taken_by?: string | null
        }
        Update: {
          due_at?: string
          id?: string
          medication_id?: string
          taken_at?: string
          taken_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dose_logs_medication_id_fkey"
            columns: ["medication_id"]
            isOneToOne: false
            referencedRelation: "medications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dose_logs_taken_by_fkey"
            columns: ["taken_by"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
      dose_schedules: {
        Row: {
          id: string
          medication_id: string
          starts_on: string
          time_of_day: string
        }
        Insert: {
          id?: string
          medication_id: string
          starts_on?: string
          time_of_day: string
        }
        Update: {
          id?: string
          medication_id?: string
          starts_on?: string
          time_of_day?: string
        }
        Relationships: [
          {
            foreignKeyName: "dose_schedules_medication_id_fkey"
            columns: ["medication_id"]
            isOneToOne: false
            referencedRelation: "medications"
            referencedColumns: ["id"]
          },
        ]
      }
      families: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          invite_code: string
          name: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          invite_code: string
          name: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          invite_code?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "families_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
      family_members: {
        Row: {
          calendar_color: string
          email: string | null
          family_id: string
          first_name: string
          id: string
          last_name: string
          relationship: string | null
          requested_at: string
          role: string
          status: string
          user_id: string | null
        }
        Insert: {
          calendar_color?: string
          email?: string | null
          family_id: string
          first_name: string
          id?: string
          last_name?: string
          relationship?: string | null
          requested_at?: string
          role?: string
          status?: string
          user_id?: string | null
        }
        Update: {
          calendar_color?: string
          email?: string | null
          family_id?: string
          first_name?: string
          id?: string
          last_name?: string
          relationship?: string | null
          requested_at?: string
          role?: string
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "family_members_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      health_notes: {
        Row: {
          created_at: string
          family_member_id: string
          id: string
          medication_id: string | null
          text: string
        }
        Insert: {
          created_at?: string
          family_member_id: string
          id?: string
          medication_id?: string | null
          text: string
        }
        Update: {
          created_at?: string
          family_member_id?: string
          id?: string
          medication_id?: string | null
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "health_notes_family_member_id_fkey"
            columns: ["family_member_id"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "health_notes_medication_id_family_member_id_fkey"
            columns: ["medication_id", "family_member_id"]
            isOneToOne: false
            referencedRelation: "medications"
            referencedColumns: ["id", "family_member_id"]
          },
        ]
      }
      invitations: {
        Row: {
          created_at: string
          email: string
          family_id: string
          id: string
          invited_by: string | null
          role: string
          status: string
        }
        Insert: {
          created_at?: string
          email: string
          family_id: string
          id?: string
          invited_by?: string | null
          role?: string
          status?: string
        }
        Update: {
          created_at?: string
          email?: string
          family_id?: string
          id?: string
          invited_by?: string | null
          role?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
      medications: {
        Row: {
          as_needed: boolean
          created_at: string
          dose: string | null
          end_date: string | null
          expiration_date: string | null
          family_member_id: string
          form: string
          frequency: string | null
          id: string
          label_directions: string
          last_reviewed_by: string | null
          last_reviewed_on: string | null
          name: string
          notes: string | null
          route: string | null
          start_date: string
          strength: string
          supply_remaining: number | null
          supply_unit: string | null
        }
        Insert: {
          as_needed?: boolean
          created_at?: string
          dose?: string | null
          end_date?: string | null
          expiration_date?: string | null
          family_member_id: string
          form?: string
          frequency?: string | null
          id?: string
          label_directions?: string
          last_reviewed_by?: string | null
          last_reviewed_on?: string | null
          name: string
          notes?: string | null
          route?: string | null
          start_date?: string
          strength?: string
          supply_remaining?: number | null
          supply_unit?: string | null
        }
        Update: {
          as_needed?: boolean
          created_at?: string
          dose?: string | null
          end_date?: string | null
          expiration_date?: string | null
          family_member_id?: string
          form?: string
          frequency?: string | null
          id?: string
          label_directions?: string
          last_reviewed_by?: string | null
          last_reviewed_on?: string | null
          name?: string
          notes?: string | null
          route?: string | null
          start_date?: string
          strength?: string
          supply_remaining?: number | null
          supply_unit?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "medications_family_member_id_fkey"
            columns: ["family_member_id"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medications_last_reviewed_by_fkey"
            columns: ["last_reviewed_by"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
      nudges: {
        Row: {
          created_at: string
          family_id: string
          from_member_id: string | null
          id: string
          medication_id: string | null
          message: string
          seen_at: string | null
          to_member_id: string
        }
        Insert: {
          created_at?: string
          family_id: string
          from_member_id?: string | null
          id?: string
          medication_id?: string | null
          message: string
          seen_at?: string | null
          to_member_id: string
        }
        Update: {
          created_at?: string
          family_id?: string
          from_member_id?: string | null
          id?: string
          medication_id?: string | null
          message?: string
          seen_at?: string | null
          to_member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nudges_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nudges_from_member_id_fkey"
            columns: ["from_member_id"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nudges_medication_id_fkey"
            columns: ["medication_id"]
            isOneToOne: false
            referencedRelation: "medications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nudges_to_member_id_fkey"
            columns: ["to_member_id"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_family: {
        Args: { family_name: string; full_name: string }
        Returns: string
      }
      find_family_by_code: {
        Args: { code: string }
        Returns: {
          coordinator_name: string
          family_name: string
        }[]
      }
      request_to_join: {
        Args: { code: string; full_name: string }
        Returns: string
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
