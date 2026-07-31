"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";

// Backend-owned — not on disk yet, see CONTRACTS.md §2.
import { createCourseSchema, type CreateCourseInput } from "@/features/courses/schemas/course";
import { createCourse, updateCourse } from "@/features/courses/actions/courses";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { SimpleSelect } from "@/components/ui/select";
import { useToast } from "@/components/ui/toaster";

import { COURSE_STATUS_OPTIONS, type Course } from "./course-types";

export interface TeacherOption {
  value: string;
  label: string;
}

export function CourseForm({
  course,
  teacherOptions,
  onSuccess,
}: {
  course?: Course;
  teacherOptions: TeacherOption[];
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<CreateCourseInput>({
    resolver: zodResolver(createCourseSchema),
    defaultValues: course
      ? {
          title: course.title,
          language: course.language,
          level: course.level,
          duration_weeks: course.duration_weeks,
          price: course.price,
          teacher_id: course.teacher_id,
          capacity: course.capacity,
          status: course.status,
        }
      : {
          title: "",
          language: "",
          level: "",
          duration_weeks: 8,
          price: 0,
          teacher_id: null,
          capacity: 10,
          status: "upcoming",
        },
  });

  async function onSubmit(values: CreateCourseInput) {
    setSubmitting(true);
    try {
      const result = course ? await updateCourse({ id: course.id, data: values }) : await createCourse(values);
      if (!result.ok) {
        toast.error(result.error.message);
        return;
      }
      toast.success(course ? "Course updated" : "Course created");
      router.refresh();
      onSuccess?.();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <FormProvider {...form}>
      <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormField<CreateCourseInput> name="title" label="Title">
          <Input placeholder="French B1" {...form.register("title")} />
        </FormField>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField<CreateCourseInput> name="language" label="Language">
            <Input placeholder="French" {...form.register("language")} />
          </FormField>
          <FormField<CreateCourseInput> name="level" label="Level">
            <Input placeholder="B1" {...form.register("level")} />
          </FormField>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <FormField<CreateCourseInput> name="duration_weeks" label="Duration (weeks)">
            <Input type="number" min={1} {...form.register("duration_weeks", { valueAsNumber: true })} />
          </FormField>
          <FormField<CreateCourseInput> name="price" label="Price">
            <Input type="number" min={0} step="0.01" {...form.register("price", { valueAsNumber: true })} />
          </FormField>
          <FormField<CreateCourseInput> name="capacity" label="Capacity">
            <Input type="number" min={1} {...form.register("capacity", { valueAsNumber: true })} />
          </FormField>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField<CreateCourseInput> name="teacher_id" label="Teacher">
            <SimpleSelect
              value={form.watch("teacher_id")}
              onValueChange={(value) => form.setValue("teacher_id", value, { shouldValidate: true })}
              options={teacherOptions}
              placeholder="Unassigned"
              aria-label="Teacher"
            />
          </FormField>
          <FormField<CreateCourseInput> name="status" label="Status">
            <SimpleSelect
              value={form.watch("status") ?? null}
              onValueChange={(value) => form.setValue("status", value as CreateCourseInput["status"], { shouldValidate: true })}
              options={COURSE_STATUS_OPTIONS}
              aria-label="Status"
            />
          </FormField>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="submit" loading={submitting}>
            {course ? "Save changes" : "Create course"}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
