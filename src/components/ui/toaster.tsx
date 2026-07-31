"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner, toast } from "sonner";

import type { ActionResult } from "@/lib/errors";

export function Toaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Sonner
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      position="top-right"
      closeButton
      toastOptions={{
        classNames: {
          toast: "bg-popover! text-popover-foreground! border-border!",
          description: "text-muted-foreground!",
        },
      }}
    />
  );
}

/**
 * Thin wrapper over `sonner` so every server-action call site surfaces
 * `ActionResult` failures the same way — no silent catches.
 */
export function useToast() {
  return {
    success: (message: string, description?: string) => toast.success(message, { description }),
    error: (message: string, description?: string) => toast.error(message, { description }),
    info: (message: string, description?: string) => toast(message, { description }),
    /** Shows an error toast built from a failed `ActionResult`, does nothing on success. */
    fromActionResult: <T,>(result: ActionResult<T>, successMessage?: string) => {
      if (!result.ok) {
        toast.error(result.error.message || "Something went wrong. Please try again.");
        return;
      }
      if (successMessage) toast.success(successMessage);
    },
  };
}
