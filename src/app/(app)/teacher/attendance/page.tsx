import type { Metadata } from "next";
import { endOfDay, startOfDay } from "date-fns";

// Backend-owned — see CONTRACTS.md §2. `listSessions` self-scopes to the
// calling teacher automatically when the actor's role is TEACHER.
import { listSessions } from "@/features/sessions/queries/sessions";
import { getAttendanceForSession } from "@/features/attendance/queries/attendance";
import { AttendanceRoster } from "@/features/attendance/components/attendance-roster";
import { SessionPicker } from "@/features/attendance/components/session-picker";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Attendance — Linguo",
};

export default async function TeacherAttendancePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const sessionId = typeof params.sessionId === "string" ? params.sessionId : undefined;

  const now = new Date();
  const sessions = await listSessions({
    page: 1,
    from: startOfDay(now).toISOString(),
    to: endOfDay(now).toISOString(),
  });
  const sessionSummaries = sessions.data.map((s) => ({
    id: s.id,
    course_title: s.course_title,
    start_at: s.start_at,
    room: s.room,
  }));

  const selectedId = sessionId ?? sessionSummaries[0]?.id;
  const roster = selectedId ? await getAttendanceForSession(selectedId) : null;

  return (
    <div>
      <PageHeader title="Attendance" description="Mark attendance for your sessions today." />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
        <Card>
          <CardContent className="p-3">
            <p className="mb-2 px-1 text-xs font-medium text-muted-foreground">Today&apos;s sessions</p>
            <SessionPicker sessions={sessionSummaries} selectedSessionId={selectedId} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            {roster ? (
              <AttendanceRoster sessionId={selectedId!} roster={roster} />
            ) : (
              <EmptyState title="Select a session" description="Choose a session on the left to mark attendance." />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
