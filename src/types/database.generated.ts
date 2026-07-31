/**
 * Hand-authored to match the exact shape `supabase gen types typescript`
 * would produce for the schema in `supabase/migrations/`. There is no live
 * Supabase project connected to this workspace (see CONTRACTS.md §0), so
 * this file is the source of truth until someone runs the real generator
 * against a linked project — at which point this file should be replaced
 * wholesale by that output, not hand-merged.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      schools: {
        Row: {
          id: string;
          name: string;
          slug: string;
          plan: Database["public"]["Enums"]["school_plan"];
          status: Database["public"]["Enums"]["school_status"];
          currency: string;
          timezone: string;
          address: string | null;
          phone: string | null;
          contact_email: string | null;
          website: string | null;
          brand_color: string | null;
          trial_ends_at: string | null;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          plan?: Database["public"]["Enums"]["school_plan"];
          status?: Database["public"]["Enums"]["school_status"];
          currency?: string;
          timezone?: string;
          address?: string | null;
          phone?: string | null;
          contact_email?: string | null;
          website?: string | null;
          brand_color?: string | null;
          trial_ends_at?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          plan?: Database["public"]["Enums"]["school_plan"];
          status?: Database["public"]["Enums"]["school_status"];
          currency?: string;
          timezone?: string;
          address?: string | null;
          phone?: string | null;
          contact_email?: string | null;
          website?: string | null;
          brand_color?: string | null;
          trial_ends_at?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          role: Database["public"]["Enums"]["user_role"] | null;
          school_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          role?: Database["public"]["Enums"]["user_role"] | null;
          school_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          role?: Database["public"]["Enums"]["user_role"] | null;
          school_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_school_id_fkey";
            columns: ["school_id"];
            isOneToOne: false;
            referencedRelation: "schools";
            referencedColumns: ["id"];
          },
        ];
      };
      school_student_sequences: {
        Row: {
          school_id: string;
          next_value: number;
        };
        Insert: {
          school_id: string;
          next_value?: number;
        };
        Update: {
          school_id?: string;
          next_value?: number;
        };
        Relationships: [
          {
            foreignKeyName: "school_student_sequences_school_id_fkey";
            columns: ["school_id"];
            isOneToOne: true;
            referencedRelation: "schools";
            referencedColumns: ["id"];
          },
        ];
      };
      students: {
        Row: {
          id: string;
          school_id: string;
          profile_id: string | null;
          student_number: string;
          first_name: string;
          last_name: string;
          email: string | null;
          phone: string | null;
          date_of_birth: string | null;
          address: string | null;
          status: Database["public"]["Enums"]["student_status"];
          notes: string | null;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          school_id: string;
          profile_id?: string | null;
          student_number: string;
          first_name: string;
          last_name: string;
          email?: string | null;
          phone?: string | null;
          date_of_birth?: string | null;
          address?: string | null;
          status?: Database["public"]["Enums"]["student_status"];
          notes?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          school_id?: string;
          profile_id?: string | null;
          student_number?: string;
          first_name?: string;
          last_name?: string;
          email?: string | null;
          phone?: string | null;
          date_of_birth?: string | null;
          address?: string | null;
          status?: Database["public"]["Enums"]["student_status"];
          notes?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "students_school_id_fkey";
            columns: ["school_id"];
            isOneToOne: false;
            referencedRelation: "schools";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "students_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      parent_students: {
        Row: {
          id: string;
          school_id: string;
          parent_id: string;
          student_id: string;
          relationship: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          school_id: string;
          parent_id: string;
          student_id: string;
          relationship?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          school_id?: string;
          parent_id?: string;
          student_id?: string;
          relationship?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "parent_students_school_id_fkey";
            columns: ["school_id"];
            isOneToOne: false;
            referencedRelation: "schools";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "parent_students_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "parent_students_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "students";
            referencedColumns: ["id"];
          },
        ];
      };
      teachers: {
        Row: {
          id: string;
          school_id: string;
          specialization: string | null;
          languages: string[];
          phone: string | null;
          bio: string | null;
          status: Database["public"]["Enums"]["teacher_status"];
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          school_id: string;
          specialization?: string | null;
          languages?: string[];
          phone?: string | null;
          bio?: string | null;
          status?: Database["public"]["Enums"]["teacher_status"];
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          school_id?: string;
          specialization?: string | null;
          languages?: string[];
          phone?: string | null;
          bio?: string | null;
          status?: Database["public"]["Enums"]["teacher_status"];
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "teachers_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "teachers_school_id_fkey";
            columns: ["school_id"];
            isOneToOne: false;
            referencedRelation: "schools";
            referencedColumns: ["id"];
          },
        ];
      };
      courses: {
        Row: {
          id: string;
          school_id: string;
          title: string;
          language: string;
          level: string;
          duration_weeks: number;
          price: number;
          teacher_id: string | null;
          capacity: number;
          status: Database["public"]["Enums"]["course_status"];
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          school_id: string;
          title: string;
          language: string;
          level: string;
          duration_weeks?: number;
          price?: number;
          teacher_id?: string | null;
          capacity?: number;
          status?: Database["public"]["Enums"]["course_status"];
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          school_id?: string;
          title?: string;
          language?: string;
          level?: string;
          duration_weeks?: number;
          price?: number;
          teacher_id?: string | null;
          capacity?: number;
          status?: Database["public"]["Enums"]["course_status"];
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "courses_school_id_fkey";
            columns: ["school_id"];
            isOneToOne: false;
            referencedRelation: "schools";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "courses_teacher_id_fkey";
            columns: ["teacher_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      terms: {
        Row: {
          id: string;
          school_id: string;
          name: string;
          start_date: string;
          end_date: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          school_id: string;
          name: string;
          start_date: string;
          end_date: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          school_id?: string;
          name?: string;
          start_date?: string;
          end_date?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "terms_school_id_fkey";
            columns: ["school_id"];
            isOneToOne: false;
            referencedRelation: "schools";
            referencedColumns: ["id"];
          },
        ];
      };
      enrollments: {
        Row: {
          id: string;
          school_id: string;
          student_id: string;
          course_id: string;
          term_id: string;
          status: Database["public"]["Enums"]["enrollment_status"];
          price_snapshot: number;
          enrolled_at: string;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          school_id: string;
          student_id: string;
          course_id: string;
          term_id: string;
          status?: Database["public"]["Enums"]["enrollment_status"];
          price_snapshot: number;
          enrolled_at?: string;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          school_id?: string;
          student_id?: string;
          course_id?: string;
          term_id?: string;
          status?: Database["public"]["Enums"]["enrollment_status"];
          price_snapshot?: number;
          enrolled_at?: string;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "enrollments_school_id_fkey";
            columns: ["school_id"];
            isOneToOne: false;
            referencedRelation: "schools";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enrollments_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "students";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enrollments_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enrollments_term_id_fkey";
            columns: ["term_id"];
            isOneToOne: false;
            referencedRelation: "terms";
            referencedColumns: ["id"];
          },
        ];
      };
      sessions: {
        Row: {
          id: string;
          school_id: string;
          course_id: string;
          teacher_id: string | null;
          start_at: string;
          end_at: string;
          status: Database["public"]["Enums"]["session_status"];
          room: string | null;
          cancellation_reason: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          school_id: string;
          course_id: string;
          teacher_id?: string | null;
          start_at: string;
          end_at: string;
          status?: Database["public"]["Enums"]["session_status"];
          room?: string | null;
          cancellation_reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          school_id?: string;
          course_id?: string;
          teacher_id?: string | null;
          start_at?: string;
          end_at?: string;
          status?: Database["public"]["Enums"]["session_status"];
          room?: string | null;
          cancellation_reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sessions_school_id_fkey";
            columns: ["school_id"];
            isOneToOne: false;
            referencedRelation: "schools";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sessions_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sessions_teacher_id_fkey";
            columns: ["teacher_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      attendance: {
        Row: {
          id: string;
          school_id: string;
          session_id: string;
          student_id: string;
          status: Database["public"]["Enums"]["attendance_status"];
          notes: string | null;
          marked_by: string | null;
          marked_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          school_id: string;
          session_id: string;
          student_id: string;
          status?: Database["public"]["Enums"]["attendance_status"];
          notes?: string | null;
          marked_by?: string | null;
          marked_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          school_id?: string;
          session_id?: string;
          student_id?: string;
          status?: Database["public"]["Enums"]["attendance_status"];
          notes?: string | null;
          marked_by?: string | null;
          marked_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "attendance_school_id_fkey";
            columns: ["school_id"];
            isOneToOne: false;
            referencedRelation: "schools";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attendance_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "sessions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attendance_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "students";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attendance_marked_by_fkey";
            columns: ["marked_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      auth_role: {
        Args: Record<PropertyKey, never>;
        Returns: Database["public"]["Enums"]["user_role"];
      };
      auth_school_id: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      next_student_number: {
        Args: { p_school_id: string };
        Returns: string;
      };
      custom_access_token_hook: {
        Args: { event: Json };
        Returns: Json;
      };
    };
    Enums: {
      user_role: "SUPER_ADMIN" | "SCHOOL_ADMIN" | "TEACHER" | "STUDENT" | "PARENT";
      school_plan: "starter" | "growth" | "enterprise";
      school_status: "trial" | "active" | "suspended" | "cancelled";
      student_status: "trial" | "active" | "paused" | "inactive";
      teacher_status: "active" | "on_leave" | "inactive";
      course_status: "upcoming" | "active" | "completed" | "archived";
      enrollment_status: "trial" | "active" | "paused" | "completed" | "cancelled";
      session_status: "scheduled" | "in_progress" | "completed" | "cancelled";
      attendance_status: "present" | "late" | "absent" | "excused";
    };
    CompositeTypes: Record<string, never>;
  };
};

// ---------------------------------------------------------------------------
// Convenience aliases — not part of `supabase gen types` output, but a
// common, harmless addition on top of it. Kept here rather than duplicated
// across every repository file.
// ---------------------------------------------------------------------------
export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];
export type Enums<T extends keyof Database["public"]["Enums"]> = Database["public"]["Enums"][T];
