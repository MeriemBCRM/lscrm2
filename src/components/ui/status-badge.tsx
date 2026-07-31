import { Badge, type BadgeProps } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";

/**
 * Maps every status enum in the domain (§5.1) to a badge variant via the
 * semantic token system — never a hardcoded palette class.
 */
const STATUS_VARIANTS: Record<string, NonNullable<BadgeProps["variant"]>> = {
  // school_status
  trial: "warning",
  active: "success",
  suspended: "destructive",
  cancelled: "destructive",
  // student_status
  paused: "warning",
  inactive: "secondary",
  // teacher_status
  on_leave: "warning",
  // course_status
  upcoming: "secondary",
  completed: "success",
  archived: "secondary",
  // enrollment_status — trial/active/paused/completed/cancelled covered above
  // session_status
  scheduled: "secondary",
  in_progress: "warning",
  // attendance_status
  present: "success",
  late: "warning",
  absent: "destructive",
  excused: "secondary",
};

const STATUS_LABELS: Record<string, string> = {
  on_leave: "On leave",
  in_progress: "In progress",
};

function humanize(status: string): string {
  return STATUS_LABELS[status] ?? status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, " ");
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const variant = STATUS_VARIANTS[status] ?? "outline";
  return (
    <Badge variant={variant} className={cn("capitalize", className)}>
      {humanize(status)}
    </Badge>
  );
}
