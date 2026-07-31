import type { Metadata } from "next";

// Backend-owned — not on disk yet, see CONTRACTS.md §2.
import { listTeachers } from "@/features/teachers/queries/teachers";
import { TeacherCreateDialog } from "@/features/teachers/components/teacher-form-dialog";
import { TeachersTable } from "@/features/teachers/components/teachers-table";
import { Can } from "@/components/layout/can";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Teachers — Linguo",
};

export default async function TeachersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const page = Number(params.page ?? 1) || 1;
  const search = typeof params.search === "string" ? params.search : "";

  const result = await listTeachers({ page, search: search || undefined });

  return (
    <div>
      <PageHeader
        title="Teachers"
        description="Staff who teach courses at your school."
        actions={
          <Can permission="teachers:create">
            <TeacherCreateDialog />
          </Can>
        }
      />
      <TeachersTable data={result.data} totalCount={result.total} page={page} search={search} />
    </div>
  );
}
