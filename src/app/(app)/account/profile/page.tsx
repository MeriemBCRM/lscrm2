import type { Metadata } from "next";

import { requireUser } from "@/lib/auth/guards";
import { PageHeader } from "@/components/ui/page-header";

import { ProfileForm } from "./profile-form";

export const metadata: Metadata = {
  title: "My profile — Linguo",
};

export default async function ProfilePage() {
  const user = await requireUser();

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader title="My profile" description="Update your name and password." />
      <ProfileForm email={user.email} fullName={user.fullName} />
    </div>
  );
}
