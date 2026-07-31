import { createClient } from "@/lib/db/supabase/server";
import { NotFoundError } from "@/lib/errors";
import type { Tables, TablesInsert } from "@/types/database.generated";

import { mapPostgresError } from "./postgres-error";
import { rangeFor, toPaginated, type Paginated } from "./types";

export type Teacher = Tables<"teachers"> & {
  profile: Pick<Tables<"profiles">, "id" | "full_name" | "email"> | null;
};
/** `id` is the invited profile's id (see the §5.4 invite pattern) — the
 * action layer supplies it after `inviteUserByEmail`, never generated here. */
export type NewTeacherInput = Omit<TablesInsert<"teachers">, "school_id">;
export type UpdateTeacherInput = Partial<Omit<TablesInsert<"teachers">, "id" | "school_id">>;

const RESOURCE = "Teacher";
const SELECT_WITH_PROFILE = "*, profile:profiles(id, full_name, email)";

export const teachersRepo = {
  async list(
    schoolId: string,
    opts: { page: number; pageSize: number; search?: string; status?: Tables<"teachers">["status"] },
  ): Promise<Paginated<Teacher>> {
    const supabase = await createClient();
    const [from, to] = rangeFor(opts);

    let query = supabase
      .from("teachers")
      .select(SELECT_WITH_PROFILE, { count: "exact" })
      .eq("school_id", schoolId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .range(from, to);

    if (opts.status) {
      query = query.eq("status", opts.status);
    }

    const { data, error, count } = await query;
    if (error) mapPostgresError(error, RESOURCE);

    let rows = (data ?? []) as unknown as Teacher[];
    if (opts.search) {
      const needle = opts.search.toLowerCase();
      rows = rows.filter(
        (t) =>
          t.profile?.full_name?.toLowerCase().includes(needle) ||
          t.profile?.email?.toLowerCase().includes(needle),
      );
    }

    return toPaginated(rows, count, opts);
  },

  async getById(schoolId: string, id: string): Promise<Teacher> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("teachers")
      .select(SELECT_WITH_PROFILE)
      .eq("school_id", schoolId)
      .eq("id", id)
      .maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!data) throw new NotFoundError(RESOURCE);
    return data as unknown as Teacher;
  },

  async create(schoolId: string, data: NewTeacherInput): Promise<Teacher> {
    const supabase = await createClient();
    const { data: created, error } = await supabase
      .from("teachers")
      .insert({ ...data, school_id: schoolId })
      .select(SELECT_WITH_PROFILE)
      .single();
    if (error) mapPostgresError(error, RESOURCE);
    return created as unknown as Teacher;
  },

  async update(schoolId: string, id: string, data: UpdateTeacherInput): Promise<Teacher> {
    const supabase = await createClient();
    const { data: updated, error } = await supabase
      .from("teachers")
      .update(data)
      .eq("school_id", schoolId)
      .eq("id", id)
      .select(SELECT_WITH_PROFILE)
      .maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!updated) throw new NotFoundError(RESOURCE);
    return updated as unknown as Teacher;
  },

  async softDelete(schoolId: string, id: string): Promise<void> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("teachers")
      .update({ deleted_at: new Date().toISOString() })
      .eq("school_id", schoolId)
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!data) throw new NotFoundError(RESOURCE);
  },
};
