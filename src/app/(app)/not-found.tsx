import Link from "next/link";
import { CompassIcon } from "lucide-react";

import { getCurrentUser } from "@/lib/auth/session";
import { ROLE_HOME } from "@/lib/auth/permissions";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default async function AppNotFound() {
  const user = await getCurrentUser();
  const homeHref = user ? ROLE_HOME[user.role] : "/";

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <EmptyState
        icon={CompassIcon}
        title="Page not found"
        description="The page you're looking for doesn't exist or you don't have access to it."
        action={<Button render={<Link href={homeHref} />}>Back home</Button>}
        className="max-w-md"
      />
    </div>
  );
}
