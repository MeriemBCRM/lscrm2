import { requirePermission } from "@/lib/auth/guards";
import { ForbiddenError } from "@/lib/errors";
import { attendanceRepo, type AttendanceRecord } from "@/lib/db/repositories/attendance.repo";
import { sessionsRepo } from "@/lib/db/repositories/sessions.repo";
import { studentsRepo } from "@/lib/db/repositories/students.repo";
import { parentStudentsRepo } from "@/lib/db/repositories/parent-students.repo";
import type { Tables } from "@/types/database.generated";

/** Matches `features/attendance/components/attendance-types.ts`'s
 * `AttendanceRosterEntry`. */
export type AttendanceRosterEntry = {
  student_id: string;
  student_name: string;
  status: Tables<"attendance">["status"] | null;
  notes: string | null;
};

/** Matches `features/attendance/components/attendance-history-table.tsx`'s
 * `AttendanceHistoryEntry`. */
export type AttendanceHistoryEntry = {
  id: string;
  course_title: string;
  session_start_at: string;
  status: Tables<"attendance">["status"];
  notes: string | null;
};

function toHistoryEntry(r: AttendanceRecord): AttendanceHistoryEntry {
  return {
    id: r.id,
    course_title: r.session?.course?.title ?? "Unknown course",
    session_start_at: r.session?.start_at ?? r.marked_at,
    status: r.status,
    notes: r.notes,
  };
}

/**
 * Roster (from `sessionsRepo.getRoster`) left-joined with any existing
 * attendance marks for the session — a student with no mark yet gets
 * `status: null`, which the UI renders as "not marked". Bare array — the
 * roster for a single session is inherently bounded by course capacity.
 */
export async function getAttendanceForSession(sessionId: string): Promise<AttendanceRosterEntry[]> {
  const actor = await requirePermission("attendance:view");
  const schoolId = actor.schoolId!;

  const [roster, marks] = await Promise.all([
    sessionsRepo.getRoster(schoolId, sessionId),
    attendanceRepo.listForSession(schoolId, sessionId),
  ]);

  const marksByStudentId = new Map(marks.map((m) => [m.student_id, m]));

  return roster.map((entry) => {
    const mark = marksByStudentId.get(entry.student.id);
    return {
      student_id: entry.student.id,
      student_name: `${entry.student.first_name} ${entry.student.last_name}`,
      status: mark?.status ?? null,
      notes: mark?.notes ?? null,
    };
  });
}

/**
 * `attendance:view` is the one permission every role legitimately has
 * (CONTRACTS.md §5.6), so this uses `requirePermission` directly. Access
 * to the specific `studentId` requested is then checked per role:
 * - STUDENT: only their own resolved student id.
 * - PARENT: only a linked child.
 * - SCHOOL_ADMIN/TEACHER: any student in their school (repo is still
 *   `schoolId`-scoped regardless).
 */
export async function listAttendanceForStudent(studentId: string, opts: { page: number }) {
  const actor = await requirePermission("attendance:view");
  const schoolId = actor.schoolId!;

  if (actor.role === "STUDENT") {
    const self = await studentsRepo.getByProfileId(schoolId, actor.id);
    if (!self || self.id !== studentId) throw new ForbiddenError("attendance:view");
  } else if (actor.role === "PARENT") {
    const links = await parentStudentsRepo.listForParent(actor.id);
    if (!links.some((l) => l.student_id === studentId)) throw new ForbiddenError("attendance:view");
  }

  const result = await attendanceRepo.listForStudent(schoolId, studentId, { ...opts, pageSize: 20 });
  return { ...result, data: result.data.map(toHistoryEntry) };
}
