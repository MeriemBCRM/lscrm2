import { unstable_cache } from "next/cache";

import { requirePermission, requireUser } from "@/lib/auth/guards";
import { NotFoundError, ForbiddenError } from "@/lib/errors";
import { schoolsRepo, type School } from "@/lib/db/repositories/schools.repo";

const TAG = "schools";

/** SUPER_ADMIN only — every tenant on the platform. */
export async function listSchools(opts: { page: number; search?: string }) {
  await requirePermission("schools:manage");
  return unstable_cache(
    () => schoolsRepo.list({ ...opts, pageSize: 20 }),
    ["schools", "list", String(opts.page), opts.search ?? ""],
    { tags: [TAG] },
  )();
}

/** SUPER_ADMIN can read any school; SCHOOL_ADMIN can read only their own
 * (needed for the settings screen — CONTRACTS.md §7.1). Returns `null`
 * rather than throwing so detail pages can `notFound()`. */
export async function getSchoolById(id: string): Promise<School | null> {
  const actor = await requireUser();
  if (actor.role !== "SUPER_ADMIN" && !(actor.role === "SCHOOL_ADMIN" && actor.schoolId === id)) {
    throw new ForbiddenError("schools:manage");
  }

  try {
    return await unstable_cache(() => schoolsRepo.getById(id), ["schools", "byId", id], {
      tags: [TAG],
    })();
  } catch (e) {
    if (e instanceof NotFoundError) return null;
    throw e;
  }
}
