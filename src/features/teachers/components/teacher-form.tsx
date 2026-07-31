"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, FormProvider, useForm } from "react-hook-form";

// Backend-owned — not on disk yet, see CONTRACTS.md §2. `createTeacherSchema`
// covers the invite (§5.4); `updateTeacherSchema` wraps `{ id, data }` per §7.
import { createTeacherSchema, type CreateTeacherInput } from "@/features/teachers/schemas/teacher";
import { createTeacher, updateTeacher } from "@/features/teachers/actions/teachers";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SimpleSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toaster";

import { TEACHER_STATUS_OPTIONS, type Teacher } from "./teacher-types";

export function TeacherForm({ teacher, onSuccess }: { teacher?: Teacher; onSuccess?: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<CreateTeacherInput>({
    resolver: zodResolver(createTeacherSchema),
    defaultValues: teacher
      ? {
          email: teacher.email,
          full_name: teacher.full_name ?? "",
          specialization: teacher.specialization ?? "",
          languages: teacher.languages,
          phone: teacher.phone ?? "",
          bio: teacher.bio ?? "",
          status: teacher.status,
        }
      : {
          email: "",
          full_name: "",
          specialization: "",
          languages: [],
          phone: "",
          bio: "",
          status: "active",
        },
  });

  async function onSubmit(values: CreateTeacherInput) {
    setSubmitting(true);
    try {
      const result = teacher
        ? await updateTeacher({ id: teacher.id, data: values })
        : await createTeacher(values);

      if (!result.ok) {
        toast.error(result.error.message);
        return;
      }
      toast.success(teacher ? "Teacher updated" : "Invitation sent");
      router.refresh();
      onSuccess?.();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <FormProvider {...form}>
      <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField<CreateTeacherInput> name="full_name" label="Full name">
            <Input {...form.register("full_name")} />
          </FormField>
          {teacher ? (
            <div className="space-y-1.5">
              <Label>Email</Label>
              <p className="flex h-9 items-center text-sm text-muted-foreground">{teacher.email}</p>
            </div>
          ) : (
            <FormField<CreateTeacherInput> name="email" label="Email" description="An invite email will be sent.">
              <Input type="email" {...form.register("email")} />
            </FormField>
          )}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField<CreateTeacherInput> name="specialization" label="Specialization">
            <Input {...form.register("specialization")} />
          </FormField>
          <FormField<CreateTeacherInput> name="phone" label="Phone">
            <Input {...form.register("phone")} />
          </FormField>
        </div>
        <FormField<CreateTeacherInput> name="languages" label="Languages taught" description="Comma-separated, e.g. French, Spanish">
          <Controller
            control={form.control}
            name="languages"
            render={({ field }) => (
              <Input
                value={field.value.join(", ")}
                onChange={(e) =>
                  field.onChange(
                    e.target.value
                      .split(",")
                      .map((l) => l.trim())
                      .filter(Boolean),
                  )
                }
                onBlur={field.onBlur}
              />
            )}
          />
        </FormField>
        {teacher ? (
          <FormField<CreateTeacherInput> name="status" label="Status">
            <SimpleSelect
              value={form.watch("status") ?? null}
              onValueChange={(value) => form.setValue("status", value as CreateTeacherInput["status"], { shouldValidate: true })}
              options={TEACHER_STATUS_OPTIONS}
              aria-label="Status"
            />
          </FormField>
        ) : null}
        <FormField<CreateTeacherInput> name="bio" label="Bio">
          <Textarea rows={3} {...form.register("bio")} />
        </FormField>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="submit" loading={submitting}>
            {teacher ? "Save changes" : "Send invite"}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
