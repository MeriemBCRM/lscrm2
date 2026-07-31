"use client";

import { useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { EditIcon, Trash2Icon } from "lucide-react";

// Backend-owned — not on disk yet, see CONTRACTS.md §2.
import { softDeleteCourse } from "@/features/courses/actions/courses";
import { Can } from "@/components/layout/can";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { DataTable } from "@/components/ui/data-table";
import { SearchInput } from "@/components/ui/search-input";
import { useToast } from "@/components/ui/toaster";
import { useQueryParams } from "@/components/hooks/use-query-params";

import type { Course } from "./course-types";
import { CourseStatusBadge } from "./course-status-badge";

export const COURSES_PAGE_SIZE = 20;

export function CoursesTable({
  data,
  totalCount,
  page,
  search,
  basePath = "/admin/courses",
  canManage = true,
}: {
  data: Course[];
  totalCount: number;
  page: number;
  search: string;
  basePath?: string;
  canManage?: boolean;
}) {
  const { setParams } = useQueryParams();
  const toast = useToast();
  const { confirm, dialog, setLoading } = useConfirm();
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function handleDelete(course: Course) {
    const ok = await confirm({
      title: `Delete ${course.title}?`,
      description: "This soft-deletes the course. Existing enrollments and sessions are kept for history.",
      confirmLabel: "Delete",
    });
    if (!ok) return;

    setLoading(true);
    setPendingId(course.id);
    try {
      const result = await softDeleteCourse(course.id);
      toast.fromActionResult(result, "Course deleted");
      if (result.ok) setParams({}, { resetPage: false });
    } finally {
      setLoading(false);
      setPendingId(null);
    }
  }

  const actionsColumn: ColumnDef<Course> = {
    id: "actions",
    header: "",
    cell: ({ row }) => (
      <div className="flex justify-end gap-1">
        <Button variant="ghost" size="icon" render={<Link href={`${basePath}/${row.original.id}`} />} aria-label="Edit">
          <EditIcon />
        </Button>
        <Can permission="courses:delete">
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
  };

  const columns: ColumnDef<Course>[] = [
    {
      id: "title",
      header: "Course",
      cell: ({ row }) => (
        <Link href={`${basePath}/${row.original.id}`} className="font-medium hover:underline">
          {row.original.title}
        </Link>
      ),
    },
    { accessorKey: "language", header: "Language" },
    { accessorKey: "level", header: "Level" },
    {
      id: "teacher",
      header: "Teacher",
      cell: ({ row }) => row.original.teacher_name ?? <span className="text-muted-foreground">Unassigned</span>,
    },
    {
      accessorKey: "capacity",
      header: "Capacity",
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <CourseStatusBadge status={row.original.status} />,
    },
    ...(canManage ? [actionsColumn] : []),
  ];

  return (
    <div className="space-y-4">
      <SearchInput defaultValue={search} placeholder="Search courses…" onSearch={(value) => setParams({ search: value })} />
      <DataTable
        columns={columns}
        data={data}
        page={page}
        pageSize={COURSES_PAGE_SIZE}
        totalCount={totalCount}
        onPageChange={(next) => setParams({ page: next }, { resetPage: false })}
        emptyTitle="No courses yet"
        emptyDescription="Courses you create will show up here."
      />
      {dialog}
    </div>
  );
}
