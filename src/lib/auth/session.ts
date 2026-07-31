import { cache } from "react";

import { createClient } from "@/lib/db/supabase/server";

import type { Role } from "./permissions";

export type SessionUser = {
  id: string;
  email: string;
  role: Role;
  schoolId: string | null;
  fullName: string | null;
};

/**
 * Resolves the current user exactly once per request (React.cache), instead
 * of the audited system's pattern of querying `profiles` three or four
 * times per page view (middleware, layout, requirePermission).
 *
 * Uses `getUser()`, which re-validates against Supabase Auth, never
 * `getSession()`, which merely trusts the cookie.
 *
 * Prefers role/school_id from the JWT `app_metadata` claim (set by the
 * `custom_access_token_hook`, see supabase/migrations) so this never needs
 * a `profiles` round trip on the hot path. Falls back to a `profiles`
 * lookup so the app still works before the hook is registered on a given
 * Supabase project.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const claimRole = user.app_metadata?.role as Role | undefined;
  const claimSchoolId = (user.app_metadata?.school_id as string | null | undefined) ?? null;

  if (claimRole) {
    return {
      id: user.id,
      email: user.email ?? "",
      role: claimRole,
      schoolId: claimSchoolId,
      fullName: (user.user_metadata?.full_name as string | undefined) ?? null,
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, school_id, full_name")
    .eq("id", user.id)
    .single();

  if (!profile) return null;

  return {
    id: user.id,
    email: user.email ?? "",
    role: profile.role as Role,
    schoolId: profile.school_id,
    fullName: profile.full_name,
  };
});
