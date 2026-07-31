"use server";

import { revalidateTag } from "next/cache";

import { requirePermission, requireUser } from "@/lib/auth/guards";
import { createAdminClient } from "@/lib/db/supabase/admin";
import { schoolsRepo, type School } from "@/lib/db/repositories/schools.repo";
import { env } from "@/lib/config/env";
import { type ActionResult, ConflictError, ForbiddenError, ok, toActionError } from "@/lib/errors";
import { parseInput } from "@/lib/domain/validation";

import { createSchoolSchema, updateSchoolActionSchema } from "../schemas/school";

const TAG = "schools";

/**
 * SUPER_ADMIN only. Creates the tenant row, then invites its owner via
 * `admin.inviteUserByEmail` with `options.data` so `handle_new_user()`
 * provisions the `profiles` row atomically (CONTRACTS.md §5.4) — never a
 * manual `profiles` insert. If the invite fails, the just-created school
 * row is rolled back (best-effort — there is no cross-service transaction
 * between Postgres and Supabase Auth) so a failed invite never leaves an
 * orphaned, owner-less school.
 */
export async function createSchool(raw: unknown): Promise<ActionResult<School>> {
  try {
    await requirePermission("schools:manage");
    const input = parseInput(createSchoolSchema, raw);

    const school = await schoolsRepo.create({
      name: input.name,
      slug: input.slug,
      plan: input.plan,
      currency: input.currency,
      timezone: input.timezone,
    });

    const adminClient = createAdminClient();
    const { error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(input.owner_email, {
      redirectTo: `${env.NEXT_PUBLIC_SITE_URL}/auth/callback?next=/reset-password`,
      data: { role: "SCHOOL_ADMIN", school_id: school.id, full_name: input.owner_full_name },
    });

    if (inviteError) {
      await adminClient.from("schools").delete().eq("id", school.id);
      throw new ConflictError(`Could not invite the school owner: ${inviteError.message}`);
    }

    revalidateTag(TAG, "max");
    return ok(school);
  } catch (e) {
    return toActionError(e);
  }
}

/**
 * SUPER_ADMIN can update any school (plan/status included). SCHOOL_ADMIN
 * can update only their own school's settings fields — see the deliberate
 * RLS deviation documented in `supabase/migrations/..._rls.sql` and the
 * union schema in `schemas/school.ts` (`permissions.ts` has no
 * `schools:*` bit for SCHOOL_ADMIN at all, a gap noted in the final
 * report; this action enforces the boundary manually and RLS is the real
 * backstop regardless).
 */
export async function updateSchool(raw: unknown): Promise<ActionResult<School>> {
  try {
    const actor = await requireUser();
    const input = parseInput(updateSchoolActionSchema, raw);

    const isSuperAdmin = actor.role === "SUPER_ADMIN";
    const isOwnSchoolAdmin = actor.role === "SCHOOL_ADMIN" && actor.schoolId === input.id;
    if (!isSuperAdmin && !isOwnSchoolAdmin) throw new ForbiddenError("schools:manage");

    const school = await schoolsRepo.update(input.id, input.data);
    revalidateTag(TAG, "max");
    return ok(school);
  } catch (e) {
    return toActionError(e);
  }
}

export async function softDeleteSchool(id: string): Promise<ActionResult<null>> {
  try {
    await requirePermission("schools:manage");
    await schoolsRepo.softDelete(id);
    revalidateTag(TAG, "max");
    return ok(null);
  } catch (e) {
    return toActionError(e);
  }
}
