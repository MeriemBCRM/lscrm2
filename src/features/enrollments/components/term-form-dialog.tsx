"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon } from "lucide-react";
import { FormProvider, useForm } from "react-hook-form";

// Backend-owned — not on disk yet, see CONTRACTS.md §2.
import { createTermSchema, type CreateTermInput } from "@/features/enrollments/schemas/term";
import { createTerm } from "@/features/enrollments/actions/terms";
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
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toaster";

export function TermCreateDialog() {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();
  const toast = useToast();

  const form = useForm<CreateTermInput>({
    resolver: zodResolver(createTermSchema),
    defaultValues: { name: "", start_date: "", end_date: "" },
  });

  async function onSubmit(values: CreateTermInput) {
    setSubmitting(true);
    try {
      const result = await createTerm(values);
      if (!result.ok) {
        toast.error(result.error.message);
        return;
      }
      toast.success("Term created");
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
          <Button type="button" variant="outline">
            <PlusIcon />
            New term
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New term</DialogTitle>
          <DialogDescription>Academic periods enrollments are grouped under, e.g. &quot;Fall 2026&quot;.</DialogDescription>
        </DialogHeader>
        <FormProvider {...form}>
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <FormField<CreateTermInput> name="name" label="Name">
              <Input placeholder="Fall 2026" {...form.register("name")} />
            </FormField>
            <div className="grid grid-cols-2 gap-4">
              <FormField<CreateTermInput> name="start_date" label="Start date">
                <Input type="date" {...form.register("start_date")} />
              </FormField>
              <FormField<CreateTermInput> name="end_date" label="End date">
                <Input type="date" {...form.register("end_date")} />
              </FormField>
            </div>
            <DialogFooter>
              <Button type="submit" loading={submitting}>
                Create term
              </Button>
            </DialogFooter>
          </form>
        </FormProvider>
      </DialogContent>
    </Dialog>
  );
}
