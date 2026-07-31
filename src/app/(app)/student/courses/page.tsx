import type { Metadata } from "next";

// Backend-owned — not on disk yet, see CONTRACTS.md §2. Self-scoped to the
// calling student.
import { listEnrollments } from "@/features/enrollments/queries/enrollments";
import { EnrollmentsTable } from "@/features/enrollments/components/enrollments-table";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "My courses — Linguo",
};

export default async function StudentCoursesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const page = Number(params.page ?? 1) || 1;

  const result = await listEnrollments({ page });

  return (
    <div>
      <PageHeader title="My courses" description="Everything you're enrolled in, read-only." />
      <EnrollmentsTable data={result.data} totalCount={result.total} page={page} />
    </div>
  );
}
