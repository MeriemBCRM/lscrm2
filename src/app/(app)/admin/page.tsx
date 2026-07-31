import type { Metadata } from "next";
import { endOfDay, format, parseISO, startOfDay } from "date-fns";
import { CalendarDaysIcon, GraduationCapIcon, SchoolIcon, UsersIcon } from "lucide-react";

// Backend-owned — see CONTRACTS.md §2.
import { listStudents } from "@/features/students/queries/students";
import { listTeachers } from "@/features/teachers/queries/teachers";
import { listCourses } from "@/features/courses/queries/courses";
import { listSessions } from "@/features/sessions/queries/sessions";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { StatusBadge } from "@/components/ui/status-badge";

export const metadata: Metadata = {
  title: "Dashboard — Linguo",
};

export default async function AdminDashboardPage() {
  const now = new Date();

  const [students, teachers, courses, todaySessions] = await Promise.all([
    listStudents({ page: 1 }),
    listTeachers({ page: 1 }),
    listCourses({ page: 1 }),
    listSessions({ page: 1, from: startOfDay(now).toISOString(), to: endOfDay(now).toISOString() }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" description="Your school at a glance." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Students" value={students.total} icon={UsersIcon} />
        <StatCard label="Teachers" value={teachers.total} icon={GraduationCapIcon} />
        <StatCard label="Courses" value={courses.total} icon={SchoolIcon} />
        <StatCard label="Sessions today" value={todaySessions.total} icon={CalendarDaysIcon} />
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold">Today&apos;s sessions</h2>
        {todaySessions.data.length === 0 ? (
          <EmptyState title="Nothing scheduled today" description="Sessions scheduled for today will show up here." />
        ) : (
          <div className="divide-y divide-border rounded-lg border border-border">
            {todaySessions.data.map((session) => (
              <div key={session.id} className="flex items-center justify-between gap-4 p-4 text-sm">
                <div>
                  <p className="font-medium">{session.course_title}</p>
                  <p className="text-muted-foreground">
                    {format(parseISO(session.start_at), "p")} &middot; {session.teacher_name ?? "Unassigned"}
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
