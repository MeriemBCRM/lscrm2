"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { EditIcon, PlusIcon } from "lucide-react";
import { FormProvider, useForm } from "react-hook-form";

// Backend-owned — not on disk yet, see CONTRACTS.md §2. `createSchool`
// invites the owner via the §5.4 pattern (role SCHOOL_ADMIN); `updateSchool`
// is reused from the settings form (§7.1) but this form additionally
// exposes `plan`/`status`, which only SUPER_ADMIN may set.
import { createSchoolSchema, updateSchoolSchema, type CreateSchoolInput, type UpdateSchoolInput } from "@/features/schools/schemas/school";
import { createSchool, updateSchool } from "@/features/schools/actions/schools";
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
import { SimpleSelect } from "@/components/ui/select";
import { useToast } from "@/components/ui/toaster";

import { SCHOOL_PLAN_OPTIONS, SCHOOL_STATUS_OPTIONS, type School } from "./school-types";

export function SchoolFormDialog({ school }: { school?: School }) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();
  const toast = useToast();

  const createForm = useForm<CreateSchoolInput>({
    resolver: zodResolver(createSchoolSchema),
    defaultValues: {
      name: "",
      slug: "",
      plan: "starter",
      currency: "USD",
      timezone: "UTC",
      owner_email: "",
      owner_full_name: "",
    },
  });

  const editForm = useForm<UpdateSchoolInput>({
    resolver: zodResolver(updateSchoolSchema),
    defaultValues: school
      ? {
          name: school.name,
          plan: school.plan,
          status: school.status,
          currency: school.currency,
          timezone: school.timezone,
        }
      : undefined,
  });

  async function onCreate(values: CreateSchoolInput) {
    setSubmitting(true);
    try {
      const result = await createSchool(values);
      if (!result.ok) {
        toast.error(result.error.message);
        return;
      }
      toast.success("School created — owner invite sent");
      createForm.reset();
      router.refresh();
      setOpen(false);
    } finally {
      setSubmitting(false);
    }
  }

  async function onEdit(values: UpdateSchoolInput) {
    if (!school) return;
    setSubmitting(true);
    try {
      const result = await updateSchool({ id: school.id, data: values });
      if (!result.ok) {
        toast.error(result.error.message);
        return;
      }
      toast.success("School updated");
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
          school ? (
            <Button type="button" variant="ghost" size="icon" aria-label="Edit school">
              <EditIcon />
            </Button>
          ) : (
            <Button type="button">
              <PlusIcon />
              New school
            </Button>
          )
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{school ? "Edit school" : "New school"}</DialogTitle>
          <DialogDescription>
            {school ? "Update this school's plan and details." : "Creates the tenant and invites its owner as SCHOOL_ADMIN."}
          </DialogDescription>
        </DialogHeader>

        {school ? (
          <FormProvider {...editForm}>
            <form className="space-y-4" onSubmit={editForm.handleSubmit(onEdit)} noValidate>
              <FormField<UpdateSchoolInput> name="name" label="Name">
                <Input {...editForm.register("name")} />
              </FormField>
              <div className="grid grid-cols-2 gap-4">
                <FormField<UpdateSchoolInput> name="plan" label="Plan">
                  <SimpleSelect
                    value={editForm.watch("plan") ?? null}
                    onValueChange={(value) => editForm.setValue("plan", value as UpdateSchoolInput["plan"], { shouldValidate: true })}
                    options={SCHOOL_PLAN_OPTIONS}
                    aria-label="Plan"
                  />
                </FormField>
                <FormField<UpdateSchoolInput> name="status" label="Status">
                  <SimpleSelect
                    value={editForm.watch("status") ?? null}
                    onValueChange={(value) => editForm.setValue("status", value as UpdateSchoolInput["status"], { shouldValidate: true })}
                    options={SCHOOL_STATUS_OPTIONS}
                    aria-label="Status"
                  />
                </FormField>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField<UpdateSchoolInput> name="currency" label="Currency">
                  <Input {...editForm.register("currency")} />
                </FormField>
                <FormField<UpdateSchoolInput> name="timezone" label="Timezone">
                  <Input {...editForm.register("timezone")} />
                </FormField>
              </div>
              <DialogFooter>
                <Button type="submit" loading={submitting}>
                  Save changes
                </Button>
              </DialogFooter>
            </form>
          </FormProvider>
        ) : (
          <FormProvider {...createForm}>
            <form className="space-y-4" onSubmit={createForm.handleSubmit(onCreate)} noValidate>
              <div className="grid grid-cols-2 gap-4">
                <FormField<CreateSchoolInput> name="name" label="School name">
                  <Input {...createForm.register("name")} />
                </FormField>
                <FormField<CreateSchoolInput> name="slug" label="Slug">
                  <Input placeholder="acme-language" {...createForm.register("slug")} />
                </FormField>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField<CreateSchoolInput> name="owner_full_name" label="Owner name">
                  <Input {...createForm.register("owner_full_name")} />
                </FormField>
                <FormField<CreateSchoolInput>
                  name="owner_email"
                  label="Owner email"
                  description="Sent an invite as SCHOOL_ADMIN."
                >
                  <Input type="email" {...createForm.register("owner_email")} />
                </FormField>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <FormField<CreateSchoolInput> name="plan" label="Plan">
                  <SimpleSelect
                    value={createForm.watch("plan") ?? null}
                    onValueChange={(value) => createForm.setValue("plan", value as CreateSchoolInput["plan"], { shouldValidate: true })}
                    options={SCHOOL_PLAN_OPTIONS}
                    aria-label="Plan"
                  />
                </FormField>
                <FormField<CreateSchoolInput> name="currency" label="Currency">
                  <Input {...createForm.register("currency")} />
                </FormField>
                <FormField<CreateSchoolInput> name="timezone" label="Timezone">
                  <Input {...createForm.register("timezone")} />
                </FormField>
              </div>
              <DialogFooter>
                <Button type="submit" loading={submitting}>
                  Create school
                </Button>
              </DialogFooter>
            </form>
          </FormProvider>
        )}
      </DialogContent>
    </Dialog>
  );
}
