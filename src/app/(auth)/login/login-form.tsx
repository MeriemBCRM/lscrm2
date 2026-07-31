"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { LanguagesIcon } from "lucide-react";
import { FormProvider, useForm } from "react-hook-form";

import { signIn } from "@/lib/auth/actions";
import { loginSchema, type LoginInput } from "@/lib/auth/schemas";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toaster";

const ERROR_MESSAGES: Record<string, string> = {
  "no-profile": "Your account isn't fully set up yet. Please contact your school administrator.",
};

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = searchParams.get("redirectTo");
  const errorParam = searchParams.get("error");

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    if (errorParam && ERROR_MESSAGES[errorParam]) {
      toast.error(ERROR_MESSAGES[errorParam]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorParam]);

  async function onSubmit(values: LoginInput) {
    setSubmitting(true);
    try {
      const result = await signIn(values);
      if (!result.ok) {
        toast.error(result.error.message);
        return;
      }
      router.push(redirectTo && redirectTo.startsWith("/") ? redirectTo : result.data.redirectTo);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader className="items-center text-center">
        <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <LanguagesIcon className="size-5" />
        </div>
        <CardTitle>Sign in to Linguo</CardTitle>
        <CardDescription>Enter your email and password to continue.</CardDescription>
      </CardHeader>
      <CardContent>
        <FormProvider {...form}>
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <FormField<LoginInput> name="email" label="Email">
              <Input type="email" autoComplete="email" placeholder="you@school.com" {...form.register("email")} />
            </FormField>
            <FormField<LoginInput> name="password" label="Password">
              <Input type="password" autoComplete="current-password" {...form.register("password")} />
            </FormField>
            <Button type="submit" className="w-full" loading={submitting}>
              Sign in
            </Button>
          </form>
        </FormProvider>
      </CardContent>
    </Card>
  );
}
