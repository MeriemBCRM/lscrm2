import type { Metadata } from "next";

// Backend-owned — see CONTRACTS.md §2. `listStudents`/`listEnrollments` are
// RLS-scoped to the caller's linked children for PARENT (CONTRACTS.md
// §5.6); `listAttendanceForStudent` still requires an explicit `studentId`
// per child (no "linked children" overload).
import { listStudents } from "@/features/students/queries/students";
import { listEnrollments } from "@/features/enrollments/queries/enrollments";
import { listAttendanceForStudent } from "@/features/attendance/queries/attendance";
import { StudentStatusBadge } from "@/features/students/components/student-status-badge";
import { AttendanceHistoryTable } from "@/features/attendance/components/attendance-history-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const metadata: Metadata = {
  title: "My children — Linguo",
};

export default async function ParentChildrenPage() {
  const children = await listStudents({ page: 1 });

  if (children.data.length === 0) {
    return (
      <div>
        <PageHeader title="My children" description="Enrollments and attendance for each linked child." />
        <EmptyState
          title="No linked children yet"
          description="Once your school links a student to your account, they'll appear here."
        />
      </div>
    );
  }

  const childDetails = await Promise.all(
    children.data.map(async (child) => {
      const [enrollments, attendance] = await Promise.all([
        listEnrollments({ page: 1, studentId: child.id }),
        listAttendanceForStudent(child.id, { page: 1 }),
      ]);
      return { child, enrollments: enrollments.data, attendance: attendance.data };
    }),
  );

  return (
    <div className="space-y-6">
      <PageHeader title="My children" description="Enrollments and attendance for each linked child." />
      {childDetails.map(({ child, enrollments, attendance }) => (
        <Card key={child.id}>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>
                {child.first_name} {child.last_name}
              </CardTitle>
              <p className="text-sm text-muted-foreground">{child.student_number}</p>
            </div>
            <StudentStatusBadge status={child.status} />
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="enrollments">
              <TabsList>
                <TabsTab value="enrollments">Enrollments</TabsTab>
                <TabsTab value="attendance">Attendance</TabsTab>
              </TabsList>
              <TabsPanel value="enrollments">
                {enrollments.length === 0 ? (
                  <EmptyState title="No enrollments" className="border-0 py-8" />
                ) : (
                  <div className="rounded-lg border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Course</TableHead>
                          <TableHead>Term</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {enrollments.map((enrollment) => (
                          <TableRow key={enrollment.id}>
                            <TableCell className="font-medium">{enrollment.course_title}</TableCell>
                            <TableCell>{enrollment.term_name}</TableCell>
                            <TableCell>
                              <StatusBadge status={enrollment.status} />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </TabsPanel>
              <TabsPanel value="attendance">
                <AttendanceHistoryTable entries={attendance} />
              </TabsPanel>
            </Tabs>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
