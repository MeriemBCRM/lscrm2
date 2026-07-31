"use client";

import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Trash2Icon } from "lucide-react";

// Backend-owned — not on disk yet, see CONTRACTS.md §2.
import { softDeleteSchool } from "@/features/schools/actions/schools";
import { Can } from "@/components/layout/can";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { DataTable } from "@/components/ui/data-table";
import { SearchInput } from "@/components/ui/search-input";
import { useToast } from "@/components/ui/toaster";
import { useQueryParams } from "@/components/hooks/use-query-params";

import { SchoolFormDialog } from "./school-form-dialog";
import { SchoolStatusBadge } from "./school-status-badge";
import type { School } from "./school-types";

export const SCHOOLS_PAGE_SIZE = 20;

export function SchoolsTable({
  data,
  totalCount,
  page,
  search,
}: {
  data: School[];
  totalCount: number;
  page: number;
  search: string;
}) {
  const { setParams } = useQueryParams();
  const toast = useToast();
  const { confirm, dialog } = useConfirm();
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function handleDelete(school: School) {
    const ok = await confirm({
      title: `Delete ${school.name}?`,
      description: "This soft-deletes the school. Staff and students there lose access.",
      confirmLabel: "Delete",
    });
    if (!ok) return;

    setPendingId(school.id);
    try {
      const result = await softDeleteSchool(school.id);
      toast.fromActionResult(result, "School deleted");
      if (result.ok) setParams({}, { resetPage: false });
    } finally {
      setPendingId(null);
    }
  }

  const columns: ColumnDef<School>[] = [
    {
      id: "name",
      header: "Name",
      cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
    },
    { accessorKey: "slug", header: "Slug" },
    {
      id: "plan",
      header: "Plan",
      cell: ({ row }) => <span className="capitalize">{row.original.plan}</span>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <SchoolStatusBadge status={row.original.status} />,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex justify-end gap-1">
          <Can permission="schools:manage">
            <SchoolFormDialog school={row.original} />
          </Can>
          <Can permission="schools:manage">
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
      <SearchInput defaultValue={search} placeholder="Search schools…" onSearch={(value) => setParams({ search: value })} />
      <DataTable
        columns={columns}
        data={data}
        page={page}
        pageSize={SCHOOLS_PAGE_SIZE}
        totalCount={totalCount}
        onPageChange={(next) => setParams({ page: next }, { resetPage: false })}
        emptyTitle="No schools yet"
        emptyDescription="Schools you create will show up here."
      />
      {dialog}
    </div>
  );
}
