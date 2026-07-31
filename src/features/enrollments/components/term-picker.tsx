"use client";

import { SimpleSelect } from "@/components/ui/select";

import type { Term } from "./enrollment-types";

export function TermPicker({
  terms,
  value,
  onChange,
  className,
}: {
  terms: Term[];
  value: string | null;
  onChange: (termId: string) => void;
  className?: string;
}) {
  return (
    <SimpleSelect
      value={value}
      onValueChange={onChange}
      options={[{ value: "", label: "All terms" }, ...terms.map((t) => ({ value: t.id, label: t.name }))]}
      placeholder="All terms"
      className={className}
      aria-label="Filter by term"
    />
  );
}
