export type SessionStatus = "scheduled" | "in_progress" | "completed" | "cancelled";

export interface Session {
  id: string;
  school_id: string;
  course_id: string;
  course_title: string;
  teacher_id: string | null;
  teacher_name: string | null;
  start_at: string;
  end_at: string;
  status: SessionStatus;
  room: string | null;
  cancellation_reason: string | null;
  created_at: string;
  updated_at: string;
}
