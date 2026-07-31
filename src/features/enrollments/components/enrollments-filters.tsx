"use client";

import { SimpleSelect, type SimpleSelectOption } from "@/components/ui/select";
import { useQueryParams } from "@/components/hooks/use-query-params";

export function EnrollmentsFilters({
  termOptions,
  courseOptions,
  studentOptions,
  termId,
  courseId,
  studentId,
}: {
  termOptions: SimpleSelectOption[];
  courseOptions: SimpleSelectOption[];
  studentOptions: SimpleSelectOption[];
  termId: string;
  courseId: string;
  studentId: string;
}) {
  const { setParams } = useQueryParams();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <SimpleSelect
        value={termId || null}
        onValueChange={(value) => setParams({ termId: value })}
        options={[{ value: "", label: "All terms" }, ...termOptions]}
        placeholder="All terms"
        className="w-44"
        aria-label="Filter by term"
      />
      <SimpleSelect
        value={courseId || null}
        onValueChange={(value) => setParams({ courseId: value })}
        options={[{ value: "", label: "All courses" }, ...courseOptions]}
        placeholder="All courses"
        className="w-48"
        aria-label="Filter by course"
      />
      <SimpleSelect
        value={studentId || null}
        onValueChange={(value) => setParams({ studentId: value })}
        options={[{ value: "", label: "All students" }, ...studentOptions]}
        placeholder="All students"
        className="w-48"
        aria-label="Filter by student"
      />
    </div>
  );
}
