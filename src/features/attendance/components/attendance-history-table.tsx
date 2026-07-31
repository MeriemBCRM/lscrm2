import { format, parseISO } from "date-fns";

import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import type { AttendanceHistoryEntry } from "./attendance-types";

/** Read-only attendance history — used by the student and parent portals. */
export function AttendanceHistoryTable({ entries }: { entries: AttendanceHistoryEntry[] }) {
  if (entries.length === 0) {
    return <EmptyState title="No attendance recorded yet" description="Marked sessions will show up here." />;
  }

  return (
    <div className="rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Course</TableHead>
            <TableHead>Session</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Notes</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((entry) => (
            <TableRow key={entry.id}>
              <TableCell className="font-medium">{entry.course_title}</TableCell>
              <TableCell>{format(parseISO(entry.session_start_at), "PPP p")}</TableCell>
              <TableCell>
                <StatusBadge status={entry.status} />
              </TableCell>
              <TableCell className="text-muted-foreground">{entry.notes ?? "—"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
