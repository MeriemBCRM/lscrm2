import type { ZodIssue } from "zod";

import { ValidationError } from "@/lib/errors";

/**
 * Structural (not nominal) so it works with any Zod v4 schema without
 * pinning to a particular internal `ZodType` generic shape.
 */
type SafeParseable<T> = {
  safeParse: (
    raw: unknown,
  ) => { success: true; data: T } | { success: false; error: { issues: ZodIssue[] } };
};

/**
 * Every action follows this exact validation step (mirrors the pattern
 * already established in `src/lib/auth/actions.ts`'s `signIn`): `.parse()`
 * throws a raw `ZodError` that `toActionError` doesn't know how to
 * translate, so we always `safeParse` and re-throw as the typed
 * `ValidationError` it does know about.
 */
export function parseInput<T>(schema: SafeParseable<T>, raw: unknown): T {
  const result = schema.safeParse(raw);
  if (!result.success) throw new ValidationError(result.error.issues);
  return result.data;
}
