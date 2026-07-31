"use client";

import { useState } from "react";

// Backend-owned — see CONTRACTS.md §2.
import { markAttendance } from "@/features/attendance/actions/attendance";
import { EmptyState } from "@/components/ui/empty-state";
import { SimpleSelect } from "@/components/ui/select";
import { useToast } from "@/components/ui/toaster";

import { ATTENDANCE_STATUS_OPTIONS, type AttendanceRosterEntry, type AttendanceStatus } from "./attendance-types";

export function AttendanceRoster({ sessionId, roster }: { sessionId: string; roster: AttendanceRosterEntry[] }) {
  const toast = useToast();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [localRoster, setLocalRoster] = useState(roster);

  async function handleMark(studentId: string, status: AttendanceStatus) {
    setPendingId(studentId);
    try {
      const result = await markAttendance({ session_id: sessionId, student_id: studentId, status });
      if (!result.ok) {
        toast.error(result.error.message);
        return;
      }
      setLocalRoster((prev) => prev.map((entry) => (entry.student_id === studentId ? { ...entry, status } : entry)));
    } finally {
      setPendingId(null);
    }
  }

  if (localRoster.length === 0) {
    return <EmptyState title="No enrolled students" description="This course has no active enrollments for this term." />;
  }

  return (
    <div className="space-y-2">
      {localRoster.map((entry) => (
        <div
          key={entry.student_id}
          className="flex items-center justify-between gap-4 rounded-md border border-border px-3 py-2"
        >
          <span className="text-sm font-medium">{entry.student_name}</span>
          <SimpleSelect
            value={entry.status}
            onValueChange={(value) => handleMark(entry.student_id, value as AttendanceStatus)}
            options={ATTENDANCE_STATUS_OPTIONS}
            placeholder="Not marked"
            disabled={pendingId === entry.student_id}
            className="w-36"
            aria-label={`Attendance status for ${entry.student_name}`}
          />
        </div>
      ))}
    </div>
  );
}
