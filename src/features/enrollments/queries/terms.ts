import { unstable_cache } from "next/cache";

import { requirePermission } from "@/lib/auth/guards";
import { termsRepo, type Term } from "@/lib/db/repositories/terms.repo";

const tag = (schoolId: string) => `terms:${schoolId}`;

/** Terms "live inside" the enrollments feature (CONTRACTS.md §1) — there
 * are only ever a handful per school, so this is unpaginated but still
 * bounded (`termsRepo.list` uses `.range()`, never an unbounded select). */
export async function listTerms(): Promise<Term[]> {
  const actor = await requirePermission("enrollments:view");
  const schoolId = actor.schoolId!;
  return unstable_cache(() => termsRepo.list(schoolId), ["terms", schoolId], {
    tags: [tag(schoolId)],
  })();
}
