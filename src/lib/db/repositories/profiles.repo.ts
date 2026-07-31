import { createClient } from "@/lib/db/supabase/server";
import { NotFoundError } from "@/lib/errors";
import type { Tables } from "@/types/database.generated";

import { mapPostgresError } from "./postgres-error";

export type Profile = Tables<"profiles">;

const RESOURCE = "Profile";

/**
 * Thin repository over `profiles`. Most feature repos read teacher/parent
 * identity via the embedded `profiles` relation on their own table instead
 * of calling this directly (e.g. `teachersRepo.list` joins `profiles` for
 * name/email) — this exists for the handful of call sites that need a bare
 * profile lookup or the self-service name update RLS grants (see
 * CONTRACTS.md §5.6).
 */
export const profilesRepo = {
  async getById(id: string): Promise<Profile> {
    const supabase = await createClient();
    const { data, error } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!data) throw new NotFoundError(RESOURCE);
    return data;
  },

  async listBySchool(schoolId: string): Promise<Profile[]> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("school_id", schoolId)
      .order("full_name", { ascending: true });
    if (error) mapPostgresError(error, RESOURCE);
    return data ?? [];
  },

  /** Column-restricted at the RLS/grant level to `full_name` — see the
   * `profiles_self_update` policy and its column grant in the RLS migration. */
  async updateOwnFullName(id: string, fullName: string): Promise<Profile> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("profiles")
      .update({ full_name: fullName })
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!data) throw new NotFoundError(RESOURCE);
    return data;
  },
};
