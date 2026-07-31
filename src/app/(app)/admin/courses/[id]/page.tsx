import type { Metadata } from "next";
import { notFound } from "next/navigation";

// Backend-owned — not on disk yet, see CONTRACTS.md §2.
import { getCourseById } from "@/features/courses/queries/courses";
import { listTeachers } from "@/features/teachers/queries/teachers";
import { CourseForm } from "@/features/courses/components/course-form";
import { CourseStatusBadge } from "@/features/courses/components/course-status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Edit course — Linguo",
};

export default async function CourseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [course, teachers] = await Promise.all([getCourseById(id), listTeachers({ page: 1 })]);
  if (!course) notFound();

  const teacherOptions = teachers.data.map((t) => ({ value: t.id, label: t.full_name ?? t.email }));

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title={course.title}
        description={`${course.language} · ${course.level}`}
        actions={<CourseStatusBadge status={course.status} />}
      />
      <Card>
        <CardContent className="p-6">
          <CourseForm course={course} teacherOptions={teacherOptions} />
        </CardContent>
      </Card>
    </div>
  );
}
