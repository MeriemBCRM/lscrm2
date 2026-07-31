"use server";

import { revalidateTag } from "next/cache";
import { z } from "zod";

import { requirePermission } from "@/lib/auth/guards";
import { coursesRepo } from "@/lib/db/repositories/courses.repo";
import { enrollmentsRepo } from "@/lib/db/repositories/enrollments.repo";
import { type ActionResult, ok, toActionError } from "@/lib/errors";
import { parseInput } from "@/lib/domain/validation";

import { flatten, type FlatEnrollment } from "../queries/enrollments";
import { createEnrollmentSchema, updateEnrollmentStatusSchema } from "../schemas/enrollment";

const tag = (schoolId: string) => `enrollments:${schoolId}`;

/**
 * Captures `price_snapshot` from `courses.price` at call time — a later
 * course price change must never retroactively alter it (CONTRACTS.md
 * §5.2). The capacity trigger's rejection surfaces as a readable
 * `ConflictError` via `enrollmentsRepo.create` -> `mapPostgresError`.
 */
export async function createEnrollment(raw: unknown): Promise<ActionResult<FlatEnrollment>> {
  try {
    const actor = await requirePermission("enrollments:create");
    const input = parseInput(createEnrollmentSchema, raw);

    const course = await coursesRepo.getById(actor.schoolId!, input.course_id);

    const enrollment = await enrollmentsRepo.create(actor.schoolId!, {
      student_id: input.student_id,
      course_id: input.course_id,
      term_id: input.term_id,
      price_snapshot: course.price,
    });

    revalidateTag(tag(actor.schoolId!), "max");
    return ok(flatten(enrollment));
  } catch (e) {
    return toActionError(e);
  }
}

export async function updateEnrollmentStatus(raw: unknown): Promise<ActionResult<FlatEnrollment>> {
  try {
    const actor = await requirePermission("enrollments:edit");
    const input = parseInput(updateEnrollmentStatusSchema, raw);
    const completedAt = input.status === "completed" ? new Date().toISOString() : undefined;
    const enrollment = await enrollmentsRepo.updateStatus(actor.schoolId!, input.id, input.status, completedAt);
    revalidateTag(tag(actor.schoolId!), "max");
    return ok(flatten(enrollment));
  } catch (e) {
    return toActionError(e);
  }
}

export async function deleteEnrollment(id: string): Promise<ActionResult<null>> {
  try {
    const actor = await requirePermission("enrollments:delete");
    const enrollmentId = parseInput(z.string().uuid(), id);
    await enrollmentsRepo.delete(actor.schoolId!, enrollmentId);
    revalidateTag(tag(actor.schoolId!), "max");
    return ok(null);
  } catch (e) {
    return toActionError(e);
  }
}
