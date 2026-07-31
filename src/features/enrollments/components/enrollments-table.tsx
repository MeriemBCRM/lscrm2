"use client";

import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Trash2Icon } from "lucide-react";

// Backend-owned — not on disk yet, see CONTRACTS.md §2.
import { deleteEnrollment, updateEnrollmentStatus } from "@/features/enrollments/actions/enrollments";
import { Can } from "@/components/layout/can";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { DataTable } from "@/components/ui/data-table";
import { SimpleSelect } from "@/components/ui/select";
import { useToast } from "@/components/ui/toaster";
import { useQueryParams } from "@/components/hooks/use-query-params";

import { ENROLLMENT_STATUS_OPTIONS, type Enrollment } from "./enrollment-types";

export const ENROLLMENTS_PAGE_SIZE = 20;

export function EnrollmentsTable({
  data,
  totalCount,
  page,
}: {
  data: Enrollment[];
  totalCount: number;
  page: number;
}) {
  const { setParams } = useQueryParams();
  const toast = useToast();
  const { confirm, dialog } = useConfirm();
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function handleStatusChange(enrollment: Enrollment, status: string) {
    setPendingId(enrollment.id);
    try {
      const result = await updateEnrollmentStatus({ id: enrollment.id, status });
      toast.fromActionResult(result, "Enrollment updated");
      if (result.ok) setParams({}, { resetPage: false });
    } finally {
      setPendingId(null);
    }
  }

  async function handleDelete(enrollment: Enrollment) {
    const ok = await confirm({
      title: `Remove ${enrollment.student_name} from ${enrollment.course_title}?`,
      description: "This cancels the enrollment and frees the seat for this term.",
      confirmLabel: "Remove",
    });
    if (!ok) return;

    setPendingId(enrollment.id);
    try {
      const result = await deleteEnrollment(enrollment.id);
      toast.fromActionResult(result, "Enrollment removed");
      if (result.ok) setParams({}, { resetPage: false });
    } finally {
      setPendingId(null);
    }
  }

  const columns: ColumnDef<Enrollment>[] = [
    { accessorKey: "student_name", header: "Student" },
    { accessorKey: "course_title", header: "Course" },
    { accessorKey: "term_name", header: "Term" },
    {
      id: "price",
      header: "Price",
      cell: ({ row }) => `$${row.original.price_snapshot.toFixed(2)}`,
    },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => (
        <Can permission="enrollments:edit" fallback={<span className="capitalize">{row.original.status}</span>}>
          <SimpleSelect
            value={row.original.status}
            onValueChange={(value) => handleStatusChange(row.original, value)}
            options={ENROLLMENT_STATUS_OPTIONS}
            disabled={pendingId === row.original.id}
            className="h-8 w-32"
            aria-label="Enrollment status"
          />
        </Can>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <Can permission="enrollments:delete">
          <div className="flex justify-end">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Remove"
              loading={pendingId === row.original.id}
              onClick={() => handleDelete(row.original)}
            >
              <Trash2Icon />
            </Button>
          </div>
        </Can>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <DataTable
        columns={columns}
        data={data}
        page={page}
        pageSize={ENROLLMENTS_PAGE_SIZE}
        totalCount={totalCount}
        onPageChange={(next) => setParams({ page: next }, { resetPage: false })}
        emptyTitle="No enrollments yet"
        emptyDescription="Enroll a student in a course to see it here."
      />
      {dialog}
    </div>
  );
}
