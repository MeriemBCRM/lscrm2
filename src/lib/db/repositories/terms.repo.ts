import { createClient } from "@/lib/db/supabase/server";
import { NotFoundError } from "@/lib/errors";
import type { Tables, TablesInsert } from "@/types/database.generated";

import { mapPostgresError } from "./postgres-error";

export type Term = Tables<"terms">;
export type NewTermInput = Omit<TablesInsert<"terms">, "school_id" | "id">;
export type UpdateTermInput = Partial<NewTermInput>;

const RESOURCE = "Term";

export const termsRepo = {
  /** Never paginated in practice (a school has a handful of terms), but
   * still bounded — never an unbounded select. */
  async list(schoolId: string): Promise<Term[]> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("terms")
      .select("*")
      .eq("school_id", schoolId)
      .order("start_date", { ascending: false })
      .range(0, 199);
    if (error) mapPostgresError(error, RESOURCE);
    return data ?? [];
  },

  async getById(schoolId: string, id: string): Promise<Term> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("terms")
      .select("*")
      .eq("school_id", schoolId)
      .eq("id", id)
      .maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!data) throw new NotFoundError(RESOURCE);
    return data;
  },

  async create(schoolId: string, data: NewTermInput): Promise<Term> {
    const supabase = await createClient();
    const { data: created, error } = await supabase
      .from("terms")
      .insert({ ...data, school_id: schoolId })
      .select("*")
      .single();
    if (error) mapPostgresError(error, RESOURCE);
    return created;
  },

  async update(schoolId: string, id: string, data: UpdateTermInput): Promise<Term> {
    const supabase = await createClient();
    const { data: updated, error } = await supabase
      .from("terms")
      .update(data)
      .eq("school_id", schoolId)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!updated) throw new NotFoundError(RESOURCE);
    return updated;
  },

  async delete(schoolId: string, id: string): Promise<void> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("terms")
      .delete()
      .eq("school_id", schoolId)
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!data) throw new NotFoundError(RESOURCE);
  },
};
