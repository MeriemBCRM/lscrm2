import { z } from "zod";

const STUDENT_STATUS_VALUES = ["trial", "active", "paused", "inactive"] as const;

const emailOrEmpty = z
  .string()
  .trim()
  .refine((v) => v === "" || z.string().email().safeParse(v).success, "Invalid email address");
const dateOrEmpty = z
  .string()
  .trim()
  .refine((v) => v === "" || !Number.isNaN(Date.parse(v)), "Invalid date");

export const createStudentSchema = z.object({
  first_name: z.string().trim().min(1, "First name is required").max(200),
  last_name: z.string().trim().min(1, "Last name is required").max(200),
  email: emailOrEmpty,
  phone: z.string().trim().max(50),
  date_of_birth: dateOrEmpty,
  address: z.string().trim().max(500),
  status: z.enum(STUDENT_STATUS_VALUES),
  notes: z.string().trim().max(2000),
});
export type CreateStudentInput = z.infer<typeof createStudentSchema>;

export const updateStudentSchema = z.object({
  id: z.string().uuid(),
  data: createStudentSchema,
});
export type UpdateStudentInput = z.infer<typeof updateStudentSchema>;
