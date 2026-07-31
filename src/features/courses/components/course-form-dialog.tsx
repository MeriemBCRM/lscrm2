"use client";

import { useState } from "react";
import { PlusIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { CourseForm, type TeacherOption } from "./course-form";

export function CourseCreateDialog({ teacherOptions }: { teacherOptions: TeacherOption[] }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button type="button">
            <PlusIcon />
            Add course
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add course</DialogTitle>
          <DialogDescription>Create a new recurring course offering.</DialogDescription>
        </DialogHeader>
        <CourseForm teacherOptions={teacherOptions} onSuccess={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
