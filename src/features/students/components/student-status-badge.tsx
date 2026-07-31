import { StatusBadge } from "@/components/ui/status-badge";

import type { StudentStatus } from "./student-types";

export function StudentStatusBadge({ status }: { status: StudentStatus }) {
  return <StatusBadge status={status} />;
}
