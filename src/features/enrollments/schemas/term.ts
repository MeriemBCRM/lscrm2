import { z } from "zod";

export const createTermSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(200),
    start_date: z.string().trim().min(1, "Start date is required"),
    end_date: z.string().trim().min(1, "End date is required"),
  })
  .refine((v) => Date.parse(v.end_date) > Date.parse(v.start_date), {
    message: "End date must be after start date",
    path: ["end_date"],
  });
export type CreateTermInput = z.infer<typeof createTermSchema>;
