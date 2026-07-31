/**
 * Local mirror of the `students` row shape (CONTRACTS.md §5.2). Backend
 * owns `src/types/database.generated.ts`; once that lands, this can be
 * replaced with `Tables<"students">` — kept local for now so frontend
 * components type-check independently of the backend build.
 */
export type StudentStatus = "trial" | "active" | "paused" | "inactive";

export interface Student {
  id: string;
  school_id: string;
  profile_id: string | null;
  student_number: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  date_of_birth: string | null;
  address: string | null;
  status: StudentStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export const STUDENT_STATUS_OPTIONS: { value: StudentStatus; label: string }[] = [
  { value: "trial", label: "Trial" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "inactive", label: "Inactive" },
];
