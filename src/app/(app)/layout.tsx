import type { ReactNode } from "react";

import { requireUserOrRedirect } from "@/lib/auth/guards";
import { AppShell } from "@/components/layout/app-shell";
import { SessionProvider } from "@/components/layout/session-provider";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

export default async function AppLayout({ children }: { children: ReactNode }) {
  // The one trust boundary for every page under this group. Fixes the
  // audited system's infinite-redirect-loop defect for authenticated users
  // with no resolvable role (see guards.ts).
  const user = await requireUserOrRedirect();

  return (
    <SessionProvider user={user}>
      <TooltipProvider>
        <AppShell>{children}</AppShell>
      </TooltipProvider>
      <Toaster />
    </SessionProvider>
  );
}
