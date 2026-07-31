import type { Metadata } from "next";
import { UsersRoundIcon } from "lucide-react";

// Backend-owned — not on disk yet, see CONTRACTS.md §2. `listStudents` is
// assumed to self-scope to the caller's linked children (via
// `parent_students`) when the actor's role is PARENT — see final report.
import { listStudents } from "@/features/students/queries/students";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { StudentStatusBadge } from "@/features/students/components/student-status-badge";

export const metadata: Metadata = {
  title: "Dashboard — Linguo",
};

export default async function ParentDashboardPage() {
  const children = await listStudents({ page: 1 });

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" description="Your linked children." />
      <StatCard label="Children" value={children.total} icon={UsersRoundIcon} className="max-w-xs" />

      {children.data.length === 0 ? (
        <EmptyState
          title="No linked children yet"
          description="Once your school links a student to your account, they'll appear here."
        />
      ) : (
        <div className="divide-y divide-border rounded-lg border border-border">
          {children.data.map((child) => (
            <div key={child.id} className="flex items-center justify-between gap-4 p-4 text-sm">
              <div>
                <p className="font-medium">
                  {child.first_name} {child.last_name}
                </p>
                <p className="text-muted-foreground">{child.student_number}</p>
              </div>
              <StudentStatusBadge status={child.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
