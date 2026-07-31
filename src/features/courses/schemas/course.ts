import { z } from "zod";

const COURSE_STATUS_VALUES = ["upcoming", "active", "completed", "archived"] as const;

export const createCourseSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  language: z.string().trim().min(1, "Language is required").max(100),
  level: z.string().trim().min(1, "Level is required").max(50),
  duration_weeks: z.number().int().min(1, "Must be at least 1 week"),
  price: z.number().min(0, "Price cannot be negative"),
  teacher_id: z.string().uuid().nullable(),
  capacity: z.number().int().min(1, "Capacity must be at least 1"),
  status: z.enum(COURSE_STATUS_VALUES),
});
export type CreateCourseInput = z.infer<typeof createCourseSchema>;

export const updateCourseSchema = z.object({
  id: z.string().uuid(),
  data: createCourseSchema,
});
export type UpdateCourseInput = z.infer<typeof updateCourseSchema>;
