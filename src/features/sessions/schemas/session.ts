import { z } from "zod";

const isoOrLocalDateTime = z
  .string()
  .trim()
  .min(1, "Required")
  .refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date/time");

/** `start_at`/`end_at` accept either a `datetime-local` input string or a
 * full ISO timestamp — the client validates the raw `datetime-local`
 * value, then converts to ISO before calling the action, which re-validates
 * the (now ISO) string against this same schema. */
export const createSessionSchema = z
  .object({
    course_id: z.string().uuid("Select a course"),
    teacher_id: z.string().uuid().nullable(),
    start_at: isoOrLocalDateTime,
    end_at: isoOrLocalDateTime,
    room: z.string().trim().max(100),
  })
  .refine((v) => Date.parse(v.end_at) > Date.parse(v.start_at), {
    message: "End time must be after start time",
    path: ["end_at"],
  });
export type CreateSessionInput = z.infer<typeof createSessionSchema>;

export const updateSessionSchema = z.object({
  id: z.string().uuid(),
  data: createSessionSchema,
});
export type UpdateSessionInput = z.infer<typeof updateSessionSchema>;

export const cancelSessionSchema = z.object({
  id: z.string().uuid(),
  reason: z.string().trim().min(1, "A cancellation reason is required").max(500),
});
export type CancelSessionInput = z.infer<typeof cancelSessionSchema>;
