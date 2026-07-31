export type EnrollmentStatus = "trial" | "active" | "paused" | "completed" | "cancelled";

export interface Term {
  id: string;
  school_id: string;
  name: string;
  start_date: string;
  end_date: string;
  created_at: string;
}

export interface Enrollment {
  id: string;
  school_id: string;
  student_id: string;
  student_name: string;
  course_id: string;
  course_title: string;
  term_id: string;
  term_name: string;
  status: EnrollmentStatus;
  price_snapshot: number;
  enrolled_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export const ENROLLMENT_STATUS_OPTIONS: { value: EnrollmentStatus; label: string }[] = [
  { value: "trial", label: "Trial" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];
