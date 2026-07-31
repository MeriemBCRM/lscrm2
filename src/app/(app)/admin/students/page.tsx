import type { Metadata } from "next";

// Backend-owned — not on disk yet, see CONTRACTS.md §2.
import { listStudents } from "@/features/students/queries/students";
import { StudentCreateDialog } from "@/features/students/components/student-form-dialog";
import { StudentsTable } from "@/features/students/components/students-table";
import type { StudentStatus } from "@/features/students/components/student-types";
import { Can } from "@/components/layout/can";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Students — Linguo",
};

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const page = Number(params.page ?? 1) || 1;
  const search = typeof params.search === "string" ? params.search : "";
  const status = (typeof params.status === "string" ? params.status : "") as StudentStatus | "";

  const result = await listStudents({ page, search: search || undefined, status: status || undefined });

  return (
    <div>
      <PageHeader
        title="Students"
        description="Everyone enrolled or trialing at your school."
        actions={
          <Can permission="students:create">
            <StudentCreateDialog />
          </Can>
        }
      />
      <StudentsTable data={result.data} totalCount={result.total} page={page} search={search} status={status} />
    </div>
  );
}
