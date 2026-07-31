import { createClient } from "@/lib/db/supabase/server";
import { NotFoundError } from "@/lib/errors";
import type { Tables } from "@/types/database.generated";

import { mapPostgresError } from "./postgres-error";
import { rangeFor, toPaginated, type Paginated } from "./types";

export type AttendanceRecord = Tables<"attendance"> & {
  student: Pick<Tables<"students">, "id" | "first_name" | "last_name" | "student_number"> | null;
  session:
    | (Pick<Tables<"sessions">, "id" | "start_at"> & {
        course: Pick<Tables<"courses">, "id" | "title"> | null;
      })
    | null;
};
export type MarkAttendanceInput = {
  sessionId: string;
  studentId: string;
  status: Tables<"attendance">["status"];
  notes?: string | null;
  markedBy: string;
};

const RESOURCE = "Attendance record";
const SELECT_WITH_RELATIONS = `
  *,
  student:students(id, first_name, last_name, student_number),
  session:sessions(id, start_at, course:courses(id, title))
`;

export const attendanceRepo = {
  async listForSession(schoolId: string, sessionId: string): Promise<AttendanceRecord[]> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("attendance")
      .select(SELECT_WITH_RELATIONS)
      .eq("school_id", schoolId)
      .eq("session_id", sessionId)
      .range(0, 499);
    if (error) mapPostgresError(error, RESOURCE);
    return (data ?? []) as unknown as AttendanceRecord[];
  },

  async listForStudent(
    schoolId: string,
    studentId: string,
    opts: { page: number; pageSize: number },
  ): Promise<Paginated<AttendanceRecord>> {
    const supabase = await createClient();
    const [from, to] = rangeFor(opts);
    const { data, error, count } = await supabase
      .from("attendance")
      .select(SELECT_WITH_RELATIONS, { count: "exact" })
      .eq("school_id", schoolId)
      .eq("student_id", studentId)
      .order("marked_at", { ascending: false })
      .range(from, to);
    if (error) mapPostgresError(error, RESOURCE);
    return toPaginated(data as unknown as AttendanceRecord[], count, opts);
  },

  /** Upserts on `(session_id, student_id)` — re-marking a student for the
   * same session updates the existing row instead of erroring on the
   * unique constraint (CONTRACTS.md §7.1). */
  async upsert(schoolId: string, input: MarkAttendanceInput): Promise<AttendanceRecord> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("attendance")
      .upsert(
        {
          school_id: schoolId,
          session_id: input.sessionId,
          student_id: input.studentId,
          status: input.status,
          notes: input.notes ?? null,
          marked_by: input.markedBy,
          marked_at: new Date().toISOString(),
        },
        { onConflict: "session_id,student_id" },
      )
      .select(SELECT_WITH_RELATIONS)
      .single();
    if (error) mapPostgresError(error, RESOURCE);
    return data as unknown as AttendanceRecord;
  },

  async getById(schoolId: string, id: string): Promise<AttendanceRecord> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("attendance")
      .select(SELECT_WITH_RELATIONS)
      .eq("school_id", schoolId)
      .eq("id", id)
      .maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!data) throw new NotFoundError(RESOURCE);
    return data as unknown as AttendanceRecord;
  },
};
