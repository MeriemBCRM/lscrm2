"use client";

import { format, parseISO } from "date-fns";
import { CalendarClockIcon } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils/cn";
import { useQueryParams } from "@/components/hooks/use-query-params";

import type { AttendanceSessionSummary } from "./attendance-types";

export function SessionPicker({
  sessions,
  selectedSessionId,
}: {
  sessions: AttendanceSessionSummary[];
  selectedSessionId?: string;
}) {
  const { setParams } = useQueryParams();

  if (sessions.length === 0) {
    return (
      <EmptyState
        icon={CalendarClockIcon}
        title="No sessions to mark"
        description="Sessions scheduled for today will appear here once created."
      />
    );
  }

  return (
    <div className="space-y-1">
      {sessions.map((session) => (
        <button
          key={session.id}
          type="button"
          onClick={() => setParams({ sessionId: session.id }, { resetPage: false })}
          className={cn(
            "flex w-full flex-col rounded-md border px-3 py-2 text-left text-sm transition-colors",
            session.id === selectedSessionId
              ? "border-primary bg-accent text-accent-foreground"
              : "border-border hover:bg-accent/50",
          )}
        >
          <span className="font-medium">{session.course_title}</span>
          <span className="text-xs text-muted-foreground">
            {format(parseISO(session.start_at), "p")}
            {session.room ? ` · ${session.room}` : ""}
          </span>
        </button>
      ))}
    </div>
  );
}
