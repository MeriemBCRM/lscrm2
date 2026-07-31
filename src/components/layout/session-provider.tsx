"use client";

import * as React from "react";

import type { SessionUser } from "@/lib/auth/session";

const SessionContext = React.createContext<SessionUser | null>(null);

export function SessionProvider({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  return <SessionContext.Provider value={user}>{children}</SessionContext.Provider>;
}

/**
 * Reads the current user from context, set once by `(app)/layout.tsx` after
 * `requireUserOrRedirect()`. Every client component under `(app)` — the
 * `<Can>` gate, the header user menu, feature components that need
 * `schoolId` — reads from here instead of re-fetching or prop-drilling.
 */
export function useSession(): SessionUser {
  const user = React.useContext(SessionContext);
  if (!user) {
    throw new Error("useSession() must be used within <SessionProvider> (inside the (app) layout).");
  }
  return user;
}
