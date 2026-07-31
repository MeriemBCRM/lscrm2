"use client";

import { useState } from "react";
import { addDays, addWeeks, format, isSameDay, parseISO, startOfWeek, subWeeks } from "date-fns";
import { ChevronLeftIcon, ChevronRightIcon, MapPinIcon, XIcon } from "lucide-react";

// Backend-owned — not on disk yet, see CONTRACTS.md §2.
import { cancelSession } from "@/features/sessions/actions/sessions";
import { Can } from "@/components/layout/can";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import { useToast } from "@/components/ui/toaster";
import { useQueryParams } from "@/components/hooks/use-query-params";
import { cn } from "@/lib/utils/cn";

import type { SimpleSelectOption } from "@/components/ui/select";

import { SessionFormDialog } from "./session-form-dialog";
import type { Session } from "./session-types";

export function SessionsWeekView({
  sessions,
  weekStart,
  courseOptions,
  teacherOptions,
  canManage = true,
}: {
  sessions: Session[];
  /** ISO date (`yyyy-MM-dd`) for the Monday of the displayed week. */
  weekStart: string;
  courseOptions: SimpleSelectOption[];
  teacherOptions: SimpleSelectOption[];
  canManage?: boolean;
}) {
  const { setParams } = useQueryParams();
  const toast = useToast();
  const { confirm, dialog } = useConfirm();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const start = startOfWeek(parseISO(weekStart), { weekStartsOn: 1 });
  const days = Array.from({ length: 7 }).map((_, i) => addDays(start, i));

  function goToWeek(next: Date) {
    setParams({ week: format(next, "yyyy-MM-dd") }, { resetPage: false });
  }

  async function handleCancel(session: Session) {
    const ok = await confirm({
      title: `Cancel this session?`,
      description: `${session.course_title} on ${format(parseISO(session.start_at), "PPP p")}. This does not delete it — it's kept for attendance history.`,
      confirmLabel: "Cancel session",
    });
    if (!ok) return;

    setPendingId(session.id);
    try {
      const result = await cancelSession({ id: session.id, reason: "Cancelled by staff" });
      toast.fromActionResult(result, "Session cancelled");
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" aria-label="Previous week" onClick={() => goToWeek(subWeeks(start, 1))}>
            <ChevronLeftIcon />
          </Button>
          <Button variant="outline" size="sm" onClick={() => goToWeek(startOfWeek(new Date(), { weekStartsOn: 1 }))}>
            This week
          </Button>
          <Button variant="outline" size="icon" aria-label="Next week" onClick={() => goToWeek(addWeeks(start, 1))}>
            <ChevronRightIcon />
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          {format(start, "MMM d")} – {format(addDays(start, 6), "MMM d, yyyy")}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-7">
        {days.map((day) => {
          const daySessions = sessions
            .filter((s) => isSameDay(parseISO(s.start_at), day))
            .sort((a, b) => a.start_at.localeCompare(b.start_at));
          return (
            <div key={format(day, "yyyy-MM-dd")} className="min-w-0 space-y-2">
              <p
                className={cn(
                  "text-xs font-medium",
                  isSameDay(day, new Date()) ? "text-primary" : "text-muted-foreground",
                )}
              >
                {format(day, "EEE d")}
              </p>
              <div className="space-y-2">
                {daySessions.length === 0 ? (
                  <p className="rounded-md border border-dashed border-border p-3 text-xs text-muted-foreground">
                    No sessions
                  </p>
                ) : (
                  daySessions.map((session) => (
                    <div key={session.id} className="space-y-1 rounded-md border border-border p-3 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-medium">{format(parseISO(session.start_at), "p")}</p>
                        <StatusBadge status={session.status} />
                      </div>
                      <p className="font-medium">{session.course_title}</p>
                      {session.teacher_name ? <p className="text-muted-foreground">{session.teacher_name}</p> : null}
                      {session.room ? (
                        <p className="flex items-center gap-1 text-muted-foreground">
                          <MapPinIcon className="size-3" />
                          {session.room}
                        </p>
                      ) : null}
                      {canManage && session.status !== "cancelled" ? (
                        <div className="flex justify-end gap-1 pt-1">
                          <Can permission="sessions:edit">
                            <SessionFormDialog
                              session={session}
                              courseOptions={courseOptions}
                              teacherOptions={teacherOptions}
                              trigger={
                                <Button type="button" variant="ghost" size="sm" className="h-6 px-2 text-xs">
                                  Edit
                                </Button>
                              }
                            />
                          </Can>
                          <Can permission="sessions:delete">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-6"
                              aria-label="Cancel session"
                              loading={pendingId === session.id}
                              onClick={() => handleCancel(session)}
                            >
                              <XIcon className="size-3" />
                            </Button>
                          </Can>
                        </div>
                      ) : null}
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
      {dialog}
    </div>
  );
}
