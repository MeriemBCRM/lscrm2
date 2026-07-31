"use client";

import * as React from "react";
import { SearchIcon } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils/cn";

export interface SearchInputProps {
  defaultValue?: string;
  placeholder?: string;
  onSearch: (value: string) => void;
  className?: string;
  delay?: number;
}

/** Debounced search box shared by every feature table's filter bar. */
export function SearchInput({
  defaultValue = "",
  placeholder = "Search…",
  onSearch,
  className,
  delay = 350,
}: SearchInputProps) {
  const timeoutRef = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  React.useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  return (
    <div className={cn("relative w-full max-w-xs", className)}>
      <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        defaultValue={defaultValue}
        placeholder={placeholder}
        className="pl-8"
        onChange={(e) => {
          const value = e.target.value;
          if (timeoutRef.current) clearTimeout(timeoutRef.current);
          timeoutRef.current = setTimeout(() => onSearch(value), delay);
        }}
      />
    </div>
  );
}
