import { z } from "zod";

const ATTENDANCE_STATUS_VALUES = ["present", "late", "absent", "excused"] as const;

export const markAttendanceSchema = z.object({
  session_id: z.string().uuid(),
  student_id: z.string().uuid(),
  status: z.enum(ATTENDANCE_STATUS_VALUES),
  notes: z.string().trim().max(500).optional(),
});
export type MarkAttendanceInput = z.infer<typeof markAttendanceSchema>;
