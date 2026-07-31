/**
 * Flat, loggable, testable permission model. Carried forward from the
 * audited system (lib/auth/permissions.ts), which the audit rated as
 * genuinely well-designed — the defect was that RLS didn't enforce the same
 * rules, not that this model was wrong.
 *
 * A permission answers "can this role do X at all?". It does NOT answer
 * "to this specific record?" — that is ownership, and it is enforced in two
 * places: the repository (explicit `schoolId` / owner filters) and RLS
 * (role + verb + ownership policies). Never rely on this map alone.
 */

export type Role = "SUPER_ADMIN" | "SCHOOL_ADMIN" | "TEACHER" | "STUDENT" | "PARENT";

export type Permission =
  | "schools:view"
  | "schools:edit"
  | "schools:manage"
  | "students:view"
  | "students:create"
  | "students:edit"
  | "students:delete"
  | "teachers:view"
  | "teachers:create"
  | "teachers:edit"
  | "teachers:delete"
  | "courses:view"
  | "courses:create"
  | "courses:edit"
  | "courses:delete"
  | "enrollments:view"
  | "enrollments:create"
  | "enrollments:edit"
  | "enrollments:delete"
  | "sessions:view"
  | "sessions:create"
  | "sessions:edit"
  | "sessions:delete"
  | "attendance:view"
  | "attendance:mark"
  | "platform:analytics";

const PERMISSIONS: Record<Exclude<Role, "SUPER_ADMIN">, Permission[]> = {
  SCHOOL_ADMIN: [
    "schools:view",
    "schools:edit",
    "students:view",
    "students:create",
    "students:edit",
    "students:delete",
    "teachers:view",
    "teachers:create",
    "teachers:edit",
    "teachers:delete",
    "courses:view",
    "courses:create",
    "courses:edit",
    "courses:delete",
    "enrollments:view",
    "enrollments:create",
    "enrollments:edit",
    "enrollments:delete",
    "sessions:view",
    "sessions:create",
    "sessions:edit",
    "sessions:delete",
    "attendance:view",
    "attendance:mark",
  ],
  TEACHER: [
    "students:view",
    "courses:view",
    "courses:edit",
    "enrollments:view",
    "sessions:view",
    "sessions:edit",
    "attendance:view",
    "attendance:mark",
  ],
  STUDENT: [
    "students:view",
    "courses:view",
    "enrollments:view",
    "sessions:view",
    "attendance:view",
  ],
  PARENT: [
    "students:view",
    "courses:view",
    "enrollments:view",
    "sessions:view",
    "attendance:view",
  ],
};

/** SUPER_ADMIN short-circuits to true everywhere except platform-only permissions, which are exclusively theirs. */
export function hasPermission(role: Role, permission: Permission): boolean {
  if (role === "SUPER_ADMIN") return true;
  if (permission === "schools:manage" || permission === "platform:analytics") return false;
  return PERMISSIONS[role].includes(permission);
}

export function hasAnyPermission(role: Role, permissions: Permission[]): boolean {
  return permissions.some((p) => hasPermission(role, p));
}

export const ROLE_HOME: Record<Role, string> = {
  SUPER_ADMIN: "/super-admin",
  SCHOOL_ADMIN: "/admin",
  TEACHER: "/teacher",
  STUDENT: "/student",
  PARENT: "/parent",
};

/** Route prefix -> roles allowed. Matched by exact segment, never `startsWith` on the raw string. */
export const ROUTE_ROLE_MAP: Record<string, Role[]> = {
  "/super-admin": ["SUPER_ADMIN"],
  "/admin": ["SCHOOL_ADMIN"],
  "/teacher": ["TEACHER"],
  "/student": ["STUDENT"],
  "/parent": ["PARENT"],
};
