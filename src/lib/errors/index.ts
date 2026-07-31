import type { ZodIssue } from "zod";

import type { Permission } from "@/lib/auth/permissions";

export class ForbiddenError extends Error {
  constructor(public readonly permission: Permission) {
    super(`Forbidden: missing permission ${permission}`);
    this.name = "ForbiddenError";
  }
}

export class ValidationError extends Error {
  constructor(public readonly issues: ZodIssue[]) {
    super("Validation failed");
    this.name = "ValidationError";
  }
}

export class NotFoundError extends Error {
  constructor(resource: string) {
    super(`${resource} not found`);
    this.name = "NotFoundError";
  }
}

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConflictError";
  }
}

export class UnauthenticatedError extends Error {
  constructor() {
    super("Not authenticated");
    this.name = "UnauthenticatedError";
  }
}

export type ErrorCode =
  | "FORBIDDEN"
  | "VALIDATION"
  | "NOT_FOUND"
  | "CONFLICT"
  | "UNAUTHENTICATED"
  | "UNKNOWN";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: ErrorCode; message: string; issues?: ZodIssue[] } };

export function ok<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

/**
 * Translate a caught error into an ActionResult. Never lets a raw
 * Postgres/driver error message reach the client — only the four typed
 * errors above (and Zod validation) get their message surfaced verbatim;
 * everything else becomes a generic message, and the original is logged
 * server-side for diagnosis.
 */
export function toActionError<T>(error: unknown): ActionResult<T> {
  if (error instanceof ForbiddenError) {
    return { ok: false, error: { code: "FORBIDDEN", message: error.message } };
  }
  if (error instanceof ValidationError) {
    return {
      ok: false,
      error: { code: "VALIDATION", message: error.message, issues: error.issues },
    };
  }
  if (error instanceof NotFoundError) {
    return { ok: false, error: { code: "NOT_FOUND", message: error.message } };
  }
  if (error instanceof ConflictError) {
    return { ok: false, error: { code: "CONFLICT", message: error.message } };
  }
  if (error instanceof UnauthenticatedError) {
    return { ok: false, error: { code: "UNAUTHENTICATED", message: error.message } };
  }

  console.error("[action:unhandled]", error);
  return {
    ok: false,
    error: { code: "UNKNOWN", message: "Something went wrong. Please try again." },
  };
}
