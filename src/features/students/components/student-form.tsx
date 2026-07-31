"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";

// Backend-owned — not on disk yet while frontend and backend build in
// parallel (see CONTRACTS.md §2). `createStudentSchema` is reused here for
// both create and edit; on edit the values are wrapped as
// `{ id, data: values }` to match `updateStudentSchema`'s shape from
// CONTRACTS.md §7 before being sent to `updateStudent`.
import { createStudentSchema, type CreateStudentInput } from "@/features/students/schemas/student";
import { createStudent, updateStudent } from "@/features/students/actions/students";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { SimpleSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toaster";

import { STUDENT_STATUS_OPTIONS, type Student } from "./student-types";

export function StudentForm({
  student,
  onSuccess,
}: {
  student?: Student;
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<CreateStudentInput>({
    resolver: zodResolver(createStudentSchema),
    defaultValues: student
      ? {
          first_name: student.first_name,
          last_name: student.last_name,
          email: student.email ?? "",
          phone: student.phone ?? "",
          date_of_birth: student.date_of_birth ?? "",
          address: student.address ?? "",
          status: student.status,
          notes: student.notes ?? "",
        }
      : {
          first_name: "",
          last_name: "",
          email: "",
          phone: "",
          date_of_birth: "",
          address: "",
          status: "trial",
          notes: "",
        },
  });

  async function onSubmit(values: CreateStudentInput) {
    setSubmitting(true);
    try {
      const result = student
        ? await updateStudent({ id: student.id, data: values })
        : await createStudent(values);

      if (!result.ok) {
        toast.error(result.error.message);
        return;
      }
      toast.success(student ? "Student updated" : "Student created");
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
          <FormField<CreateStudentInput> name="first_name" label="First name">
            <Input {...form.register("first_name")} />
          </FormField>
          <FormField<CreateStudentInput> name="last_name" label="Last name">
            <Input {...form.register("last_name")} />
          </FormField>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField<CreateStudentInput> name="email" label="Email">
            <Input type="email" {...form.register("email")} />
          </FormField>
          <FormField<CreateStudentInput> name="phone" label="Phone">
            <Input {...form.register("phone")} />
          </FormField>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField<CreateStudentInput> name="date_of_birth" label="Date of birth">
            <Input type="date" {...form.register("date_of_birth")} />
          </FormField>
          <FormField<CreateStudentInput> name="status" label="Status">
            <SimpleSelect
              value={form.watch("status") ?? null}
              onValueChange={(value) => form.setValue("status", value as CreateStudentInput["status"], { shouldValidate: true })}
              options={STUDENT_STATUS_OPTIONS}
              aria-label="Status"
            />
          </FormField>
        </div>
        <FormField<CreateStudentInput> name="address" label="Address">
          <Input {...form.register("address")} />
        </FormField>
        <FormField<CreateStudentInput> name="notes" label="Notes">
          <Textarea rows={3} {...form.register("notes")} />
        </FormField>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="submit" loading={submitting}>
            {student ? "Save changes" : "Create student"}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
