"use client";

import type { ReactNode } from "react";

import { hasPermission, type Permission } from "@/lib/auth/permissions";

import { useSession } from "./session-provider";

/**
 * UX-only gate — the real boundary is the server action + RLS. Renders
 * nothing if the current role lacks `permission`. Use around every
 * create/edit/delete control; the prior system built this and used it
 * nowhere, so every role saw every button and got a silent failure on
 * click.
 */
export function Can({
  permission,
  fallback = null,
  children,
}: {
  permission: Permission;
  fallback?: ReactNode;
  children: ReactNode;
}) {
  const user = useSession();
  if (!hasPermission(user.role, permission)) return fallback;
  return children;
}
