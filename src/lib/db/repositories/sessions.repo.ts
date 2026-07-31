import { createClient } from "@/lib/db/supabase/server";
import { NotFoundError } from "@/lib/errors";
import type { Tables, TablesInsert } from "@/types/database.generated";

import { mapPostgresError } from "./postgres-error";
import { rangeFor, toPaginated, type Paginated } from "./types";

export type Session = Tables<"sessions"> & {
  course: Pick<Tables<"courses">, "id" | "title" | "language" | "level"> | null;
  teacher: Pick<Tables<"profiles">, "id" | "full_name"> | null;
};
export type NewSessionInput = Omit<TablesInsert<"sessions">, "school_id" | "id">;
export type UpdateSessionInput = Partial<Omit<TablesInsert<"sessions">, "id" | "school_id">>;
export type RosterEntry = {
  enrollmentId: string;
  enrollmentStatus: Tables<"enrollments">["status"];
  student: Pick<Tables<"students">, "id" | "first_name" | "last_name" | "student_number">;
};

const RESOURCE = "Session";
const SELECT_WITH_RELATIONS = `
  *,
  course:courses(id, title, language, level),
  teacher:profiles(id, full_name)
`;

export const sessionsRepo = {
  async list(
    schoolId: string,
    opts: {
      page: number;
      pageSize: number;
      courseId?: string;
      teacherId?: string;
      from?: string;
      to?: string;
    },
  ): Promise<Paginated<Session>> {
    const supabase = await createClient();
    const [from, to] = rangeFor(opts);

    let query = supabase
      .from("sessions")
      .select(SELECT_WITH_RELATIONS, { count: "exact" })
      .eq("school_id", schoolId)
      .order("start_at", { ascending: true })
      .range(from, to);

    if (opts.courseId) query = query.eq("course_id", opts.courseId);
    if (opts.teacherId) query = query.eq("teacher_id", opts.teacherId);
    if (opts.from) query = query.gte("start_at", opts.from);
    if (opts.to) query = query.lte("start_at", opts.to);

    const { data, error, count } = await query;
    if (error) mapPostgresError(error, RESOURCE);

    return toPaginated(data as unknown as Session[], count, opts);
  },

  async getById(schoolId: string, id: string): Promise<Session> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("sessions")
      .select(SELECT_WITH_RELATIONS)
      .eq("school_id", schoolId)
      .eq("id", id)
      .maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!data) throw new NotFoundError(RESOURCE);
    return data as unknown as Session;
  },

  /** `EXCLUDE` constraint violations (`sessions_no_teacher_overlap` /
   * `sessions_no_room_overlap`) surface as a readable `ConflictError` via
   * `mapPostgresError`'s `23P01` case. */
  async create(schoolId: string, data: NewSessionInput): Promise<Session> {
    const supabase = await createClient();
    const { data: created, error } = await supabase
      .from("sessions")
      .insert({ ...data, school_id: schoolId })
      .select(SELECT_WITH_RELATIONS)
      .single();
    if (error) mapPostgresError(error, RESOURCE);
    return created as unknown as Session;
  },

  async update(schoolId: string, id: string, data: UpdateSessionInput): Promise<Session> {
    const supabase = await createClient();
    const { data: updated, error } = await supabase
      .from("sessions")
      .update(data)
      .eq("school_id", schoolId)
      .eq("id", id)
      .select(SELECT_WITH_RELATIONS)
      .maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!updated) throw new NotFoundError(RESOURCE);
    return updated as unknown as Session;
  },

  /** Sets `status = 'cancelled'` and records why — never deletes the row
   * (CONTRACTS.md §7.1). */
  async cancel(schoolId: string, id: string, reason: string): Promise<Session> {
    const supabase = await createClient();
    const { data: updated, error } = await supabase
      .from("sessions")
      .update({ status: "cancelled", cancellation_reason: reason })
      .eq("school_id", schoolId)
      .eq("id", id)
      .select(SELECT_WITH_RELATIONS)
      .maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!updated) throw new NotFoundError(RESOURCE);
    return updated as unknown as Session;
  },

  /**
   * The roster for a session: active enrollments in the session's course
   * for whichever term's date range contains the session's date — sessions
   * don't carry `term_id` directly, only `course_id` + `start_at`, so the
   * term is inferred from the session's date. Returns `[]` if no term
   * covers that date (documented as a reasonable edge case, not an error).
   */
  async getRoster(schoolId: string, sessionId: string): Promise<RosterEntry[]> {
    const supabase = await createClient();

    const { data: session, error: sessionError } = await supabase
      .from("sessions")
      .select("id, course_id, start_at")
      .eq("school_id", schoolId)
      .eq("id", sessionId)
      .maybeSingle();
    if (sessionError) mapPostgresError(sessionError, RESOURCE);
    if (!session) throw new NotFoundError(RESOURCE);

    const sessionDate = session.start_at.slice(0, 10);
    const { data: term, error: termError } = await supabase
      .from("terms")
      .select("id")
      .eq("school_id", schoolId)
      .lte("start_date", sessionDate)
      .gte("end_date", sessionDate)
      .maybeSingle();
    if (termError) mapPostgresError(termError, RESOURCE);
    if (!term) return [];

    const { data: enrollments, error: enrollmentsError } = await supabase
      .from("enrollments")
      .select("id, status, student:students(id, first_name, last_name, student_number)")
      .eq("school_id", schoolId)
      .eq("course_id", session.course_id)
      .eq("term_id", term.id)
      .neq("status", "cancelled")
      .order("enrolled_at", { ascending: true })
      .range(0, 499);
    if (enrollmentsError) mapPostgresError(enrollmentsError, RESOURCE);

    return ((enrollments ?? []) as unknown as Array<{
      id: string;
      status: Tables<"enrollments">["status"];
      student: RosterEntry["student"];
    }>).map((row) => ({ enrollmentId: row.id, enrollmentStatus: row.status, student: row.student }));
  },
};
