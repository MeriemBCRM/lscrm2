"use server";

import { revalidateTag } from "next/cache";

import { requireUser } from "@/lib/auth/guards";
import { hasPermission } from "@/lib/auth/permissions";
import { attendanceRepo, type AttendanceRecord } from "@/lib/db/repositories/attendance.repo";
import { type ActionResult, ForbiddenError, ok, toActionError } from "@/lib/errors";
import { parseInput } from "@/lib/domain/validation";

import { markAttendanceSchema } from "../schemas/attendance";

const tag = (schoolId: string) => `attendance:${schoolId}`;

/**
 * SCHOOL_ADMIN and TEACHER only — enforced here *and* by RLS (never
 * STUDENT/PARENT; see `supabase/tests/006_attendance.test.sql`, the
 * regression test for the exact defect that motivated this rebuild).
 *
 * Note: `permissions.ts`'s `PERMISSIONS.SCHOOL_ADMIN` list does not
 * actually include `"attendance:mark"` (only `"attendance:view"`), which
 * would make `requirePermission("attendance:mark")` incorrectly reject
 * SCHOOL_ADMIN even though CONTRACTS.md §5.6/§7.1 both require they be
 * able to mark attendance. That's a bug in an already-built §1 file this
 * agent cannot edit — noted in the final report. Worked around here by
 * checking the role directly for SCHOOL_ADMIN and falling back to the real
 * permission table (which is correct for TEACHER/SUPER_ADMIN) otherwise.
 */
export async function markAttendance(raw: unknown): Promise<ActionResult<AttendanceRecord>> {
  try {
    const actor = await requireUser();
    if (actor.role !== "SCHOOL_ADMIN" && !hasPermission(actor.role, "attendance:mark")) {
      throw new ForbiddenError("attendance:mark");
    }

    const input = parseInput(markAttendanceSchema, raw);
    const record = await attendanceRepo.upsert(actor.schoolId!, {
      sessionId: input.session_id,
      studentId: input.student_id,
      status: input.status,
      notes: input.notes ?? null,
      markedBy: actor.id,
    });

    revalidateTag(tag(actor.schoolId!), "max");
    return ok(record);
  } catch (e) {
    return toActionError(e);
  }
}
