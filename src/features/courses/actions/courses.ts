"use server";

import { revalidateTag } from "next/cache";
import { z } from "zod";

import { requirePermission } from "@/lib/auth/guards";
import { coursesRepo } from "@/lib/db/repositories/courses.repo";
import { type ActionResult, ok, toActionError } from "@/lib/errors";
import { parseInput } from "@/lib/domain/validation";

import { flatten, type FlatCourse } from "../queries/courses";
import { createCourseSchema, updateCourseSchema } from "../schemas/course";

const tag = (schoolId: string) => `courses:${schoolId}`;

export async function createCourse(raw: unknown): Promise<ActionResult<FlatCourse>> {
  try {
    const actor = await requirePermission("courses:create");
    const input = parseInput(createCourseSchema, raw);
    const course = await coursesRepo.create(actor.schoolId!, input);
    revalidateTag(tag(actor.schoolId!), "max");
    return ok(flatten(course));
  } catch (e) {
    return toActionError(e);
  }
}

/** SCHOOL_ADMIN or the assigned teacher (RLS-enforced — a TEACHER updating
 * a course that isn't theirs is filtered out by RLS and surfaces as
 * `NotFoundError`, never a silent success). */
export async function updateCourse(raw: unknown): Promise<ActionResult<FlatCourse>> {
  try {
    const actor = await requirePermission("courses:edit");
    const input = parseInput(updateCourseSchema, raw);
    const course = await coursesRepo.update(actor.schoolId!, input.id, input.data);
    revalidateTag(tag(actor.schoolId!), "max");
    return ok(flatten(course));
  } catch (e) {
    return toActionError(e);
  }
}

export async function softDeleteCourse(id: string): Promise<ActionResult<null>> {
  try {
    const actor = await requirePermission("courses:delete");
    const courseId = parseInput(z.string().uuid(), id);
    await coursesRepo.softDelete(actor.schoolId!, courseId);
    revalidateTag(tag(actor.schoolId!), "max");
    return ok(null);
  } catch (e) {
    return toActionError(e);
  }
}
