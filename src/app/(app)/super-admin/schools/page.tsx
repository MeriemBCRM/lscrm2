import type { Metadata } from "next";

// Backend-owned — not on disk yet, see CONTRACTS.md §2.
import { listSchools } from "@/features/schools/queries/schools";
import { SchoolFormDialog } from "@/features/schools/components/school-form-dialog";
import { SchoolsTable } from "@/features/schools/components/schools-table";
import { Can } from "@/components/layout/can";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Schools — Linguo",
};

export default async function SuperAdminSchoolsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const page = Number(params.page ?? 1) || 1;
  const search = typeof params.search === "string" ? params.search : "";

  const result = await listSchools({ page, search: search || undefined });

  return (
    <div>
      <PageHeader
        title="Schools"
        description="Every tenant on the platform."
        actions={
          <Can permission="schools:manage">
            <SchoolFormDialog />
          </Can>
        }
      />
      <SchoolsTable data={result.data} totalCount={result.total} page={page} search={search} />
    </div>
  );
}
