import "server-only";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/db/supabase/server";
import { ForbiddenError, UnauthenticatedError } from "@/lib/errors";

import { hasPermission, type Permission } from "./permissions";
import { getCurrentUser, type SessionUser } from "./session";

/**
 * The one trust boundary. Every Server Action and every data-loading
 * `queries/*` function starts here. Throws a typed error — callers branch
 * on `instanceof`, never on `error.message` string matching.
 */
export async function requirePermission(permission: Permission): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new UnauthenticatedError();
  if (!hasPermission(user.role, permission)) throw new ForbiddenError(permission);
  return user;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new UnauthenticatedError();
  return user;
}

/**
 * For use in `(app)/layout.tsx` only. Fixes the audited system's critical
 * defect (§7.9.1): an authenticated user with no resolvable role — first
 * OAuth login without an invite, a failed provisioning transaction, a
 * deleted profile — must never be bounced back toward a protected route
 * (which would bounce again, forever). Sign them out and land them on
 * `/login` with an explanatory message instead.
 */
export async function requireUserOrRedirect(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (user) return user;

  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (authUser) {
    // Authenticated with Supabase Auth but no resolvable profile/role.
    await supabase.auth.signOut();
  }

  redirect("/login?error=no-profile");
}
