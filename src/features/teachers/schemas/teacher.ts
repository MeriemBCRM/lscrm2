import { z } from "zod";

const TEACHER_STATUS_VALUES = ["active", "on_leave", "inactive"] as const;

/** Covers both the invite form (§5.4) and the edit form — `email` is
 * ignored by `updateTeacher` (it isn't editable post-invite) but stays
 * required here so the same schema serves both `CreateTeacherInput` and
 * the edit form's default values (`teacher.email`) without a second type. */
export const createTeacherSchema = z.object({
  email: z.string().trim().min(1, "Email is required").email("Invalid email address"),
  full_name: z.string().trim().min(1, "Full name is required").max(200),
  specialization: z.string().trim().max(200),
  languages: z.array(z.string().trim().min(1)).max(20),
  phone: z.string().trim().max(50),
  bio: z.string().trim().max(2000),
  status: z.enum(TEACHER_STATUS_VALUES),
});
export type CreateTeacherInput = z.infer<typeof createTeacherSchema>;

export const updateTeacherSchema = z.object({
  id: z.string().uuid(),
  data: createTeacherSchema,
});
export type UpdateTeacherInput = z.infer<typeof updateTeacherSchema>;
