import { unstable_cache } from "next/cache";

import { requirePermission } from "@/lib/auth/guards";
import { NotFoundError } from "@/lib/errors";
import { teachersRepo, type Teacher as RepoTeacher } from "@/lib/db/repositories/teachers.repo";
import type { Tables } from "@/types/database.generated";

const tag = (schoolId: string) => `teachers:${schoolId}`;

/** Flattened for the UI: `full_name`/`email` live on the joined `profiles`
 * row at the repo layer, but every consumer wants them as top-level
 * fields (see `features/teachers/components/teacher-types.ts`). */
export type FlatTeacher = {
  id: string;
  school_id: string;
  full_name: string | null;
  email: string;
  specialization: string | null;
  languages: string[];
  phone: string | null;
  bio: string | null;
  status: Tables<"teachers">["status"];
  created_at: string;
  updated_at: string;
};

export function flatten(t: RepoTeacher): FlatTeacher {
  return {
    id: t.id,
    school_id: t.school_id,
    full_name: t.profile?.full_name ?? null,
    email: t.profile?.email ?? "",
    specialization: t.specialization,
    languages: t.languages,
    phone: t.phone,
    bio: t.bio,
    status: t.status,
    created_at: t.created_at,
    updated_at: t.updated_at,
  };
}

export async function listTeachers(opts: {
  page: number;
  search?: string;
  status?: Tables<"teachers">["status"];
}) {
  const actor = await requirePermission("teachers:view");
  const schoolId = actor.schoolId!;
  const result = await unstable_cache(
    () => teachersRepo.list(schoolId, { ...opts, pageSize: 20 }),
    ["teachers", schoolId, String(opts.page), opts.search ?? "", opts.status ?? ""],
    { tags: [tag(schoolId)] },
  )();
  return { ...result, data: result.data.map(flatten) };
}

/** Returns `null` rather than throwing so detail pages can `notFound()`. */
export async function getTeacherById(id: string): Promise<FlatTeacher | null> {
  const actor = await requirePermission("teachers:view");
  const schoolId = actor.schoolId!;
  try {
    const teacher = await unstable_cache(
      () => teachersRepo.getById(schoolId, id),
      ["teachers", "byId", schoolId, id],
      { tags: [tag(schoolId)] },
    )();
    return flatten(teacher);
  } catch (e) {
    if (e instanceof NotFoundError) return null;
    throw e;
  }
}
