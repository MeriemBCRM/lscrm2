"use server";

import { revalidateTag } from "next/cache";
import { z } from "zod";

import { requirePermission } from "@/lib/auth/guards";
import { createAdminClient } from "@/lib/db/supabase/admin";
import { teachersRepo } from "@/lib/db/repositories/teachers.repo";
import { mapPostgresError } from "@/lib/db/repositories/postgres-error";
import { env } from "@/lib/config/env";
import { type ActionResult, ConflictError, ok, toActionError } from "@/lib/errors";
import { parseInput } from "@/lib/domain/validation";

import { flatten, type FlatTeacher } from "../queries/teachers";
import { createTeacherSchema, updateTeacherSchema } from "../schemas/teacher";

const tag = (schoolId: string) => `teachers:${schoolId}`;

/** Invite pattern from CONTRACTS.md §5.4: `options.data` carries
 * role/school_id/full_name so `handle_new_user()` provisions the
 * `profiles` row atomically — only the `teachers` row insert remains. */
export async function createTeacher(raw: unknown): Promise<ActionResult<FlatTeacher>> {
  try {
    const actor = await requirePermission("teachers:create");
    const input = parseInput(createTeacherSchema, raw);

    const adminClient = createAdminClient();
    const { data: invited, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(
      input.email,
      {
        redirectTo: `${env.NEXT_PUBLIC_SITE_URL}/auth/callback?next=/reset-password`,
        data: { role: "TEACHER", school_id: actor.schoolId, full_name: input.full_name },
      },
    );
    if (inviteError || !invited.user) {
      throw new ConflictError(`Could not invite the teacher: ${inviteError?.message ?? "unknown error"}`);
    }

    const teacher = await teachersRepo.create(actor.schoolId!, {
      id: invited.user.id,
      specialization: input.specialization || null,
      languages: input.languages,
      phone: input.phone || null,
      bio: input.bio || null,
      status: input.status,
    });

    revalidateTag(tag(actor.schoolId!), "max");
    return ok(flatten(teacher));
  } catch (e) {
    return toActionError(e);
  }
}

/**
 * `full_name` lives on `profiles`, not `teachers`. RLS only lets a user
 * update their own `full_name` (see the `profiles_self_update` policy) —
 * a SCHOOL_ADMIN editing someone else's name has no client-side RLS path,
 * so that one column update goes through the service-role client
 * (matches the profiles RLS matrix note: "everything else via service-role
 * only"). Every other field goes through the normal RLS-bound repo call.
 */
export async function updateTeacher(raw: unknown): Promise<ActionResult<FlatTeacher>> {
  try {
    const actor = await requirePermission("teachers:edit");
    const input = parseInput(updateTeacherSchema, raw);

    const adminClient = createAdminClient();
    const { error: profileError } = await adminClient
      .from("profiles")
      .update({ full_name: input.data.full_name })
      .eq("id", input.id)
      .eq("school_id", actor.schoolId!);
    if (profileError) mapPostgresError(profileError, "Teacher");

    const teacher = await teachersRepo.update(actor.schoolId!, input.id, {
      specialization: input.data.specialization || null,
      languages: input.data.languages,
      phone: input.data.phone || null,
      bio: input.data.bio || null,
      status: input.data.status,
    });

    revalidateTag(tag(actor.schoolId!), "max");
    return ok(flatten(teacher));
  } catch (e) {
    return toActionError(e);
  }
}

export async function softDeleteTeacher(id: string): Promise<ActionResult<null>> {
  try {
    const actor = await requirePermission("teachers:delete");
    const teacherId = parseInput(z.string().uuid(), id);
    await teachersRepo.softDelete(actor.schoolId!, teacherId);
    revalidateTag(tag(actor.schoolId!), "max");
    return ok(null);
  } catch (e) {
    return toActionError(e);
  }
}
