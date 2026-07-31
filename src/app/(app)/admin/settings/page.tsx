import type { Metadata } from "next";
import { notFound } from "next/navigation";

// Backend-owned — not on disk yet, see CONTRACTS.md §2.
import { getSchoolById } from "@/features/schools/queries/schools";
import { SchoolSettingsForm } from "@/features/schools/components/school-settings-form";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "School settings — Linguo",
};

export default async function SchoolSettingsPage() {
  const actor = await requireUser();
  if (!actor.schoolId) notFound();

  // Read the existing row before rendering the edit form — the prior
  // system's settings screen overwrote real data with hardcoded
  // placeholder defaults (CONTRACTS.md §7.1).
  const school = await getSchoolById(actor.schoolId);
  if (!school) notFound();

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Settings" description="Manage your school's public details." />
      <SchoolSettingsForm school={school} />
    </div>
  );
}
