import { unstable_cache } from "next/cache";

import { requirePermission } from "@/lib/auth/guards";
import { NotFoundError } from "@/lib/errors";
import {
  sessionsRepo,
  type Session as RepoSession,
  type RosterEntry,
} from "@/lib/db/repositories/sessions.repo";
import type { Tables } from "@/types/database.generated";

const tag = (schoolId: string) => `sessions:${schoolId}`;

/** Flattened for the UI — see `features/sessions/components/session-types.ts`. */
export type FlatSession = {
  id: string;
  school_id: string;
  course_id: string;
  course_title: string;
  teacher_id: string | null;
  teacher_name: string | null;
  start_at: string;
  end_at: string;
  status: Tables<"sessions">["status"];
  room: string | null;
  cancellation_reason: string | null;
  created_at: string;
  updated_at: string;
};

export function flatten(s: RepoSession): FlatSession {
  return {
    id: s.id,
    school_id: s.school_id,
    course_id: s.course_id,
    course_title: s.course?.title ?? "Unknown course",
    teacher_id: s.teacher_id,
    teacher_name: s.teacher?.full_name ?? null,
    start_at: s.start_at,
    end_at: s.end_at,
    status: s.status,
    room: s.room,
    cancellation_reason: s.cancellation_reason,
    created_at: s.created_at,
    updated_at: s.updated_at,
  };
}

/** TEACHER is always self-scoped to `teacher_id = self`, regardless of any
 * `teacherId` passed in — see the `/teacher/*` call sites. `page`/`pageSize`
 * is capped at 20 (CONTRACTS.md §7); a date range with more sessions than
 * that is truncated for calendar/timetable views, a known limitation. */
export async function listSessions(opts: {
  page: number;
  from: string;
  to: string;
  courseId?: string;
  teacherId?: string;
}) {
  const actor = await requirePermission("sessions:view");
  const schoolId = actor.schoolId!;
  const teacherId = actor.role === "TEACHER" ? actor.id : opts.teacherId;

  const result = await unstable_cache(
    () =>
      sessionsRepo.list(schoolId, {
        page: opts.page,
        pageSize: 20,
        courseId: opts.courseId,
        teacherId,
        from: opts.from,
        to: opts.to,
      }),
    ["sessions", schoolId, String(opts.page), opts.from, opts.to, opts.courseId ?? "", teacherId ?? ""],
    { tags: [tag(schoolId)] },
  )();

  return { ...result, data: result.data.map(flatten) };
}

/** Returns `null` rather than throwing so detail pages can `notFound()`. */
export async function getSessionById(id: string): Promise<FlatSession | null> {
  const actor = await requirePermission("sessions:view");
  const schoolId = actor.schoolId!;
  try {
    const session = await unstable_cache(
      () => sessionsRepo.getById(schoolId, id),
      ["sessions", "byId", schoolId, id],
      { tags: [tag(schoolId)] },
    )();
    return flatten(session);
  } catch (e) {
    if (e instanceof NotFoundError) return null;
    throw e;
  }
}

/** Joined enrollments for the session's course + term, for the attendance UI. */
export async function getSessionRoster(sessionId: string): Promise<RosterEntry[]> {
  const actor = await requirePermission("sessions:view");
  return sessionsRepo.getRoster(actor.schoolId!, sessionId);
}
