import { ConflictError } from "@/lib/errors";

/**
 * Shared Postgres/PostgREST error translation for the repository layer.
 * Repositories must never let a raw driver error message reach the action
 * layer's return value (CONTRACTS.md §6) — this is the single place that
 * decides which Postgres error codes become which typed error, so every
 * `*.repo.ts` file stays a thin, readable list of queries.
 */

type PostgresLikeError = {
  code?: string;
  message: string;
  details?: string | null;
  constraint?: string;
};

function isPostgresLikeError(error: unknown): error is PostgresLikeError {
  return typeof error === "object" && error !== null && "message" in error;
}

const EXCLUSION_CONSTRAINT_MESSAGES: Record<string, string> = {
  sessions_no_teacher_overlap: "Teacher already has a session at this time.",
  sessions_no_room_overlap: "Room already booked at this time.",
};

/**
 * Translates a caught Postgres/PostgREST error into a typed domain error and
 * throws it. Always throws — the `never` return type lets call sites do
 * `throw mapPostgresError(...)` or just call it as the last statement of a
 * catch block without an explicit `throw` after it.
 */
export function mapPostgresError(error: unknown, resource: string): never {
  if (!isPostgresLikeError(error)) {
    throw error instanceof Error ? error : new Error(`Unknown database error while accessing ${resource}`);
  }

  switch (error.code) {
    case "23505": // unique_violation
      throw new ConflictError(`${resource} already exists.`);
    case "23503": // foreign_key_violation
      throw new ConflictError(`This ${resource.toLowerCase()} references a record that no longer exists.`);
    case "23514": // check_violation
      throw new ConflictError(`This ${resource.toLowerCase()} violates a data constraint.`);
    case "23P01": // exclusion_violation — sessions teacher/room overlap
      throw new ConflictError(
        (error.constraint && EXCLUSION_CONSTRAINT_MESSAGES[error.constraint]) ??
          `This ${resource.toLowerCase()} conflicts with an existing record.`,
      );
    case "P0001": // raise exception — e.g. the enrollment capacity trigger
      throw new ConflictError(error.message);
    default:
      console.error(`[repo:${resource}]`, error);
      throw new Error(`Unexpected database error while accessing ${resource}.`);
  }
}
