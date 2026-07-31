/**
 * PLACEHOLDER — replaced wholesale by the backend build with the real
 * generated schema (all core-MVP tables, enums, and relationships). Kept
 * here only so `@/types/database.generated` resolves before that lands.
 * Shape matches `supabase gen types typescript` output.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: Record<string, never>;
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
