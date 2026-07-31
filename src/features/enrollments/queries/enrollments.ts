import { unstable_cache } from "next/cache";

import { requireUser } from "@/lib/auth/guards";
import { hasPermission } from "@/lib/auth/permissions";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import {
  enrollmentsRepo,
  type Enrollment as RepoEnrollment,
} from "@/lib/db/repositories/enrollments.repo";
import { studentsRepo } from "@/lib/db/repositories/students.repo";
import { parentStudentsRepo } from "@/lib/db/repositories/parent-students.repo";
import { toPaginated } from "@/lib/db/repositories/types";
import type { Tables } from "@/types/database.generated";

const tag = (schoolId: string) => `enrollments:${schoolId}`;

/** Flattened for the UI — see `features/enrollments/components/enrollment-types.ts`. */
export type FlatEnrollment = {
  id: string;
  school_id: string;
  student_id: string;
  student_name: string;
  course_id: string;
  course_title: string;
  term_id: string;
  term_name: string;
  status: Tables<"enrollments">["status"];
  price_snapshot: number;
  enrolled_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export function flatten(e: RepoEnrollment): FlatEnrollment {
  return {
    id: e.id,
    school_id: e.school_id,
    student_id: e.student_id,
    student_name: e.student ? `${e.student.first_name} ${e.student.last_name}` : "Unknown student",
    course_id: e.course_id,
    course_title: e.course?.title ?? "Unknown course",
    term_id: e.term_id,
    term_name: e.term?.name ?? "Unknown term",
    status: e.status,
    price_snapshot: e.price_snapshot,
    enrolled_at: e.enrolled_at,
    completed_at: e.completed_at,
    created_at: e.created_at,
    updated_at: e.updated_at,
  };
}

type ListOpts = {
  page: number;
  courseId?: string;
  studentId?: string;
  termId?: string;
  status?: Tables<"enrollments">["status"];
};

/**
 * `permissions.ts` has no `"enrollments:view"` entry for STUDENT or PARENT
 * (a gap noted in the final report) even though RLS and CONTRACTS.md §8.3
 * both expect self-service enrollment views for both roles — so this uses
 * `requireUser()` + a manual per-role branch instead of `requirePermission`.
 * SCHOOL_ADMIN/TEACHER still go through the real permission table.
 */
export async function listEnrollments(opts: ListOpts) {
  const actor = await requireUser();
  const schoolId = actor.schoolId!;
  const empty = () => toPaginated<FlatEnrollment>([], 0, { page: opts.page, pageSize: 20 });

  if (actor.role === "SCHOOL_ADMIN" || actor.role === "TEACHER") {
    if (!hasPermission(actor.role, "enrollments:view")) throw new ForbiddenError("enrollments:view");
    return listScoped(schoolId, opts);
  }

  if (actor.role === "STUDENT") {
    const self = await studentsRepo.getByProfileId(schoolId, actor.id);
    if (!self) return empty();
    return listScoped(schoolId, { ...opts, studentId: self.id });
  }

  if (actor.role === "PARENT") {
    if (!opts.studentId) return empty();
    const links = await parentStudentsRepo.listForParent(actor.id);
    const allowed = links.some((l) => l.student_id === opts.studentId);
    if (!allowed) throw new ForbiddenError("enrollments:view");
    return listScoped(schoolId, opts);
  }

  throw new ForbiddenError("enrollments:view");
}

async function listScoped(schoolId: string, opts: ListOpts) {
  const result = await unstable_cache(
    () => enrollmentsRepo.list(schoolId, { ...opts, pageSize: 20 }),
    [
      "enrollments",
      schoolId,
      String(opts.page),
      opts.courseId ?? "",
      opts.studentId ?? "",
      opts.termId ?? "",
      opts.status ?? "",
    ],
    { tags: [tag(schoolId)] },
  )();
  return { ...result, data: result.data.map(flatten) };
}

/** Returns `null` rather than throwing so detail pages can `notFound()`. */
export async function getEnrollmentById(id: string): Promise<FlatEnrollment | null> {
  const actor = await requireUser();
  if (!(actor.role === "SCHOOL_ADMIN" || actor.role === "TEACHER")) {
    throw new ForbiddenError("enrollments:view");
  }
  const schoolId = actor.schoolId!;
  try {
    const enrollment = await unstable_cache(
      () => enrollmentsRepo.getById(schoolId, id),
      ["enrollments", "byId", schoolId, id],
      { tags: [tag(schoolId)] },
    )();
    return flatten(enrollment);
  } catch (e) {
    if (e instanceof NotFoundError) return null;
    throw e;
  }
}
