import type { Metadata } from "next";
import { notFound } from "next/navigation";

// Backend-owned — not on disk yet, see CONTRACTS.md §2.
import { getTeacherById } from "@/features/teachers/queries/teachers";
import { TeacherForm } from "@/features/teachers/components/teacher-form";
import { TeacherStatusBadge } from "@/features/teachers/components/teacher-status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Edit teacher — Linguo",
};

export default async function TeacherDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const teacher = await getTeacherById(id);
  if (!teacher) notFound();

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title={teacher.full_name ?? teacher.email}
        description={teacher.specialization ?? undefined}
        actions={<TeacherStatusBadge status={teacher.status} />}
      />
      <Card>
        <CardContent className="p-6">
          <TeacherForm teacher={teacher} />
        </CardContent>
      </Card>
    </div>
  );
}
