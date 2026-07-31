import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";

import { env } from "@/lib/config/env";
import type { Database } from "@/types/database.generated";

/**
 * Service-role client. Bypasses Row Level Security entirely.
 *
 * NEVER import this into a client component or any module reachable from
 * one. Use only for `auth.admin.*` operations (invites, user deletion) that
 * cannot be scoped by RLS. The `server-only` import makes an accidental
 * client-side import a build error, not a runtime leak.
 */
export function createAdminClient() {
  return createSupabaseClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
