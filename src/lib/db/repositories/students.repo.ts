import { createClient } from "@/lib/db/supabase/server";
import { NotFoundError } from "@/lib/errors";
import type { Tables, TablesInsert } from "@/types/database.generated";

import { mapPostgresError } from "./postgres-error";
import { rangeFor, toPaginated, type Paginated } from "./types";

export type Student = Tables<"students">;
export type NewStudentInput = Omit<TablesInsert<"students">, "school_id" | "student_number" | "id">;
export type UpdateStudentInput = Partial<NewStudentInput>;

const RESOURCE = "Student";

export const studentsRepo = {
  async list(
    schoolId: string,
    opts: {
      page: number;
      pageSize: number;
      search?: string;
      status?: Student["status"];
      /** Restricts the list to a known set of ids — used for PARENT
       * self-scoping (their linked children only) at the query layer. */
      studentIds?: string[];
    },
  ): Promise<Paginated<Student>> {
    const supabase = await createClient();
    const [from, to] = rangeFor(opts);

    let query = supabase
      .from("students")
      .select("*", { count: "exact" })
      .eq("school_id", schoolId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .range(from, to);

    if (opts.search) {
      query = query.or(
        `first_name.ilike.%${opts.search}%,last_name.ilike.%${opts.search}%,student_number.ilike.%${opts.search}%,email.ilike.%${opts.search}%`,
      );
    }
    if (opts.status) {
      query = query.eq("status", opts.status);
    }
    if (opts.studentIds) {
      query = query.in("id", opts.studentIds.length > 0 ? opts.studentIds : ["00000000-0000-0000-0000-000000000000"]);
    }

    const { data, error, count } = await query;
    if (error) mapPostgresError(error, RESOURCE);

    return toPaginated(data, count, opts);
  },

  /** For self-lookup: "which `students` row is the currently authenticated
   * STUDENT?" Returns `null` rather than throwing — callers decide what an
   * absent self-record means for them. */
  async getByProfileId(schoolId: string, profileId: string): Promise<Student | null> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("students")
      .select("*")
      .eq("school_id", schoolId)
      .eq("profile_id", profileId)
      .maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    return data;
  },

  async getById(schoolId: string, id: string): Promise<Student> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("students")
      .select("*")
      .eq("school_id", schoolId)
      .eq("id", id)
      .maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!data) throw new NotFoundError(RESOURCE);
    return data;
  },

  /** Generates `student_number` via the per-school sequence (see
   * `next_student_number()` in the migrations) rather than accepting one. */
  async create(schoolId: string, data: NewStudentInput): Promise<Student> {
    const supabase = await createClient();

    const { data: studentNumber, error: seqError } = await supabase.rpc("next_student_number", {
      p_school_id: schoolId,
    });
    if (seqError) mapPostgresError(seqError, RESOURCE);

    const { data: created, error } = await supabase
      .from("students")
      .insert({ ...data, school_id: schoolId, student_number: studentNumber })
      .select("*")
      .single();
    if (error) mapPostgresError(error, RESOURCE);
    return created;
  },

  async update(schoolId: string, id: string, data: UpdateStudentInput): Promise<Student> {
    const supabase = await createClient();
    const { data: updated, error } = await supabase
      .from("students")
      .update(data)
      .eq("school_id", schoolId)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!updated) throw new NotFoundError(RESOURCE);
    return updated;
  },

  async softDelete(schoolId: string, id: string): Promise<void> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("students")
      .update({ deleted_at: new Date().toISOString() })
      .eq("school_id", schoolId)
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!data) throw new NotFoundError(RESOURCE);
  },
};
