import { Skeleton } from "@/components/ui/skeleton";

export default function StudentDetailLoading() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Skeleton className="h-7 w-56" />
      <Skeleton className="h-96 w-full" />
    </div>
  );
}
