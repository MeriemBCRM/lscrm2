import { StatusBadge } from "@/components/ui/status-badge";

import type { TeacherStatus } from "./teacher-types";

export function TeacherStatusBadge({ status }: { status: TeacherStatus }) {
  return <StatusBadge status={status} />;
}
