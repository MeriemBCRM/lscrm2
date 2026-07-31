import { createClient } from "@/lib/db/supabase/server";
import { NotFoundError } from "@/lib/errors";
import type { Tables, TablesInsert } from "@/types/database.generated";

import { mapPostgresError } from "./postgres-error";
import { rangeFor, toPaginated, type Paginated } from "./types";

export type Enrollment = Tables<"enrollments"> & {
  student: Pick<Tables<"students">, "id" | "first_name" | "last_name" | "student_number"> | null;
  course: Pick<Tables<"courses">, "id" | "title" | "language" | "level" | "price"> | null;
  term: Pick<Tables<"terms">, "id" | "name"> | null;
};
export type NewEnrollmentInput = Omit<
  TablesInsert<"enrollments">,
  "school_id" | "id" | "created_at" | "updated_at"
>;

const RESOURCE = "Enrollment";
const SELECT_WITH_RELATIONS = `
  *,
  student:students(id, first_name, last_name, student_number),
  course:courses(id, title, language, level, price),
  term:terms(id, name)
`;

export const enrollmentsRepo = {
  async list(
    schoolId: string,
    opts: {
      page: number;
      pageSize: number;
      courseId?: string;
      studentId?: string;
      termId?: string;
      status?: Tables<"enrollments">["status"];
    },
  ): Promise<Paginated<Enrollment>> {
    const supabase = await createClient();
    const [from, to] = rangeFor(opts);

    let query = supabase
      .from("enrollments")
      .select(SELECT_WITH_RELATIONS, { count: "exact" })
      .eq("school_id", schoolId)
      .order("enrolled_at", { ascending: false })
      .range(from, to);

    if (opts.courseId) query = query.eq("course_id", opts.courseId);
    if (opts.studentId) query = query.eq("student_id", opts.studentId);
    if (opts.termId) query = query.eq("term_id", opts.termId);
    if (opts.status) query = query.eq("status", opts.status);

    const { data, error, count } = await query;
    if (error) mapPostgresError(error, RESOURCE);

    return toPaginated(data as unknown as Enrollment[], count, opts);
  },

  async getById(schoolId: string, id: string): Promise<Enrollment> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("enrollments")
      .select(SELECT_WITH_RELATIONS)
      .eq("school_id", schoolId)
      .eq("id", id)
      .maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!data) throw new NotFoundError(RESOURCE);
    return data as unknown as Enrollment;
  },

  /** Callers must pass `price_snapshot` captured from `courses.price` at
   * call time (CONTRACTS.md §5.2/§7.1) — a later course price change must
   * never retroactively alter it. Capacity-trigger violations surface as a
   * `ConflictError` via `mapPostgresError`'s `P0001` case. */
  async create(schoolId: string, data: NewEnrollmentInput): Promise<Enrollment> {
    const supabase = await createClient();
    const { data: created, error } = await supabase
      .from("enrollments")
      .insert({ ...data, school_id: schoolId })
      .select(SELECT_WITH_RELATIONS)
      .single();
    if (error) mapPostgresError(error, RESOURCE);
    return created as unknown as Enrollment;
  },

  async updateStatus(
    schoolId: string,
    id: string,
    status: Tables<"enrollments">["status"],
    completedAt?: string | null,
  ): Promise<Enrollment> {
    const supabase = await createClient();
    const { data: updated, error } = await supabase
      .from("enrollments")
      .update({ status, ...(completedAt !== undefined ? { completed_at: completedAt } : {}) })
      .eq("school_id", schoolId)
      .eq("id", id)
      .select(SELECT_WITH_RELATIONS)
      .maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!updated) throw new NotFoundError(RESOURCE);
    return updated as unknown as Enrollment;
  },

  async delete(schoolId: string, id: string): Promise<void> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("enrollments")
      .delete()
      .eq("school_id", schoolId)
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!data) throw new NotFoundError(RESOURCE);
  },
};
