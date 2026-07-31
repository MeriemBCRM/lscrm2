"use client";

import { useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { EditIcon, Trash2Icon } from "lucide-react";

// Backend-owned — see students-table.tsx header note in student-form.tsx.
import { softDeleteStudent } from "@/features/students/actions/students";
import { Can } from "@/components/layout/can";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { DataTable } from "@/components/ui/data-table";
import { SearchInput } from "@/components/ui/search-input";
import { SimpleSelect } from "@/components/ui/select";
import { useToast } from "@/components/ui/toaster";
import { useQueryParams } from "@/components/hooks/use-query-params";

import { STUDENT_STATUS_OPTIONS, type Student, type StudentStatus } from "./student-types";
import { StudentStatusBadge } from "./student-status-badge";

export const STUDENTS_PAGE_SIZE = 20;

export function StudentsTable({
  data,
  totalCount,
  page,
  search,
  status,
}: {
  data: Student[];
  totalCount: number;
  page: number;
  search: string;
  status: StudentStatus | "";
}) {
  const { setParams } = useQueryParams();
  const toast = useToast();
  const { confirm, dialog, setLoading } = useConfirm();
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function handleDelete(student: Student) {
    const ok = await confirm({
      title: `Delete ${student.first_name} ${student.last_name}?`,
      description: "This soft-deletes the student record. It can be restored by support if needed.",
      confirmLabel: "Delete",
    });
    if (!ok) return;

    setLoading(true);
    setPendingId(student.id);
    try {
      const result = await softDeleteStudent(student.id);
      toast.fromActionResult(result, "Student deleted");
      if (result.ok) setParams({}, { resetPage: false });
    } finally {
      setLoading(false);
      setPendingId(null);
    }
  }

  const columns: ColumnDef<Student>[] = [
    {
      accessorKey: "student_number",
      header: "Student #",
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.student_number}</span>,
    },
    {
      id: "name",
      header: "Name",
      cell: ({ row }) => (
        <Link href={`/admin/students/${row.original.id}`} className="font-medium hover:underline">
          {row.original.first_name} {row.original.last_name}
        </Link>
      ),
    },
    {
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => row.original.email ?? <span className="text-muted-foreground">—</span>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StudentStatusBadge status={row.original.status} />,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" render={<Link href={`/admin/students/${row.original.id}`} />} aria-label="Edit">
            <EditIcon />
          </Button>
          <Can permission="students:delete">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Delete"
              loading={pendingId === row.original.id}
              onClick={() => handleDelete(row.original)}
            >
              <Trash2Icon />
            </Button>
          </Can>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          defaultValue={search}
          placeholder="Search students…"
          onSearch={(value) => setParams({ search: value })}
        />
        <SimpleSelect
          value={status || null}
          onValueChange={(value) => setParams({ status: value })}
          options={[{ value: "", label: "All statuses" }, ...STUDENT_STATUS_OPTIONS]}
          placeholder="All statuses"
          className="w-40"
          aria-label="Filter by status"
        />
      </div>
      <DataTable
        columns={columns}
        data={data}
        page={page}
        pageSize={STUDENTS_PAGE_SIZE}
        totalCount={totalCount}
        onPageChange={(next) => setParams({ page: next }, { resetPage: false })}
        emptyTitle="No students yet"
        emptyDescription="Students you add will show up here."
      />
      {dialog}
    </div>
  );
}
