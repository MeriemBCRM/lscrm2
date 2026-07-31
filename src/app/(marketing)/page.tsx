import type { Metadata } from "next";
import Link from "next/link";
import {
  CalendarDaysIcon,
  CheckSquareIcon,
  ClipboardListIcon,
  GraduationCapIcon,
  LanguagesIcon,
  SchoolIcon,
  UsersIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Linguo — Language School CRM",
  description: "Multi-tenant CRM for language schools: students, teachers, courses, and attendance.",
};

const FEATURES = [
  { icon: UsersIcon, title: "Students", description: "Track enrollment, status, and contact details in one place." },
  { icon: GraduationCapIcon, title: "Teachers", description: "Manage staff, specializations, and course assignments." },
  { icon: SchoolIcon, title: "Courses", description: "Run recurring offerings across languages, levels, and terms." },
  { icon: ClipboardListIcon, title: "Enrollments", description: "Capacity-aware sign-ups with per-term tracking." },
  { icon: CalendarDaysIcon, title: "Sessions", description: "A conflict-free timetable for every teacher and room." },
  { icon: CheckSquareIcon, title: "Attendance", description: "Mark and review attendance, roster by roster." },
];

export default function MarketingPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-16 items-center justify-between border-b border-border px-6">
        <div className="flex items-center gap-2">
          <LanguagesIcon className="size-5 text-primary" />
          <span className="text-sm font-semibold">Linguo</span>
        </div>
        <Button render={<Link href="/login" />} variant="outline" size="sm">
          Sign in
        </Button>
      </header>

      <main className="flex-1">
        <section className="mx-auto flex max-w-4xl flex-col items-center gap-6 px-6 py-24 text-center">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            The CRM built for language schools
          </h1>
          <p className="max-w-2xl text-lg text-muted-foreground">
            Students, teachers, courses, terms, enrollments, timetables, and attendance — one
            multi-tenant workspace, correctly scoped by role from day one.
          </p>
          <div className="flex gap-3">
            <Button render={<Link href="/login" />} size="lg">
              Sign in
            </Button>
          </div>
        </section>

        <section className="mx-auto grid max-w-5xl grid-cols-1 gap-4 px-6 pb-24 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <Card key={feature.title}>
              <CardContent className="space-y-2 p-6">
                <div className="flex size-9 items-center justify-center rounded-md bg-accent text-accent-foreground">
                  <feature.icon className="size-4" />
                </div>
                <h2 className="text-sm font-semibold">{feature.title}</h2>
                <p className="text-sm text-muted-foreground">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </section>
      </main>

      <footer className="border-t border-border px-6 py-6 text-center text-sm text-muted-foreground">
        Linguo — a multi-tenant language school CRM.
      </footer>
    </div>
  );
}
