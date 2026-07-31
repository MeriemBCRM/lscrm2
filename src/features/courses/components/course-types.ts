export type CourseStatus = "upcoming" | "active" | "completed" | "archived";

export interface Course {
  id: string;
  school_id: string;
  title: string;
  language: string;
  level: string;
  duration_weeks: number;
  price: number;
  teacher_id: string | null;
  teacher_name?: string | null;
  capacity: number;
  status: CourseStatus;
  created_at: string;
  updated_at: string;
}

export const COURSE_STATUS_OPTIONS: { value: CourseStatus; label: string }[] = [
  { value: "upcoming", label: "Upcoming" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "archived", label: "Archived" },
];
