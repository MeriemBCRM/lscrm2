"use server";

import { revalidateTag } from "next/cache";

import { requirePermission } from "@/lib/auth/guards";
import { sessionsRepo } from "@/lib/db/repositories/sessions.repo";
import { type ActionResult, ok, toActionError } from "@/lib/errors";
import { parseInput } from "@/lib/domain/validation";

import { flatten, type FlatSession } from "../queries/sessions";
import { cancelSessionSchema, createSessionSchema, updateSessionSchema } from "../schemas/session";

const tag = (schoolId: string) => `sessions:${schoolId}`;

/** `EXCLUDE` constraint violations (teacher/room double-booking) surface as
 * a readable `ConflictError` via `sessionsRepo.create` -> `mapPostgresError`. */
export async function createSession(raw: unknown): Promise<ActionResult<FlatSession>> {
  try {
    const actor = await requirePermission("sessions:create");
    const input = parseInput(createSessionSchema, raw);
    const session = await sessionsRepo.create(actor.schoolId!, {
      course_id: input.course_id,
      teacher_id: input.teacher_id,
      start_at: input.start_at,
      end_at: input.end_at,
      room: input.room || null,
    });
    revalidateTag(tag(actor.schoolId!), "max");
    return ok(flatten(session));
  } catch (e) {
    return toActionError(e);
  }
}

/** SCHOOL_ADMIN or the session's own teacher (RLS-enforced). */
export async function updateSession(raw: unknown): Promise<ActionResult<FlatSession>> {
  try {
    const actor = await requirePermission("sessions:edit");
    const input = parseInput(updateSessionSchema, raw);
    const session = await sessionsRepo.update(actor.schoolId!, input.id, {
      course_id: input.data.course_id,
      teacher_id: input.data.teacher_id,
      start_at: input.data.start_at,
      end_at: input.data.end_at,
      room: input.data.room || null,
    });
    revalidateTag(tag(actor.schoolId!), "max");
    return ok(flatten(session));
  } catch (e) {
    return toActionError(e);
  }
}

/** Sets `status = 'cancelled'` and records why — never deletes the row. */
export async function cancelSession(raw: unknown): Promise<ActionResult<FlatSession>> {
  try {
    const actor = await requirePermission("sessions:edit");
    const input = parseInput(cancelSessionSchema, raw);
    const session = await sessionsRepo.cancel(actor.schoolId!, input.id, input.reason);
    revalidateTag(tag(actor.schoolId!), "max");
    return ok(flatten(session));
  } catch (e) {
    return toActionError(e);
  }
}
