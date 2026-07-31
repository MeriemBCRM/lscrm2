"use client";

import * as React from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

export interface CalendarProps {
  /** Selected date, as a local calendar date — never derived from `toISOString()`. */
  selected?: Date | null;
  onSelect?: (date: Date) => void;
  month?: Date;
  onMonthChange?: (month: Date) => void;
  className?: string;
  /** Marks days that should render a dot indicator (e.g. days with sessions). */
  markedDates?: Date[];
}

/**
 * A month-grid date picker, `date-fns`-backed and timezone-safe: every
 * comparison uses local calendar semantics (`isSameDay`/`isSameMonth`), never
 * `toISOString()` slicing, which shifts a local date across a UTC day
 * boundary.
 */
export function Calendar({
  selected,
  onSelect,
  month: monthProp,
  onMonthChange,
  className,
  markedDates,
}: CalendarProps) {
  const [internalMonth, setInternalMonth] = React.useState(() => monthProp ?? selected ?? new Date());
  const month = monthProp ?? internalMonth;

  function setMonth(next: Date) {
    setInternalMonth(next);
    onMonthChange?.(next);
  }

  const start = startOfWeek(startOfMonth(month));
  const end = endOfWeek(endOfMonth(month));
  const days = eachDayOfInterval({ start, end });

  return (
    <div className={cn("w-full max-w-xs select-none", className)}>
      <div className="mb-3 flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Previous month"
          onClick={() => setMonth(subMonths(month, 1))}
        >
          <ChevronLeftIcon />
        </Button>
        <span className="text-sm font-medium">{format(month, "MMMM yyyy")}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Next month"
          onClick={() => setMonth(addMonths(month, 1))}
        >
          <ChevronRightIcon />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
          <div key={day} className="py-1">
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((day) => {
          const isSelected = selected ? isSameDay(day, selected) : false;
          const isCurrentMonth = isSameMonth(day, month);
          const isMarked = markedDates?.some((d) => isSameDay(d, day)) ?? false;
          return (
            <button
              key={format(day, "yyyy-MM-dd")}
              type="button"
              onClick={() => onSelect?.(day)}
              className={cn(
                "relative flex h-8 w-8 items-center justify-center rounded-md text-sm transition-colors",
                isCurrentMonth ? "text-foreground" : "text-muted-foreground/50",
                isSelected
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-accent hover:text-accent-foreground",
              )}
            >
              {format(day, "d")}
              {isMarked && !isSelected ? (
                <span className="absolute bottom-1 size-1 rounded-full bg-primary" />
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
