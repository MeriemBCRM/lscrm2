export type AttendanceStatus = "present" | "late" | "absent" | "excused";

/** Mirrors `AttendanceRosterEntry` from `features/attendance/queries/attendance.ts`. */
export interface AttendanceRosterEntry {
  student_id: string;
  student_name: string;
  status: AttendanceStatus | null;
  notes: string | null;
}

export interface AttendanceSessionSummary {
  id: string;
  course_title: string;
  start_at: string;
  room: string | null;
}

/** Mirrors `AttendanceHistoryEntry` from `features/attendance/queries/attendance.ts`. */
export interface AttendanceHistoryEntry {
  id: string;
  course_title: string;
  session_start_at: string;
  status: AttendanceStatus;
  notes: string | null;
}

export const ATTENDANCE_STATUS_OPTIONS: { value: AttendanceStatus; label: string }[] = [
  { value: "present", label: "Present" },
  { value: "late", label: "Late" },
  { value: "absent", label: "Absent" },
  { value: "excused", label: "Excused" },
];
