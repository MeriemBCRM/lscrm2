import type { Metadata } from "next";

// Backend-owned — see CONTRACTS.md §2. `listStudents` is RLS/role-scoped to
// the caller's own row for STUDENT, so it's used here to resolve "my own
// student id" — `listAttendanceForStudent` requires an explicit
// `studentId` (it verifies it belongs to the caller, but doesn't infer it).
import { listStudents } from "@/features/students/queries/students";
import { listAttendanceForStudent } from "@/features/attendance/queries/attendance";
import { AttendanceHistoryTable } from "@/features/attendance/components/attendance-history-table";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "My attendance — Linguo",
};

export default async function StudentAttendancePage() {
  const me = await listStudents({ page: 1 });
  const myStudentId = me.data[0]?.id;

  const entries = myStudentId ? (await listAttendanceForStudent(myStudentId, { page: 1 })).data : [];

  return (
    <div>
      <PageHeader title="My attendance" description="Your attendance record across all courses." />
      {myStudentId ? (
        <AttendanceHistoryTable entries={entries} />
      ) : (
        <EmptyState title="No student record linked" description="Contact your school if this looks wrong." />
      )}
    </div>
  );
}
