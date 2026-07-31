"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/db/supabase/server";
import { type ActionResult, ok, toActionError, ValidationError } from "@/lib/errors";

import { ROLE_HOME, type Role } from "./permissions";
import { loginSchema } from "./schemas";

export async function signIn(raw: unknown): Promise<ActionResult<{ redirectTo: string }>> {
  try {
    const input = loginSchema.safeParse(raw);
    if (!input.success) throw new ValidationError(input.error.issues);

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword(input.data);
    if (error || !data.user) {
      return {
        ok: false,
        error: { code: "VALIDATION", message: "Incorrect email or password." },
      };
    }

    const role = data.user.app_metadata?.role as Role | undefined;
    const destination = role ? ROLE_HOME[role] : "/login?error=no-profile";

    return ok({ redirectTo: destination });
  } catch (e) {
    return toActionError(e);
  }
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
