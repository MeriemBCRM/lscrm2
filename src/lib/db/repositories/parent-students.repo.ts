import { createClient } from "@/lib/db/supabase/server";
import type { Tables, TablesInsert } from "@/types/database.generated";

import { mapPostgresError } from "./postgres-error";

export type ParentStudentLink = Tables<"parent_students"> & {
  student: Pick<Tables<"students">, "id" | "first_name" | "last_name" | "student_number"> | null;
};
export type NewParentStudentLink = Omit<TablesInsert<"parent_students">, "school_id" | "id" | "created_at">;

const RESOURCE = "Parent-student link";

/**
 * Link table for parent portal access. MVP scope is read-only (a parent
 * sees their linked children's data) — the write UI for managing these
 * links is out of scope this pass (CONTRACTS.md §5.2), but the table and
 * its RLS policies exist so it isn't a fabricated dead end, and this repo
 * exists so a future admin UI has somewhere to attach.
 */
export const parentStudentsRepo = {
  async listForParent(parentId: string): Promise<ParentStudentLink[]> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("parent_students")
      .select("*, student:students(id, first_name, last_name, student_number)")
      .eq("parent_id", parentId)
      .range(0, 99);
    if (error) mapPostgresError(error, RESOURCE);
    return (data ?? []) as unknown as ParentStudentLink[];
  },

  async listForSchool(schoolId: string): Promise<ParentStudentLink[]> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("parent_students")
      .select("*, student:students(id, first_name, last_name, student_number)")
      .eq("school_id", schoolId)
      .range(0, 499);
    if (error) mapPostgresError(error, RESOURCE);
    return (data ?? []) as unknown as ParentStudentLink[];
  },

  async create(schoolId: string, data: NewParentStudentLink): Promise<ParentStudentLink> {
    const supabase = await createClient();
    const { data: created, error } = await supabase
      .from("parent_students")
      .insert({ ...data, school_id: schoolId })
      .select("*, student:students(id, first_name, last_name, student_number)")
      .single();
    if (error) mapPostgresError(error, RESOURCE);
    return created as unknown as ParentStudentLink;
  },

  async delete(schoolId: string, id: string): Promise<void> {
    const supabase = await createClient();
    const { error } = await supabase.from("parent_students").delete().eq("school_id", schoolId).eq("id", id);
    if (error) mapPostgresError(error, RESOURCE);
  },
};
