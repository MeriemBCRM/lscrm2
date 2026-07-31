"use client";

import { useEffect } from "react";

import { ErrorState } from "@/components/ui/error-state";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[app:error-boundary]", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <ErrorState
        title="This page hit an unexpected error"
        description={error.digest ? `Reference: ${error.digest}` : undefined}
        onRetry={reset}
        className="max-w-md border-0"
      />
    </div>
  );
}

