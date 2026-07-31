import { unstable_cache } from "next/cache";

import { requireUser } from "@/lib/auth/guards";
import { hasPermission } from "@/lib/auth/permissions";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import { studentsRepo, type Student } from "@/lib/db/repositories/students.repo";
import { parentStudentsRepo } from "@/lib/db/repositories/parent-students.repo";
import { toPaginated } from "@/lib/db/repositories/types";

const tag = (schoolId: string) => `students:${schoolId}`;

/**
 * SCHOOL_ADMIN/TEACHER get the normal school-scoped list. PARENT gets only
 * their linked children (via `parent_students`). STUDENT gets a
 * single-item list containing only their own record — `permissions.ts` has
 * no `"students:view"` entry for STUDENT at all (a gap noted in the final
 * report), but `/student/attendance` depends on `listStudents` resolving
 * "my own student id", so this branches on role via `requireUser()` rather
 * than `requirePermission()`.
 */
export async function listStudents(opts: {
  page: number;
  search?: string;
  status?: Student["status"];
}) {
  const actor = await requireUser();
  const schoolId = actor.schoolId!;
  const empty = () => toPaginated<Student>([], 0, { page: opts.page, pageSize: 20 });

  if (actor.role === "SCHOOL_ADMIN" || actor.role === "TEACHER") {
    if (!hasPermission(actor.role, "students:view")) throw new ForbiddenError("students:view");
    return unstable_cache(
      () => studentsRepo.list(schoolId, { ...opts, pageSize: 20 }),
      ["students", schoolId, String(opts.page), opts.search ?? "", opts.status ?? ""],
      { tags: [tag(schoolId)] },
    )();
  }

  if (actor.role === "PARENT") {
    const links = await parentStudentsRepo.listForParent(actor.id);
    const studentIds = links.map((l) => l.student_id);
    if (studentIds.length === 0) return empty();
    return studentsRepo.list(schoolId, { ...opts, pageSize: 20, studentIds });
  }

  if (actor.role === "STUDENT") {
    const self = await studentsRepo.getByProfileId(schoolId, actor.id);
    if (!self) return empty();
    return toPaginated([self], 1, { page: opts.page, pageSize: 20 });
  }

  throw new ForbiddenError("students:view");
}

/** Returns `null` rather than throwing so detail pages can `notFound()`. */
export async function getStudentById(id: string): Promise<Student | null> {
  const actor = await requireUser();
  if (!hasPermission(actor.role, "students:view") && actor.role !== "STUDENT") {
    throw new ForbiddenError("students:view");
  }
  const schoolId = actor.schoolId!;
  try {
    return await unstable_cache(
      () => studentsRepo.getById(schoolId, id),
      ["students", "byId", schoolId, id],
      { tags: [tag(schoolId)] },
    )();
  } catch (e) {
    if (e instanceof NotFoundError) return null;
    throw e;
  }
}
