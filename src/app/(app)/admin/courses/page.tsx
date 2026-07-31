import type { Metadata } from "next";

// Backend-owned — not on disk yet, see CONTRACTS.md §2.
import { listCourses } from "@/features/courses/queries/courses";
import { listTeachers } from "@/features/teachers/queries/teachers";
import { CourseCreateDialog } from "@/features/courses/components/course-form-dialog";
import { CoursesTable } from "@/features/courses/components/courses-table";
import { Can } from "@/components/layout/can";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Courses — Linguo",
};

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const page = Number(params.page ?? 1) || 1;
  const search = typeof params.search === "string" ? params.search : "";

  const [result, teachers] = await Promise.all([
    listCourses({ page, search: search || undefined }),
    listTeachers({ page: 1 }),
  ]);

  const teacherOptions = teachers.data.map((t) => ({ value: t.id, label: t.full_name ?? t.email }));

  return (
    <div>
      <PageHeader
        title="Courses"
        description="Recurring offerings your school runs."
        actions={
          <Can permission="courses:create">
            <CourseCreateDialog teacherOptions={teacherOptions} />
          </Can>
        }
      />
      <CoursesTable data={result.data} totalCount={result.total} page={page} search={search} />
    </div>
  );
}
