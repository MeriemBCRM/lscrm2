import type { Metadata } from "next";
import { addDays, endOfDay, format, parseISO, startOfDay, startOfWeek } from "date-fns";

// Backend-owned — see CONTRACTS.md §2. `listSessions` is capped at 20
// rows/page (CONTRACTS.md §7) — a week with more sessions than that is
// truncated for this view, a known limitation noted in the final report.
import { listSessions } from "@/features/sessions/queries/sessions";
import { listCourses } from "@/features/courses/queries/courses";
import { listTeachers } from "@/features/teachers/queries/teachers";
import { SessionFormDialog } from "@/features/sessions/components/session-form-dialog";
import { SessionsWeekView } from "@/features/sessions/components/sessions-week-view";
import { Can } from "@/components/layout/can";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Sessions — Linguo",
};

export default async function SessionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const weekParam = typeof params.week === "string" ? params.week : "";
  const weekStartDate = weekParam ? parseISO(weekParam) : startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekStart = format(weekStartDate, "yyyy-MM-dd");

  const [sessionsResult, courses, teachers] = await Promise.all([
    listSessions({
      page: 1,
      from: startOfDay(weekStartDate).toISOString(),
      to: endOfDay(addDays(weekStartDate, 6)).toISOString(),
    }),
    listCourses({ page: 1 }),
    listTeachers({ page: 1 }),
  ]);

  const courseOptions = courses.data.map((c) => ({ value: c.id, label: c.title }));
  const teacherOptions = teachers.data.map((t) => ({ value: t.id, label: t.full_name ?? t.email }));

  return (
    <div>
      <PageHeader
        title="Sessions"
        description="Your school's timetable, one week at a time."
        actions={
          <Can permission="sessions:create">
            <SessionFormDialog courseOptions={courseOptions} teacherOptions={teacherOptions} />
          </Can>
        }
      />
      <SessionsWeekView
        sessions={sessionsResult.data}
        weekStart={weekStart}
        courseOptions={courseOptions}
        teacherOptions={teacherOptions}
      />
    </div>
  );
}
