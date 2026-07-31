import type { Metadata } from "next";

// Backend-owned — not on disk yet, see CONTRACTS.md §2.
import { listEnrollments } from "@/features/enrollments/queries/enrollments";
import { listTerms } from "@/features/enrollments/queries/terms";
import { listCourses } from "@/features/courses/queries/courses";
import { listStudents } from "@/features/students/queries/students";
import { EnrollmentCreateDialog } from "@/features/enrollments/components/enrollment-form-dialog";
import { EnrollmentsFilters } from "@/features/enrollments/components/enrollments-filters";
import { EnrollmentsTable } from "@/features/enrollments/components/enrollments-table";
import { TermCreateDialog } from "@/features/enrollments/components/term-form-dialog";
import { Can } from "@/components/layout/can";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Enrollments — Linguo",
};

export default async function EnrollmentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const page = Number(params.page ?? 1) || 1;
  const termId = typeof params.termId === "string" ? params.termId : "";
  const courseId = typeof params.courseId === "string" ? params.courseId : "";
  const studentId = typeof params.studentId === "string" ? params.studentId : "";

  const [enrollments, terms, courses, students] = await Promise.all([
    listEnrollments({
      page,
      termId: termId || undefined,
      courseId: courseId || undefined,
      studentId: studentId || undefined,
    }),
    listTerms(),
    listCourses({ page: 1 }),
    listStudents({ page: 1 }),
  ]);

  const termOptions = terms.map((t) => ({ value: t.id, label: t.name }));
  const courseOptions = courses.data.map((c) => ({ value: c.id, label: c.title }));
  const studentOptions = students.data.map((s) => ({ value: s.id, label: `${s.first_name} ${s.last_name}` }));

  return (
    <div>
      <PageHeader
        title="Enrollments"
        description="Who's enrolled in what, by term."
        actions={
          <Can permission="enrollments:create">
            <div className="flex gap-2">
              <TermCreateDialog />
              <EnrollmentCreateDialog
                studentOptions={studentOptions}
                courseOptions={courseOptions}
                termOptions={termOptions}
              />
            </div>
          </Can>
        }
      />
      <div className="mb-4">
        <EnrollmentsFilters
          termOptions={termOptions}
          courseOptions={courseOptions}
          studentOptions={studentOptions}
          termId={termId}
          courseId={courseId}
          studentId={studentId}
        />
      </div>
      <EnrollmentsTable data={enrollments.data} totalCount={enrollments.total} page={page} />
    </div>
  );
}
