/**
 * Local mirror of the `teachers` row shape joined with its 1:1 `profiles`
 * row (CONTRACTS.md §5.2 — every FK that points at "a teacher" points at
 * `profiles(id)`, so `id` here is the shared profile id).
 */
export type TeacherStatus = "active" | "on_leave" | "inactive";

export interface Teacher {
  id: string;
  school_id: string;
  full_name: string | null;
  email: string;
  specialization: string | null;
  languages: string[];
  phone: string | null;
  bio: string | null;
  status: TeacherStatus;
  created_at: string;
  updated_at: string;
}

export const TEACHER_STATUS_OPTIONS: { value: TeacherStatus; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "on_leave", label: "On leave" },
  { value: "inactive", label: "Inactive" },
];
