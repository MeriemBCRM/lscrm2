export type SchoolPlan = "starter" | "growth" | "enterprise";
export type SchoolStatus = "trial" | "active" | "suspended" | "cancelled";

export interface School {
  id: string;
  name: string;
  slug: string;
  plan: SchoolPlan;
  status: SchoolStatus;
  currency: string;
  timezone: string;
  address: string | null;
  phone: string | null;
  contact_email: string | null;
  website: string | null;
  brand_color: string | null;
  trial_ends_at: string | null;
  created_at: string;
  updated_at: string;
}

export const SCHOOL_PLAN_OPTIONS: { value: SchoolPlan; label: string }[] = [
  { value: "starter", label: "Starter" },
  { value: "growth", label: "Growth" },
  { value: "enterprise", label: "Enterprise" },
];

export const SCHOOL_STATUS_OPTIONS: { value: SchoolStatus; label: string }[] = [
  { value: "trial", label: "Trial" },
  { value: "active", label: "Active" },
  { value: "suspended", label: "Suspended" },
  { value: "cancelled", label: "Cancelled" },
];
