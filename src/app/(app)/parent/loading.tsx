import { Skeleton } from "@/components/ui/skeleton";

export default function ParentDashboardLoading() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-7 w-40" />
      <Skeleton className="h-24 w-full max-w-xs" />
      <Skeleton className="h-48 w-full" />
    </div>
  );
}
