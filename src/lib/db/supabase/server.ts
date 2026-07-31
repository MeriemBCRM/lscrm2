import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { env } from "@/lib/config/env";
import type { Database } from "@/types/database.generated";

/**
 * Server client for Server Components, Server Actions, and Route Handlers.
 * Reads/writes the auth cookie via `@supabase/ssr`. The `setAll` call is
 * wrapped in try/catch because Server Components cannot set cookies —
 * refreshing the session there is a no-op and is handled by proxy.ts instead.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Called from a Server Component — session refresh is handled
            // by proxy.ts instead. Safe to ignore.
          }
        },
      },
    },
  );
}
