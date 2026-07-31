import { StatusBadge } from "@/components/ui/status-badge";

import type { CourseStatus } from "./course-types";

export function CourseStatusBadge({ status }: { status: CourseStatus }) {
  return <StatusBadge status={status} />;
}
