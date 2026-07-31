import type { Metadata } from "next";
import { notFound } from "next/navigation";

// Backend-owned — not on disk yet, see CONTRACTS.md §2.
import { getStudentById } from "@/features/students/queries/students";
import { StudentForm } from "@/features/students/components/student-form";
import { StudentStatusBadge } from "@/features/students/components/student-status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Edit student — Linguo",
};

export default async function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const student = await getStudentById(id);
  if (!student) notFound();

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title={`${student.first_name} ${student.last_name}`}
        description={student.student_number}
        actions={<StudentStatusBadge status={student.status} />}
      />
      <Card>
        <CardContent className="p-6">
          <StudentForm student={student} />
        </CardContent>
      </Card>
    </div>
  );
}
