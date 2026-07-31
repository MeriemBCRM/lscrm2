import { Skeleton } from "@/components/ui/skeleton";

export default function EnrollmentsLoading() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-9 w-40" />
      </div>
      <Skeleton className="h-9 w-96" />
      <Skeleton className="h-96 w-full" />
    </div>
  );
}
