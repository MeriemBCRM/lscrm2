import { z } from "zod";

const SCHOOL_PLAN_VALUES = ["starter", "growth", "enterprise"] as const;
const SCHOOL_STATUS_VALUES = ["trial", "active", "suspended", "cancelled"] as const;

const emailOrEmpty = z
  .string()
  .trim()
  .refine((v) => v === "" || z.string().email().safeParse(v).success, "Invalid email address");
const urlOrEmpty = z
  .string()
  .trim()
  .refine((v) => v === "" || z.string().url().safeParse(v).success, "Invalid URL");

/** Creates the tenant and invites its owner as SCHOOL_ADMIN (CONTRACTS.md §5.4). SUPER_ADMIN only. */
export const createSchoolSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens only"),
  plan: z.enum(SCHOOL_PLAN_VALUES),
  currency: z.string().trim().min(1, "Currency is required").max(10),
  timezone: z.string().trim().min(1, "Timezone is required").max(100),
  owner_email: z.string().trim().min(1, "Owner email is required").email("Invalid email address"),
  owner_full_name: z.string().trim().min(1, "Owner name is required").max(200),
});
export type CreateSchoolInput = z.infer<typeof createSchoolSchema>;

/** Plan/status are SUPER_ADMIN-only fields — this form is only ever rendered on `/super-admin/schools`. */
export const updateSchoolSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200),
  plan: z.enum(SCHOOL_PLAN_VALUES),
  status: z.enum(SCHOOL_STATUS_VALUES),
  currency: z.string().trim().min(1, "Currency is required").max(10),
  timezone: z.string().trim().min(1, "Timezone is required").max(100),
});
export type UpdateSchoolInput = z.infer<typeof updateSchoolSchema>;

/** Exactly the settings fields SCHOOL_ADMIN may edit for their own school (CONTRACTS.md §7.1) —
 * deliberately excludes `plan`/`status`. */
export const updateSchoolSettingsSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200),
  address: z.string().trim().max(500),
  phone: z.string().trim().max(50),
  contact_email: emailOrEmpty,
  website: urlOrEmpty,
  brand_color: z.string().trim().max(20),
  currency: z.string().trim().min(1, "Currency is required").max(10),
  timezone: z.string().trim().min(1, "Timezone is required").max(100),
});
export type UpdateSchoolSettingsInput = z.infer<typeof updateSchoolSettingsSchema>;

/** Internal wrapper the `updateSchool` action parses `{ id, data }` against —
 * `data` may be either narrower shape depending on which form submitted. */
export const updateSchoolActionSchema = z.object({
  id: z.string().uuid(),
  data: z.union([updateSchoolSchema, updateSchoolSettingsSchema]),
});
