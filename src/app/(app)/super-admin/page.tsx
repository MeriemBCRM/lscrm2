import type { Metadata } from "next";
import { Building2Icon, CheckCircle2Icon, ClockIcon, XCircleIcon } from "lucide-react";

// Backend-owned — not on disk yet, see CONTRACTS.md §2.
import { listSchools } from "@/features/schools/queries/schools";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";

export const metadata: Metadata = {
  title: "Dashboard — Linguo",
};

export default async function SuperAdminDashboardPage() {
  // Platform-wide, so pull enough rows to summarize by status. Core MVP
  // scale (tens of schools) makes a single wide page acceptable here.
  const result = await listSchools({ page: 1 });
  const schools = result.data;

  const active = schools.filter((s) => s.status === "active").length;
  const trial = schools.filter((s) => s.status === "trial").length;
  const suspendedOrCancelled = schools.filter((s) => s.status === "suspended" || s.status === "cancelled").length;

  return (
    <div>
      <PageHeader title="Dashboard" description="Platform-wide school overview." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total schools" value={result.total} icon={Building2Icon} />
        <StatCard label="Active" value={active} icon={CheckCircle2Icon} />
        <StatCard label="Trialing" value={trial} icon={ClockIcon} />
        <StatCard label="Suspended / cancelled" value={suspendedOrCancelled} icon={XCircleIcon} />
      </div>
    </div>
  );
}
