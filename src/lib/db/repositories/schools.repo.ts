import { createClient } from "@/lib/db/supabase/server";
import { NotFoundError } from "@/lib/errors";
import type { Tables, TablesInsert, TablesUpdate } from "@/types/database.generated";

import { mapPostgresError } from "./postgres-error";
import { rangeFor, toPaginated, type Paginated } from "./types";

export type School = Tables<"schools">;
export type NewSchool = TablesInsert<"schools">;

const RESOURCE = "School";

/**
 * The one repository whose methods take the target school's own `id`
 * directly rather than a caller-scoping `schoolId` — there is no wider
 * tenant to scope by (CONTRACTS.md §6).
 */
export const schoolsRepo = {
  async list(opts: {
    page: number;
    pageSize: number;
    search?: string;
    status?: Tables<"schools">["status"];
  }): Promise<Paginated<School>> {
    const supabase = await createClient();
    const [from, to] = rangeFor(opts);

    let query = supabase
      .from("schools")
      .select("*", { count: "exact" })
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .range(from, to);

    if (opts.search) {
      query = query.or(`name.ilike.%${opts.search}%,slug.ilike.%${opts.search}%`);
    }
    if (opts.status) {
      query = query.eq("status", opts.status);
    }

    const { data, error, count } = await query;
    if (error) mapPostgresError(error, RESOURCE);

    return toPaginated(data, count, opts);
  },

  async getById(id: string): Promise<School> {
    const supabase = await createClient();
    const { data, error } = await supabase.from("schools").select("*").eq("id", id).maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!data) throw new NotFoundError(RESOURCE);
    return data;
  },

  async create(data: NewSchool): Promise<School> {
    const supabase = await createClient();
    const { data: created, error } = await supabase.from("schools").insert(data).select("*").single();
    if (error) mapPostgresError(error, RESOURCE);
    return created;
  },

  async update(id: string, data: TablesUpdate<"schools">): Promise<School> {
    const supabase = await createClient();
    const { data: updated, error } = await supabase
      .from("schools")
      .update(data)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!updated) throw new NotFoundError(RESOURCE);
    return updated;
  },

  async softDelete(id: string): Promise<void> {
    const supabase = await createClient();
    const { error, data } = await supabase
      .from("schools")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!data) throw new NotFoundError(RESOURCE);
  },
};
