"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";

import { createClient } from "@/lib/db/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toaster";

const nameSchema = z.object({
  full_name: z.string().trim().min(1, "Name is required"),
});
type NameInput = z.infer<typeof nameSchema>;

const passwordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirm: z.string(),
  })
  .refine((data) => data.password === data.confirm, {
    message: "Passwords don't match",
    path: ["confirm"],
  });
type PasswordInput = z.infer<typeof passwordSchema>;

/**
 * Uses the Supabase browser client directly (`auth.updateUser`) rather than
 * a `features/*` server action — `profiles` isn't one of the seven Core
 * MVP modules that own an actions/queries layer (CONTRACTS.md §7.1), and
 * RLS (§5.6) already scopes `full_name` self-updates to the caller's own
 * row. Name changes are written to the auth user's `full_name` metadata,
 * which `getCurrentUser()` already reads as its JWT-claim-path fallback
 * (see `src/lib/auth/session.ts`).
 */
export function ProfileForm({ email, fullName }: { email: string; fullName: string | null }) {
  const router = useRouter();
  const toast = useToast();
  const [savingName, setSavingName] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const nameForm = useForm<NameInput>({
    resolver: zodResolver(nameSchema),
    defaultValues: { full_name: fullName ?? "" },
  });

  const passwordForm = useForm<PasswordInput>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: "", confirm: "" },
  });

  async function onSaveName(values: NameInput) {
    setSavingName(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ data: { full_name: values.full_name } });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Name updated");
      router.refresh();
    } finally {
      setSavingName(false);
    }
  }

  async function onChangePassword(values: PasswordInput) {
    setSavingPassword(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: values.password });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Password changed");
      passwordForm.reset();
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>{email}</CardDescription>
        </CardHeader>
        <CardContent>
          <FormProvider {...nameForm}>
            <form className="space-y-4" onSubmit={nameForm.handleSubmit(onSaveName)} noValidate>
              <FormField<NameInput> name="full_name" label="Full name">
                <Input {...nameForm.register("full_name")} />
              </FormField>
              <div className="flex justify-end">
                <Button type="submit" loading={savingName}>
                  Save name
                </Button>
              </div>
            </form>
          </FormProvider>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Change password</CardTitle>
          <CardDescription>Choose a new password for your account.</CardDescription>
        </CardHeader>
        <CardContent>
          <FormProvider {...passwordForm}>
            <form className="space-y-4" onSubmit={passwordForm.handleSubmit(onChangePassword)} noValidate>
              <FormField<PasswordInput> name="password" label="New password">
                <Input type="password" autoComplete="new-password" {...passwordForm.register("password")} />
              </FormField>
              <FormField<PasswordInput> name="confirm" label="Confirm new password">
                <Input type="password" autoComplete="new-password" {...passwordForm.register("confirm")} />
              </FormField>
              <div className="flex justify-end">
                <Button type="submit" loading={savingPassword}>
                  Change password
                </Button>
              </div>
            </form>
          </FormProvider>
        </CardContent>
      </Card>
    </div>
  );
}
