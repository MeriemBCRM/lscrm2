import { unstable_cache } from "next/cache";

import { requirePermission } from "@/lib/auth/guards";
import { NotFoundError } from "@/lib/errors";
import { coursesRepo, type Course as RepoCourse } from "@/lib/db/repositories/courses.repo";
import type { Tables } from "@/types/database.generated";

const tag = (schoolId: string) => `courses:${schoolId}`;

/** Flattened for the UI — see `features/courses/components/course-types.ts`. */
export type FlatCourse = {
  id: string;
  school_id: string;
  title: string;
  language: string;
  level: string;
  duration_weeks: number;
  price: number;
  teacher_id: string | null;
  teacher_name: string | null;
  capacity: number;
  status: Tables<"courses">["status"];
  created_at: string;
  updated_at: string;
};

export function flatten(c: RepoCourse): FlatCourse {
  return {
    id: c.id,
    school_id: c.school_id,
    title: c.title,
    language: c.language,
    level: c.level,
    duration_weeks: c.duration_weeks,
    price: c.price,
    teacher_id: c.teacher_id,
    teacher_name: c.teacher?.full_name ?? c.teacher?.email ?? null,
    capacity: c.capacity,
    status: c.status,
    created_at: c.created_at,
    updated_at: c.updated_at,
  };
}

/** TEACHER is always self-scoped to `teacher_id = self`, regardless of any
 * `teacherId` the caller passes — see `features/courses/queries/courses.ts`
 * call sites under `/teacher/*`. */
export async function listCourses(opts: {
  page: number;
  search?: string;
  status?: Tables<"courses">["status"];
  teacherId?: string;
}) {
  const actor = await requirePermission("courses:view");
  const schoolId = actor.schoolId!;
  const scopedOpts = actor.role === "TEACHER" ? { ...opts, teacherId: actor.id } : opts;

  const result = await unstable_cache(
    () => coursesRepo.list(schoolId, { ...scopedOpts, pageSize: 20 }),
    [
      "courses",
      schoolId,
      String(scopedOpts.page),
      scopedOpts.search ?? "",
      scopedOpts.status ?? "",
      scopedOpts.teacherId ?? "",
    ],
    { tags: [tag(schoolId)] },
  )();
  return { ...result, data: result.data.map(flatten) };
}

/** Returns `null` rather than throwing so detail pages can `notFound()`. */
export async function getCourseById(id: string): Promise<FlatCourse | null> {
  const actor = await requirePermission("courses:view");
  const schoolId = actor.schoolId!;
  try {
    const course = await unstable_cache(
      () => coursesRepo.getById(schoolId, id),
      ["courses", "byId", schoolId, id],
      { tags: [tag(schoolId)] },
    )();
    return flatten(course);
  } catch (e) {
    if (e instanceof NotFoundError) return null;
    throw e;
  }
}
