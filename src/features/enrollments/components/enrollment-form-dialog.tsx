"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon } from "lucide-react";
import { FormProvider, useForm } from "react-hook-form";

// Backend-owned — not on disk yet, see CONTRACTS.md §2. `createEnrollment`
// catches the capacity-trigger violation and returns a `ConflictError`
// (§7.1) — surfaced here as a toast like any other action failure.
import { createEnrollmentSchema, type CreateEnrollmentInput } from "@/features/enrollments/schemas/enrollment";
import { createEnrollment } from "@/features/enrollments/actions/enrollments";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { SimpleSelect, type SimpleSelectOption } from "@/components/ui/select";
import { useToast } from "@/components/ui/toaster";

export function EnrollmentCreateDialog({
  studentOptions,
  courseOptions,
  termOptions,
}: {
  studentOptions: SimpleSelectOption[];
  courseOptions: SimpleSelectOption[];
  termOptions: SimpleSelectOption[];
}) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();
  const toast = useToast();

  const form = useForm<CreateEnrollmentInput>({
    resolver: zodResolver(createEnrollmentSchema),
    defaultValues: { student_id: "", course_id: "", term_id: "" },
  });

  async function onSubmit(values: CreateEnrollmentInput) {
    setSubmitting(true);
    try {
      const result = await createEnrollment(values);
      if (!result.ok) {
        toast.error(result.error.message);
        return;
      }
      toast.success("Student enrolled");
      form.reset();
      router.refresh();
      setOpen(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button type="button">
            <PlusIcon />
            Enroll student
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Enroll student</DialogTitle>
          <DialogDescription>Capacity is enforced — enrolling past a course&apos;s capacity is rejected.</DialogDescription>
        </DialogHeader>
        <FormProvider {...form}>
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <FormField<CreateEnrollmentInput> name="student_id" label="Student">
              <SimpleSelect
                value={form.watch("student_id") || null}
                onValueChange={(value) => form.setValue("student_id", value, { shouldValidate: true })}
                options={studentOptions}
                placeholder="Select a student"
                aria-label="Student"
              />
            </FormField>
            <FormField<CreateEnrollmentInput> name="course_id" label="Course">
              <SimpleSelect
                value={form.watch("course_id") || null}
                onValueChange={(value) => form.setValue("course_id", value, { shouldValidate: true })}
                options={courseOptions}
                placeholder="Select a course"
                aria-label="Course"
              />
            </FormField>
            <FormField<CreateEnrollmentInput> name="term_id" label="Term">
              <SimpleSelect
                value={form.watch("term_id") || null}
                onValueChange={(value) => form.setValue("term_id", value, { shouldValidate: true })}
                options={termOptions}
                placeholder="Select a term"
                aria-label="Term"
              />
            </FormField>
            <DialogFooter>
              <Button type="submit" loading={submitting}>
                Enroll
              </Button>
            </DialogFooter>
          </form>
        </FormProvider>
      </DialogContent>
    </Dialog>
  );
}
