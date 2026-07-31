import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

import { env } from "@/lib/config/env";
import { ROLE_HOME, ROUTE_ROLE_MAP, type Role } from "@/lib/auth/permissions";

/**
 * Next.js 16 renamed `middleware.ts` to `proxy.ts` (same runtime contract).
 * This is the first line of defense only — an *optimistic* check based on
 * the JWT claim in the cookie. It never queries the database (Proxy runs on
 * every request, including prefetches, so a DB round trip here would be a
 * query storm — see the audited system's MW1 defect). The authoritative
 * check happens in the Data Access Layer via `requirePermission()` /
 * `requireUserOrRedirect()`, backed by RLS.
 *
 * Route matching is by exact segment (`/admin`, `/admin/...`), never
 * `startsWith` on the raw string — `/admin` must not match `/administrator`.
 */

const PUBLIC_ROUTES = ["/", "/login", "/forgot-password", "/reset-password", "/auth/callback"];

function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

function matchRouteRole(pathname: string): Role[] | undefined {
  for (const [prefix, roles] of Object.entries(ROUTE_ROLE_MAP)) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) return roles;
  }
  return undefined;
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  if (!user) {
    if (isPublicRoute(pathname)) return response;
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const role = user.app_metadata?.role as Role | undefined;

  // Authenticated but the JWT claim has no role yet (hook not registered,
  // or a brand-new user before their profile trigger fires). Do not guess —
  // let the page-level layout resolve this via the DB fallback and decide
  // whether to sign the user out. Only public-vs-protected gating applies.
  if (!role) {
    return response;
  }

  if (pathname === "/login") {
    return NextResponse.redirect(new URL(ROLE_HOME[role], request.url));
  }

  const allowedRoles = matchRouteRole(pathname);
  if (allowedRoles && !allowedRoles.includes(role)) {
    return NextResponse.redirect(new URL(ROLE_HOME[role], request.url));
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
