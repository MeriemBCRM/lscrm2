import { z } from "zod";

const ENROLLMENT_STATUS_VALUES = ["trial", "active", "paused", "completed", "cancelled"] as const;

/** `price_snapshot` is never client-supplied — the action captures it from
 * `courses.price` at call time (CONTRACTS.md §5.2/§7.1). */
export const createEnrollmentSchema = z.object({
  student_id: z.string().uuid("Select a student"),
  course_id: z.string().uuid("Select a course"),
  term_id: z.string().uuid("Select a term"),
});
export type CreateEnrollmentInput = z.infer<typeof createEnrollmentSchema>;

export const updateEnrollmentStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(ENROLLMENT_STATUS_VALUES),
});
export type UpdateEnrollmentStatusInput = z.infer<typeof updateEnrollmentStatusSchema>;
