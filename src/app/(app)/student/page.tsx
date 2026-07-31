import type { Metadata } from "next";
import { addDays, format, parseISO } from "date-fns";
import { BookOpenIcon, CalendarDaysIcon } from "lucide-react";

// Backend-owned — see CONTRACTS.md §2. `listEnrollments` self-scopes to the
// caller's own rows for STUDENT. `listSessions` does not self-scope for
// STUDENT/PARENT (only TEACHER) — `sessions` RLS is school-scoped for every
// role (CONTRACTS.md §5.6) — so "my upcoming sessions" is derived by
// filtering the school-wide week down to the student's enrolled course ids
// client-side; a dedicated query would be a cleaner backend follow-up,
// noted in the final report.
import { listEnrollments } from "@/features/enrollments/queries/enrollments";
import { listSessions } from "@/features/sessions/queries/sessions";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { StatusBadge } from "@/components/ui/status-badge";

export const metadata: Metadata = {
  title: "Dashboard — Linguo",
};

export default async function StudentDashboardPage() {
  const now = new Date();
  const inAWeek = addDays(now, 7);

  const [enrollments, sessionsThisWeek] = await Promise.all([
    listEnrollments({ page: 1 }),
    listSessions({ page: 1, from: now.toISOString(), to: inAWeek.toISOString() }),
  ]);

  const activeEnrollments = enrollments.data.filter((e) => e.status === "active" || e.status === "trial");
  const myCourseIds = new Set(enrollments.data.map((e) => e.course_id));
  const upcomingSessions = sessionsThisWeek.data.filter((s) => myCourseIds.has(s.course_id));

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" description="Your courses and upcoming sessions." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard label="Active enrollments" value={activeEnrollments.length} icon={BookOpenIcon} />
        <StatCard label="Sessions this week" value={upcomingSessions.length} icon={CalendarDaysIcon} />
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold">Upcoming sessions</h2>
        {upcomingSessions.length === 0 ? (
          <EmptyState title="Nothing coming up" description="Your upcoming sessions will show up here." />
        ) : (
          <div className="divide-y divide-border rounded-lg border border-border">
            {upcomingSessions.map((session) => (
              <div key={session.id} className="flex items-center justify-between gap-4 p-4 text-sm">
                <div>
                  <p className="font-medium">{session.course_title}</p>
                  <p className="text-muted-foreground">
                    {format(parseISO(session.start_at), "EEE MMM d, p")}
                    {session.room ? ` · ${session.room}` : ""}
                  </p>
                </div>
                <StatusBadge status={session.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
