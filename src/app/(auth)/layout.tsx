import type { ReactNode } from "react";

import { Toaster } from "@/components/ui/toaster";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-muted/30 p-4">
      {children}
      <Toaster />
    </div>
  );
}
