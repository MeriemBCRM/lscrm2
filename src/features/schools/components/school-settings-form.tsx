"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";

// Backend-owned — not on disk yet, see CONTRACTS.md §2. `updateSchoolSchema`
// covers exactly the settings fields listed in §7.1 (name, address, phone,
// contact_email, website, brand_color, currency, timezone) — plan/status
// are super-admin-only and intentionally not part of this form.
import { updateSchoolSettingsSchema, type UpdateSchoolSettingsInput } from "@/features/schools/schemas/school";
import { updateSchool } from "@/features/schools/actions/schools";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toaster";

import type { School } from "./school-types";

/**
 * Always seeded from the real, previously-fetched school row (`school`
 * prop) — never hardcoded placeholder defaults. The prior system's settings
 * screen overwrote real data with defaults on save; this form can't
 * reproduce that because every field starts from `school`.
 */
export function SchoolSettingsForm({ school }: { school: School }) {
  const router = useRouter();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<UpdateSchoolSettingsInput>({
    resolver: zodResolver(updateSchoolSettingsSchema),
    defaultValues: {
      name: school.name,
      address: school.address ?? "",
      phone: school.phone ?? "",
      contact_email: school.contact_email ?? "",
      website: school.website ?? "",
      brand_color: school.brand_color ?? "",
      currency: school.currency,
      timezone: school.timezone,
    },
  });

  async function onSubmit(values: UpdateSchoolSettingsInput) {
    setSubmitting(true);
    try {
      const result = await updateSchool({ id: school.id, data: values });
      if (!result.ok) {
        toast.error(result.error.message);
        return;
      }
      toast.success("Settings saved");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>School settings</CardTitle>
        <CardDescription>Visible to staff across your school.</CardDescription>
      </CardHeader>
      <CardContent>
        <FormProvider {...form}>
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <FormField<UpdateSchoolSettingsInput> name="name" label="School name">
              <Input {...form.register("name")} />
            </FormField>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField<UpdateSchoolSettingsInput> name="contact_email" label="Contact email">
                <Input type="email" {...form.register("contact_email")} />
              </FormField>
              <FormField<UpdateSchoolSettingsInput> name="phone" label="Phone">
                <Input {...form.register("phone")} />
              </FormField>
            </div>
            <FormField<UpdateSchoolSettingsInput> name="website" label="Website">
              <Input type="url" placeholder="https://" {...form.register("website")} />
            </FormField>
            <FormField<UpdateSchoolSettingsInput> name="address" label="Address">
              <Input {...form.register("address")} />
            </FormField>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField<UpdateSchoolSettingsInput> name="currency" label="Currency" description="ISO 4217, e.g. USD">
                <Input {...form.register("currency")} />
              </FormField>
              <FormField<UpdateSchoolSettingsInput> name="timezone" label="Timezone" description="IANA name">
                <Input {...form.register("timezone")} />
              </FormField>
              <FormField<UpdateSchoolSettingsInput> name="brand_color" label="Brand color">
                <Input type="color" className="h-9 px-1" {...form.register("brand_color")} />
              </FormField>
            </div>
            <div className="flex justify-end pt-2">
              <Button type="submit" loading={submitting}>
                Save settings
              </Button>
            </div>
          </form>
        </FormProvider>
      </CardContent>
    </Card>
  );
}
