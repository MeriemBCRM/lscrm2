import type { Metadata } from "next";
import { addDays, endOfDay, format, parseISO, startOfDay, startOfWeek } from "date-fns";

// Backend-owned — see CONTRACTS.md §2. `listSessions` self-scopes to the
// calling teacher automatically when the actor's role is TEACHER.
import { listSessions } from "@/features/sessions/queries/sessions";
import { listCourses } from "@/features/courses/queries/courses";
import { SessionsWeekView } from "@/features/sessions/components/sessions-week-view";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "My timetable — Linguo",
};

export default async function TeacherSessionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const weekParam = typeof params.week === "string" ? params.week : "";
  const weekStartDate = weekParam ? parseISO(weekParam) : startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekStart = format(weekStartDate, "yyyy-MM-dd");

  const [actor, sessionsResult, courses] = await Promise.all([
    requireUser(),
    listSessions({
      page: 1,
      from: startOfDay(weekStartDate).toISOString(),
      to: endOfDay(addDays(weekStartDate, 6)).toISOString(),
    }),
    listCourses({ page: 1 }),
  ]);

  const courseOptions = courses.data.map((c) => ({ value: c.id, label: c.title }));
  const teacherOptions = [{ value: actor.id, label: actor.fullName ?? actor.email }];

  return (
    <div>
      <PageHeader title="My timetable" description="Your scheduled sessions, one week at a time." />
      <SessionsWeekView
        sessions={sessionsResult.data}
        weekStart={weekStart}
        courseOptions={courseOptions}
        teacherOptions={teacherOptions}
      />
    </div>
  );
}
