import type { Metadata } from "next";

// Backend-owned — see CONTRACTS.md §2. `listCourses` self-scopes to
// `teacher_id = self` automatically when the actor's role is TEACHER.
import { listCourses } from "@/features/courses/queries/courses";
import { CoursesTable } from "@/features/courses/components/courses-table";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "My courses — Linguo",
};

export default async function TeacherCoursesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const page = Number(params.page ?? 1) || 1;
  const search = typeof params.search === "string" ? params.search : "";

  const result = await listCourses({ page, search: search || undefined });

  return (
    <div>
      <PageHeader title="My courses" description="Courses assigned to you." />
      <CoursesTable data={result.data} totalCount={result.total} page={page} search={search} canManage={false} />
    </div>
  );
}
