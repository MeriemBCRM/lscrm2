"use client";

import { useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { EditIcon, Trash2Icon } from "lucide-react";

// Backend-owned — not on disk yet, see CONTRACTS.md §2.
import { softDeleteTeacher } from "@/features/teachers/actions/teachers";
import { Can } from "@/components/layout/can";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { DataTable } from "@/components/ui/data-table";
import { SearchInput } from "@/components/ui/search-input";
import { useToast } from "@/components/ui/toaster";
import { useQueryParams } from "@/components/hooks/use-query-params";

import type { Teacher } from "./teacher-types";
import { TeacherStatusBadge } from "./teacher-status-badge";

export const TEACHERS_PAGE_SIZE = 20;

export function TeachersTable({
  data,
  totalCount,
  page,
  search,
}: {
  data: Teacher[];
  totalCount: number;
  page: number;
  search: string;
}) {
  const { setParams } = useQueryParams();
  const toast = useToast();
  const { confirm, dialog, setLoading } = useConfirm();
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function handleDelete(teacher: Teacher) {
    const ok = await confirm({
      title: `Remove ${teacher.full_name ?? teacher.email}?`,
      description: "This soft-deletes the teacher record. Their course and session assignments stay intact.",
      confirmLabel: "Remove",
    });
    if (!ok) return;

    setLoading(true);
    setPendingId(teacher.id);
    try {
      const result = await softDeleteTeacher(teacher.id);
      toast.fromActionResult(result, "Teacher removed");
      if (result.ok) setParams({}, { resetPage: false });
    } finally {
      setLoading(false);
      setPendingId(null);
    }
  }

  const columns: ColumnDef<Teacher>[] = [
    {
      id: "name",
      header: "Name",
      cell: ({ row }) => (
        <Link href={`/admin/teachers/${row.original.id}`} className="font-medium hover:underline">
          {row.original.full_name ?? row.original.email}
        </Link>
      ),
    },
    { accessorKey: "email", header: "Email" },
    {
      id: "languages",
      header: "Languages",
      cell: ({ row }) => row.original.languages.join(", ") || <span className="text-muted-foreground">—</span>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <TeacherStatusBadge status={row.original.status} />,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" render={<Link href={`/admin/teachers/${row.original.id}`} />} aria-label="Edit">
            <EditIcon />
          </Button>
          <Can permission="teachers:delete">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Remove"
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
      <SearchInput defaultValue={search} placeholder="Search teachers…" onSearch={(value) => setParams({ search: value })} />
      <DataTable
        columns={columns}
        data={data}
        page={page}
        pageSize={TEACHERS_PAGE_SIZE}
        totalCount={totalCount}
        onPageChange={(next) => setParams({ page: next }, { resetPage: false })}
        emptyTitle="No teachers yet"
        emptyDescription="Invite a teacher to get started."
      />
      {dialog}
    </div>
  );
}
