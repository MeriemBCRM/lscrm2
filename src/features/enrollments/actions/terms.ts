"use server";

import { revalidateTag } from "next/cache";

import { requirePermission } from "@/lib/auth/guards";
import { termsRepo, type Term } from "@/lib/db/repositories/terms.repo";
import { type ActionResult, ok, toActionError } from "@/lib/errors";
import { parseInput } from "@/lib/domain/validation";

import { createTermSchema } from "../schemas/term";

const tag = (schoolId: string) => `terms:${schoolId}`;

/** Gated on `enrollments:create` — `permissions.ts` has no dedicated
 * `terms:*` permission bit (terms live inside the enrollments feature per
 * CONTRACTS.md §1), and this matches the RLS matrix's "SCHOOL_ADMIN only"
 * write rule for `terms` regardless. */
export async function createTerm(raw: unknown): Promise<ActionResult<Term>> {
  try {
    const actor = await requirePermission("enrollments:create");
    const input = parseInput(createTermSchema, raw);
    const term = await termsRepo.create(actor.schoolId!, input);
    revalidateTag(tag(actor.schoolId!), "max");
    return ok(term);
  } catch (e) {
    return toActionError(e);
  }
}
