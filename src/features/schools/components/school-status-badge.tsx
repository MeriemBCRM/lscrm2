import { StatusBadge } from "@/components/ui/status-badge";

import type { SchoolStatus } from "./school-types";

export function SchoolStatusBadge({ status }: { status: SchoolStatus }) {
  return <StatusBadge status={status} />;
}
