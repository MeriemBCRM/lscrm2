"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon } from "lucide-react";
import { FormProvider, useForm } from "react-hook-form";

// Backend-owned — not on disk yet, see CONTRACTS.md §2. `createSession`
// catches the teacher/room `EXCLUDE` overlap constraints and returns a
// readable `ConflictError` (§7.1) — surfaced here as a toast.
import { createSessionSchema, type CreateSessionInput } from "@/features/sessions/schemas/session";
import { createSession, updateSession } from "@/features/sessions/actions/sessions";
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
import { SimpleSelect, type SimpleSelectOption } from "@/components/ui/select";
import { useToast } from "@/components/ui/toaster";

import type { Session } from "./session-types";

/** Converts a `datetime-local` input value (local wall-clock, no offset) to a UTC ISO string. */
function localInputToIso(value: string): string {
  return new Date(value).toISOString();
}

/** Converts a UTC ISO timestamp to the local `datetime-local` input format (`yyyy-MM-ddTHH:mm`). */
function isoToLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function SessionFormDialog({
  session,
  courseOptions,
  teacherOptions,
  trigger,
}: {
  session?: Session;
  courseOptions: SimpleSelectOption[];
  teacherOptions: SimpleSelectOption[];
  trigger?: React.ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();
  const toast = useToast();

  const form = useForm<CreateSessionInput>({
    resolver: zodResolver(createSessionSchema),
    defaultValues: session
      ? {
          course_id: session.course_id,
          teacher_id: session.teacher_id,
          start_at: isoToLocalInput(session.start_at),
          end_at: isoToLocalInput(session.end_at),
          room: session.room ?? "",
        }
      : { course_id: "", teacher_id: null, start_at: "", end_at: "", room: "" },
  });

  async function onSubmit(values: CreateSessionInput) {
    setSubmitting(true);
    try {
      const payload = {
        ...values,
        start_at: localInputToIso(values.start_at),
        end_at: localInputToIso(values.end_at),
      };
      const result = session
        ? await updateSession({ id: session.id, data: payload })
        : await createSession(payload);

      if (!result.ok) {
        toast.error(result.error.message);
        return;
      }
      toast.success(session ? "Session updated" : "Session scheduled");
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
          trigger ?? (
            <Button type="button">
              <PlusIcon />
              Schedule session
            </Button>
          )
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{session ? "Edit session" : "Schedule session"}</DialogTitle>
          <DialogDescription>
            Overlapping bookings for the same teacher or room are rejected automatically.
          </DialogDescription>
        </DialogHeader>
        <FormProvider {...form}>
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <FormField<CreateSessionInput> name="course_id" label="Course">
              <SimpleSelect
                value={form.watch("course_id") || null}
                onValueChange={(value) => form.setValue("course_id", value, { shouldValidate: true })}
                options={courseOptions}
                placeholder="Select a course"
                aria-label="Course"
              />
            </FormField>
            <FormField<CreateSessionInput> name="teacher_id" label="Teacher">
              <SimpleSelect
                value={form.watch("teacher_id")}
                onValueChange={(value) => form.setValue("teacher_id", value, { shouldValidate: true })}
                options={teacherOptions}
                placeholder="Unassigned"
                aria-label="Teacher"
              />
            </FormField>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField<CreateSessionInput> name="start_at" label="Starts">
                <Input type="datetime-local" {...form.register("start_at")} />
              </FormField>
              <FormField<CreateSessionInput> name="end_at" label="Ends">
                <Input type="datetime-local" {...form.register("end_at")} />
              </FormField>
            </div>
            <FormField<CreateSessionInput> name="room" label="Room">
              <Input placeholder="Room 2" {...form.register("room")} />
            </FormField>
            <DialogFooter>
              <Button type="submit" loading={submitting}>
                {session ? "Save changes" : "Schedule"}
              </Button>
            </DialogFooter>
          </form>
        </FormProvider>
      </DialogContent>
    </Dialog>
  );
}
