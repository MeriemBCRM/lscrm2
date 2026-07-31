# CONTRACTS — Core MVP build spec

This is the single source of truth for the rebuild of `lscrm` ("Linguo"), a
multi-tenant language-school CRM. It was derived from a full reverse-
engineering audit of a prior prototype (kept at
`docs/audit/` in this repo if present — do not need to read it, everything
load-bearing is summarized here). This document exists so two agents —
**backend** and **frontend** — can build in parallel against the same
interfaces without stepping on each other's files.

**Scope for this pass ("Core MVP"):** foundation, auth/RBAC with correct
RLS, and seven modules: Schools, Students, Teachers, Courses, Terms,
Enrollments, Sessions (timetable), Attendance. Everything else (homework,
exams, messaging, finance, billing, analytics, parent portal depth, AI
assistant) is out of scope for this pass — do not build it, do not stub
mock data for it, do not add nav links to it.

**The one non-negotiable:** the prior system's fatal defect was Row Level
Security that checked tenant but never role, so any authenticated student
or parent had full write access to every table in their school via the
public anon key. **Never write a `FOR ALL` policy on a business table.**
Every RLS policy names a role and a verb. This is priority zero.

---

## 0. Environment reality check

There is no live Supabase project connected to this workspace. You cannot
run `supabase db push`, `supabase gen types`, or hit a real database.
Deliverables are:

- Correct, complete SQL migration files under `supabase/migrations/`
  (idempotent, ordered, following Supabase CLI naming
  `YYYYMMDDHHMMSS_description.sql`).
- A hand-authored `src/types/database.generated.ts` that matches the schema
  **exactly** in the shape `supabase gen types typescript` would produce
  (see §5). This file currently exists as a placeholder — replace it
  wholesale.
- `supabase/seed.sql` that is valid SQL a reviewer can read and trust, even
  though it won't be executed in this session.

Verify your own work with `pnpm exec tsc --noEmit` and `pnpm lint`, not with
a running database. If you want to sanity-check `pnpm build`, copy
`.env.example` to `.env.local` and fill in placeholder (non-empty) values —
it's gitignored.

**Next.js 16 changed two things relevant here — do not use your training-data
defaults:**

1. `middleware.ts` is now `proxy.ts` (exported function name `proxy`). It
   already exists at `src/proxy.ts` — done, do not recreate it.
2. Cache Components (`cacheComponents: true`) is **not** enabled in this
   project (`next.config.ts` doesn't set it). That means the classic
   caching model applies: pages are dynamic by default, `unstable_cache`
   and `revalidateTag`/`revalidatePath` work as in Next.js 14/15. Do not use
   `'use cache'` / `cacheLife` / `cacheTag` / `updateTag` — those belong to
   Cache Components, which is off.

---

## 1. Already built — do not recreate

| File | What it is |
|---|---|
| `next.config.ts`, `tsconfig.json`, `eslint.config.mjs` | Strict TS, no `ignoreBuildErrors`, `asChild`/raw-palette lint rules |
| `src/app/globals.css` | Full token system: palette → semantic → runtime brand override |
| `src/app/layout.tsx` | Root layout with `next-themes` |
| `src/proxy.ts` | Route protection (see file — optimistic JWT-claim check only, no DB query) |
| `src/lib/config/env.ts` | Zod-validated env, fails at boot |
| `src/lib/db/supabase/{client,server,admin}.ts` | The three Supabase client factories — browser/server/service-role |
| `src/lib/auth/permissions.ts` | `Role`, `Permission`, `hasPermission()`, `ROLE_HOME`, `ROUTE_ROLE_MAP` |
| `src/lib/auth/session.ts` | `getCurrentUser()` — `React.cache()`-memoised, JWT-claim-first with `profiles` fallback |
| `src/lib/auth/guards.ts` | `requirePermission()`, `requireUser()`, `requireUserOrRedirect()` (fixes the OAuth/no-profile infinite redirect loop — use this in `(app)/layout.tsx`) |
| `src/lib/auth/actions.ts` + `schemas.ts` | `signIn()`, `signOut()` server actions for the login page |
| `src/lib/errors/index.ts` | `ForbiddenError`, `ValidationError`, `NotFoundError`, `ConflictError`, `UnauthenticatedError`, `ActionResult<T>`, `ok()`, `toActionError()` |
| `src/lib/utils/{cn,invariant}.ts` | — |
| `src/types/database.generated.ts` | **Placeholder** — backend replaces with real generated types |
| Folder skeleton | `src/features/{schools,students,teachers,courses,enrollments,sessions,attendance}/{components,schemas,queries,actions,services}/` all exist, empty |

Read these files before writing code that depends on them — their exact
exports matter (e.g. `requirePermission` returns a `SessionUser` with
`{ id, email, role, schoolId, fullName }`).

Note: `terms` has no feature folder yet because it's simple enough to live
inside `features/enrollments/` (backend: `enrollments/schemas/term.ts`,
`enrollments/queries/terms.ts`, `enrollments/actions/terms.ts`; frontend: a
term picker inside `enrollments/components/`).

---

## 2. File ownership — hard boundary

Two agents build concurrently. To avoid conflicting edits:

**Backend owns:**
```
supabase/**
src/lib/db/**                          (except the three supabase/*.ts client files, already built)
src/lib/domain/**
src/types/database.generated.ts
src/features/*/actions/**
src/features/*/queries/**
src/features/*/schemas/**
src/features/*/services/**
```

**Frontend owns:**
```
src/components/**
src/app/**
src/features/*/components/**
```

**Neither touches:** anything listed in §1 as already built, or the other
side's tree. If you find a genuine bug in a §1 file, note it in your final
summary instead of editing it.

If frontend needs a query/action that doesn't exist yet, **write the
feature component against the signature specified in §6 below** (import
it, call it, handle its `ActionResult`) even though the implementation
file doesn't exist on disk yet during your run — that's expected; backend
is filling it in in parallel against the same signatures. Do not
implement stub logic yourself in `src/features/*/actions` or `queries`.

---

## 3. Domain vocabulary

| Concept | Name | Table |
|---|---|---|
| A recurring offering ("French B1") | **Course** | `courses` |
| One dated occurrence of a course | **Session** | `sessions` |
| An academic period ("Fall 2026") | **Term** | `terms` |
| A student's place in a course for a term | **Enrolment** | `enrollments` |

Never use `class` / `classes` / `class_sessions` anywhere — that vocabulary
collision was the single most confusing defect in the prior system.

## 4. Naming conventions

| Thing | Convention | Example |
|---|---|---|
| Files | `kebab-case.ts` | `student-registration-form.tsx` |
| Components | `PascalCase` | `StudentsTable` |
| Server actions | `verbNoun` | `createStudent`, `markAttendance` |
| Queries | `getNoun` / `listNoun` | `getStudentById`, `listStudents` |
| Repositories | `noun.repo.ts` | `students.repo.ts` |
| Schemas | `nounVerbSchema` | `createStudentSchema` |
| DB tables/columns | `snake_case` | `first_name`, `class_sessions` (never — see above) |
| Permissions | `resource:action` | `students:delete` |

---

## 5. Database schema — Core MVP

PostgreSQL via Supabase. `public` schema. Enable `pgcrypto` (for
`gen_random_uuid()`) and `btree_gist` (for the `EXCLUDE` constraints below).

### 5.1 Enums

```sql
create type user_role as enum ('SUPER_ADMIN','SCHOOL_ADMIN','TEACHER','STUDENT','PARENT');
create type school_plan as enum ('starter','growth','enterprise');
create type school_status as enum ('trial','active','suspended','cancelled');
create type student_status as enum ('trial','active','paused','inactive');
create type teacher_status as enum ('active','on_leave','inactive');
create type course_status as enum ('upcoming','active','completed','archived');
create type enrollment_status as enum ('trial','active','paused','completed','cancelled');
create type session_status as enum ('scheduled','in_progress','completed','cancelled');
create type attendance_status as enum ('present','late','absent','excused');
```

### 5.2 Tables

**`schools`** — tenant root
`id` uuid pk · `name` text not null · `slug` text not null unique · `plan`
school_plan not null default `'starter'` · `status` school_status not null
default `'trial'` · `currency` text not null default `'USD'` (ISO 4217) ·
`timezone` text not null default `'UTC'` (IANA name) · `address`, `phone`,
`contact_email`, `website` text · `brand_color` text · `trial_ends_at`
timestamptz · `deleted_at` timestamptz · `created_at`, `updated_at`
timestamptz not null default `now()`, maintained by trigger.

**`profiles`** — identity, 1:1 with `auth.users`
`id` uuid pk references `auth.users(id)` on delete cascade · `email` text
not null · `full_name` text · `role` user_role · `school_id` uuid
references `schools(id)` on delete cascade · `created_at`, `updated_at`.
`role` is **nullable** at the DB level (see `handle_new_user` in §5.4 — a
brand-new auth user may not have one yet); application code must always
treat a null role as "not yet provisioned," never crash on it.
`CHECK (role IS NULL OR role = 'SUPER_ADMIN' OR school_id IS NOT NULL)`.
Unique index on `email`.

**`students`**
`id` uuid pk · `school_id` uuid not null references `schools` cascade ·
`profile_id` uuid references `profiles(id)` on delete set null, unique
where not null (portal access, nullable — most students won't have login)
· `student_number` text not null · `first_name`, `last_name` text not null
· `email`, `phone` text · `date_of_birth` date · `address` text · `status`
student_status not null default `'trial'` · `notes` text · `deleted_at`
timestamptz · `created_at`, `updated_at`.
`unique (school_id, student_number)`. Index `(school_id, status)`.

**`parent_students`** — link table, MVP scope is read access for a parent to their linked children only (write UI is out of scope this pass, but the table and RLS must exist so it's not a fabricated dead end)
`id` uuid pk · `school_id` uuid not null references `schools` cascade ·
`parent_id` uuid not null references `profiles(id)` cascade · `student_id`
uuid not null references `students(id)` cascade · `relationship` text ·
`created_at`. `unique (parent_id, student_id)`.

**`teachers`** — 1:1 extension of `profiles` (deliberate — keep it, it's
correct: every FK that points at "a teacher" points at `profiles(id)`)
`id` uuid pk references `profiles(id)` cascade · `school_id` uuid not null
references `schools` cascade · `specialization` text · `languages` text[]
default `'{}'` · `phone`, `bio` text · `status` teacher_status not null
default `'active'` · `deleted_at` timestamptz · `created_at`, `updated_at`.

**`courses`**
`id` uuid pk · `school_id` uuid not null references `schools` cascade ·
`title`, `language`, `level` text not null · `duration_weeks` int not null
default 1 · `price` numeric(10,2) not null default 0 · `teacher_id` uuid
references `profiles(id)` on delete set null · `capacity` int not null
default 1, `CHECK (capacity > 0)` · `status` course_status not null default
`'upcoming'` · `deleted_at` timestamptz · `created_at`, `updated_at`. Index
`(school_id, status)`, `(teacher_id)`.

**`terms`**
`id` uuid pk · `school_id` uuid not null references `schools` cascade ·
`name` text not null · `start_date`, `end_date` date not null,
`CHECK (end_date > start_date)` · `created_at`. `unique (school_id, name)`.

**`enrollments`**
`id` uuid pk · `school_id` uuid not null references `schools` cascade ·
`student_id` uuid not null references `students` cascade · `course_id`
uuid not null references `courses` cascade · `term_id` uuid not null
references `terms` cascade · `status` enrollment_status not null default
`'trial'` · `price_snapshot` numeric(10,2) not null (captured from
`courses.price` at enrolment time — the price a term change later must not
retroactively alter) · `enrolled_at` timestamptz not null default `now()`
· `completed_at` timestamptz · `created_at`, `updated_at`.
`unique (student_id, course_id, term_id)` — re-enrolment across terms is
allowed; re-enrolment within the same term is not. Index `(school_id)`,
`(course_id)`, `(student_id)`.
**Capacity enforcement:** a trigger (`before insert`) rejects an insert
where `(select count(*) from enrollments where course_id = new.course_id
and term_id = new.term_id and status not in ('cancelled')) >=
(select capacity from courses where id = new.course_id)`. Raise a clear
exception message; the action layer translates it to `ConflictError`.

**`sessions`**
`id` uuid pk · `school_id` uuid not null references `schools` cascade ·
`course_id` uuid not null references `courses` cascade · `teacher_id` uuid
references `profiles(id)` on delete set null · `start_at`, `end_at`
timestamptz not null, `CHECK (end_at > start_at)` · `status`
session_status not null default `'scheduled'` · `room` text ·
`cancellation_reason` text · `created_at`, `updated_at`. Index
`(school_id, start_at)`, `(course_id)`, `(teacher_id)`.
**Conflict constraints** (requires `btree_gist`):
```sql
alter table sessions add constraint sessions_no_teacher_overlap
  exclude using gist (teacher_id with =, tstzrange(start_at, end_at) with &&)
  where (teacher_id is not null and status <> 'cancelled');

alter table sessions add constraint sessions_no_room_overlap
  exclude using gist (room with =, tstzrange(start_at, end_at) with &&)
  where (room is not null and status <> 'cancelled');
```

**`attendance`**
`id` uuid pk · `school_id` uuid not null references `schools` cascade ·
`session_id` uuid not null references `sessions` cascade · `student_id`
uuid not null references `students` cascade · `status` attendance_status
not null default `'present'` · `notes` text · `marked_by` uuid references
`profiles(id)` on delete set null · `marked_at` timestamptz not null
default `now()` · `created_at`, `updated_at`. `unique (session_id,
student_id)`. Index `(school_id)`, `(session_id)`, `(student_id, status)`.

### 5.3 Triggers

- `set_updated_at()` — generic, attach to every table with `updated_at`.
- `handle_new_user()` on `auth.users` **after insert**, `security definer`:
  inserts a `profiles` row from `new.raw_user_meta_data->>'role'` /
  `->>'school_id'` / `->>'full_name'` (cast appropriately, `null` if
  absent), `on conflict (id) do nothing`. This must fire for **every** new
  auth user, invited or not — see §5.4 for why. This is the fix for the
  prior system's critical defect where OAuth signups with no profile row
  caused an infinite redirect loop.
- Enrollment capacity trigger — see `enrollments` above.

### 5.4 Provisioning flow (carry forward, corrected)

The prior system's invite flow inserted `profiles` from **application
code** after calling `admin.inviteUserByEmail()` — a non-atomic two-step
write (defect: if the second step failed, an orphaned auth user with no
profile existed). Fix: pass role/school_id through the invite call's
`options.data`, and let `handle_new_user()` create the profile atomically
with the `auth.users` insert.

```ts
// backend: src/features/teachers/actions/create-teacher.ts (illustrative)
const { data: invited } = await adminClient.auth.admin.inviteUserByEmail(email, {
  redirectTo: `${env.NEXT_PUBLIC_SITE_URL}/auth/callback?next=/reset-password`,
  data: { role: "TEACHER", school_id: actor.schoolId, full_name: fullName },
});
// profiles row now exists via the trigger — only the domain-table insert remains
await teachersRepo.create({ id: invited.user.id, schoolId: actor.schoolId, ...rest });
```

Apply the same pattern for student portal invites (role `STUDENT`) later —
out of scope this pass (students in Core MVP do not get portal accounts;
`profile_id` stays null for all seeded students).

### 5.5 Custom access token hook

Write this function and its grants in a migration. It cannot be
*registered* without dashboard/API access to a live project — add a loud
comment in the migration file and a paragraph in `README.md` explaining the
one manual step ("Authentication → Hooks → Custom Access Token" in the
Supabase dashboard, select this function).

```sql
create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb language plpgsql stable as $$
declare claims jsonb; user_role text; user_school uuid;
begin
  select role::text, school_id into user_role, user_school
  from public.profiles where id = (event->>'user_id')::uuid;

  claims := event->'claims';
  if user_role is not null then
    claims := jsonb_set(claims, '{app_metadata,role}', to_jsonb(user_role));
    claims := jsonb_set(claims, '{app_metadata,school_id}', to_jsonb(user_school));
  end if;
  return jsonb_set(event, '{claims}', claims);
end; $$;

grant execute on function public.custom_access_token_hook to supabase_auth_admin;
revoke execute on function public.custom_access_token_hook from authenticated, anon, public;
grant all on table public.profiles to supabase_auth_admin;
```

`src/lib/auth/session.ts` already prefers the claim and falls back to a
`profiles` query, so the app works whether or not the hook is registered
on a given deployment.

### 5.6 Row Level Security — the point of this whole rebuild

Enable RLS on every table. **No `FOR ALL` policy on any business table —
ever.** Every policy names exactly one role (or a small explicit set) and
exactly one verb. Two helper functions, `security definer`, `stable`:

```sql
create function public.auth_role() returns user_role
language sql stable security definer as $$
  select role from public.profiles where id = auth.uid()
$$;

create function public.auth_school_id() returns uuid
language sql stable security definer as $$
  select school_id from public.profiles where id = auth.uid()
$$;
```

Per-table policy shape (illustrative for `students`; apply the same
decomposition — role + verb + ownership — to every table in §5.2):

```sql
create policy students_staff_select on public.students for select
  using (school_id = auth_school_id() and auth_role() in ('SCHOOL_ADMIN','TEACHER'));

create policy students_self_select on public.students for select
  using (profile_id = auth.uid());

create policy students_parent_select on public.students for select
  using (exists (select 1 from public.parent_students ps
                 where ps.student_id = students.id and ps.parent_id = auth.uid()));

create policy students_admin_insert on public.students for insert
  with check (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN');

create policy students_admin_update on public.students for update
  using (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN')
  with check (school_id = auth_school_id());

create policy students_admin_delete on public.students for delete
  using (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN');
```

Role capability per table for this scope:

| Table | SELECT | INSERT/UPDATE/DELETE |
|---|---|---|
| `schools` | own school only (all roles); `SUPER_ADMIN` all | `SUPER_ADMIN` only |
| `profiles` | own row; `SCHOOL_ADMIN`/`TEACHER` see school-mates; `SUPER_ADMIN` all | own row `UPDATE` (full_name only — enforce via trigger or column-level grant, not a broad policy); everything else via service-role only (no client insert/delete policy at all) |
| `students` | `SCHOOL_ADMIN`/`TEACHER`: school-scoped. `STUDENT`: self (`profile_id = auth.uid()`). `PARENT`: via `parent_students` | `SCHOOL_ADMIN` only |
| `parent_students` | own row (`parent_id = auth.uid()`); `SCHOOL_ADMIN` school-scoped | `SCHOOL_ADMIN` only |
| `teachers` | school-scoped, all five roles (needed for course listings, "taught by") | `SCHOOL_ADMIN`; `TEACHER` may `UPDATE` own row (`id = auth.uid()`) |
| `courses` | school-scoped, all five roles | `SCHOOL_ADMIN` insert/delete; `SCHOOL_ADMIN` or assigned `TEACHER` (`teacher_id = auth.uid()`) update |
| `terms` | school-scoped, all five roles | `SCHOOL_ADMIN` only |
| `enrollments` | `SCHOOL_ADMIN`/`TEACHER`: school-scoped. `STUDENT`: self. `PARENT`: via link | `SCHOOL_ADMIN` only |
| `sessions` | school-scoped, all five roles | `SCHOOL_ADMIN` insert/delete; `SCHOOL_ADMIN` or session's `teacher_id = auth.uid()` update |
| `attendance` | `SCHOOL_ADMIN`/`TEACHER`: school-scoped (teacher ideally own sessions — acceptable to scope to school for this pass, note as follow-up). `STUDENT`: self. `PARENT`: via link | **`SCHOOL_ADMIN` and `TEACHER` only.** Never `STUDENT`/`PARENT` — this exact gap (a student marking their own attendance) was the audited system's proof-of-concept exploit. |

Write `supabase/tests/*.sql` pgTAP tests covering, at minimum, per table:
a positive case for every allowed role+verb above, and a negative case
proving `STUDENT` and `PARENT` cannot write to `students`, `enrollments`,
`sessions`, or `attendance`. This is the regression test for the defect
this whole rebuild exists to fix — do not skip it for time.

### 5.7 Seed data

`supabase/seed.sql`: two schools with realistic data — for each, one
`SCHOOL_ADMIN`, two `TEACHER`s, ~15 `STUDENT` rows (most without portal
`profile_id`), 3-4 `courses`, one current `term`, ~10 `enrollments`
respecting capacity, a week of `sessions`, and `attendance` rows for past
sessions. Use the documented Supabase pattern for seeding `auth.users`
directly (`crypt()` from `pgcrypto`/`pgsodium`, `email_confirmed_at` set)
so seeded users can actually log in with a known password
(`Password123!`) — document this password in `supabase/seed.sql`'s header
comment and in `README.md`.

---

## 6. Repository layer

`src/lib/db/repositories/*.repo.ts`, one per table-ish concept
(`schools.repo.ts`, `profiles.repo.ts`, `students.repo.ts`,
`teachers.repo.ts`, `courses.repo.ts`, `terms.repo.ts`,
`enrollments.repo.ts`, `sessions.repo.ts`, `attendance.repo.ts`,
`parent-students.repo.ts`). Each method takes `schoolId` as an explicit,
mandatory parameter (except `schools.repo.ts` itself, whose methods take
the school `id` directly) — **never** rely on RLS alone to scope a query;
the repository's own `.eq("school_id", schoolId)` and RLS are
belt-and-suspenders. This is deliberate per the blueprint's core lesson:
14 of 16 mutation families in the prior system were missing their tenant
filter, and a repository that structurally requires `schoolId` makes that
class of bug impossible to reintroduce.

Standard shape per repo (adapt fields per table):

```ts
export const studentsRepo = {
  list(schoolId: string, opts: { page: number; pageSize: number; search?: string; status?: StudentStatus }) { ... },   // uses .range(), never unbounded
  getById(schoolId: string, id: string) { ... },
  create(schoolId: string, data: NewStudent) { ... },
  update(schoolId: string, id: string, data: Partial<NewStudent>) { ... },  // explicit column allow-list from the Zod schema — never Record<string, unknown>
  softDelete(schoolId: string, id: string) { ... },  // sets deleted_at, does not hard-delete
};
```

Repositories throw `NotFoundError` / `ConflictError` on Postgres errors
they understand (unique violation, exclusion constraint violation, check
violation) and never let a raw Postgres error message propagate to the
action layer's return value.

## 7. Action & query contracts

Every mutating server action lives in `features/*/actions/*.ts` with
`"use server"` at the top, and follows this exact shape:

```ts
"use server";

export async function updateStudent(raw: unknown): Promise<ActionResult<Student>> {
  try {
    const actor = await requirePermission("students:edit");
    const input = updateStudentSchema.parse(raw);
    const student = await studentsRepo.update(actor.schoolId!, input.id, input.data);
    revalidateTag(`students:${actor.schoolId}`);
    return ok(student);
  } catch (e) {
    return toActionError(e);
  }
}
```

Every `queries/*.ts` function is a plain `async function` (no
`"use server"`, these are called from Server Components, not invoked as
HTTP endpoints) that calls `requirePermission` (or `requireUser` for
read-only) then the repository, and is wrapped in `unstable_cache` with a
tag of the form `` `${resource}:${schoolId}` `` so the matching action's
`revalidateTag` invalidates it. Example:

```ts
export async function listStudents(opts: { page: number; search?: string }) {
  const actor = await requirePermission("students:view");
  return unstable_cache(
    () => studentsRepo.list(actor.schoolId!, { ...opts, pageSize: 20 }),
    ["students", actor.schoolId!, String(opts.page), opts.search ?? ""],
    { tags: [`students:${actor.schoolId}`] },
  )();
}
```

Zod schemas live in `features/*/schemas/*.ts`, one file per entity, and
are imported by **both** the server action (`.parse()`) and — once
frontend wires the form — `zodResolver` on the client. Do not write the
shape twice.

### 7.1 Module-by-module deliverables (backend)

For each of the eight areas below, ship: repo methods, Zod schemas
(`create*Schema`, `update*Schema`, plus narrower ones like
`markAttendanceSchema`), `queries/*.ts`, `actions/*.ts`.

- **schools** — `listSchools` (SUPER_ADMIN only), `getSchoolById`,
  `createSchool` (SUPER_ADMIN, invites the owner via the pattern in §5.4
  with role `SCHOOL_ADMIN`), `updateSchool`, `softDeleteSchool`. Settings
  fields (`name`, `address`, `phone`, `contact_email`, `website`,
  `brand_color`, `currency`, `timezone`) editable by `SCHOOL_ADMIN` via
  `updateSchool` scoped to their own school — **must read the existing row
  before rendering the edit form** (the prior system's settings screen
  overwrote real data with hardcoded placeholder defaults; do not repeat
  that anywhere).
- **students** — `listStudents` (paginated, search, status filter),
  `getStudentById`, `createStudent` (generates `student_number` via a
  per-school sequence — see note below), `updateStudent`,
  `softDeleteStudent`.
- **teachers** — `listTeachers`, `getTeacherById`, `createTeacher` (§5.4
  invite pattern), `updateTeacher`, `softDeleteTeacher`.
- **courses** — `listCourses`, `getCourseById`, `createCourse`,
  `updateCourse` (SCHOOL_ADMIN or assigned teacher), `softDeleteCourse`.
- **enrollments** (also owns `terms`) — `listTerms`, `createTerm`,
  `listEnrollments` (by course or by student), `createEnrollment` (catches
  the capacity-trigger exception and returns `ConflictError` with a
  readable message; captures `price_snapshot` from the course at call
  time), `updateEnrollmentStatus`, `deleteEnrollment`.
- **sessions** — `listSessions` (by date range, by course, by teacher),
  `getSessionById`, `createSession` (catches the `EXCLUDE` constraint
  violations and returns a readable `ConflictError`: "Teacher already has
  a session at this time" / "Room already booked at this time"),
  `updateSession`, `cancelSession` (sets status + `cancellation_reason`,
  does not delete), `getSessionRoster` (joined enrollments for the
  session's course + term, for the attendance UI).
- **attendance** — `getAttendanceForSession` (roster + existing marks),
  `markAttendance` (upsert on `(session_id, student_id)`, `SCHOOL_ADMIN`/
  `TEACHER` only — enforced by both `requirePermission("attendance:mark")`
  and RLS), `listAttendanceForStudent`.

**Student number:** add a per-school sequence-backed generator, not a
UUID slice. Simplest correct approach for this scope: a
`school_student_sequences` table (`school_id` pk, `next_value` int
default 1) and a `security definer` function
`next_student_number(school_id uuid) returns text` that locks the row,
increments, and returns e.g. `STU-000042`. Call it from `createStudent`.

---

## 8. Frontend deliverables

### 8.1 UI primitives (`src/components/ui/`)

Built on `@base-ui/react`, using the `render` prop — **never `asChild`**
(that's Radix; Base UI doesn't implement it, which was the prior system's
other critical defect: 24 sites of nested interactive elements from
exactly this mistake). Reference: `<Tooltip.Trigger render={<button />}>`,
not `<Tooltip.Trigger asChild><button/></Tooltip.Trigger>`.

Build at least: `Button`, `Input`, `Label`, `Textarea`, `Select`,
`Checkbox`, `Dialog`, `DropdownMenu`, `Tooltip`, `Badge`, `Table` (raw
primitive), `Card`, `Skeleton`, `Avatar`, `Tabs`, `Popover`, `Calendar`
(for date pickers — `date-fns`-backed, timezone-aware, no
`toISOString()`-for-a-local-date bugs). Then compose:

- `<DataTable>` — TanStack Table wrapper with **server-side pagination**
  (takes `page`/`pageSize`/`onPageChange`, not a full in-memory dataset),
  built once and reused by every list page. Do not write a second table
  implementation.
- `<FormField>` — label + control + error message, wired to
  `react-hook-form`'s `useFormContext`.
- `<ConfirmDialog>` + `useConfirm()` hook — one implementation for every
  destructive action.
- `<PageHeader>` — title, description, actions slot.
- `<StatCard>`, `<StatusBadge>` (maps each status enum to a color via
  semantic tokens, not hardcoded classes), `<EmptyState>`, `<ErrorState>`.
- `<Toaster>` (use `sonner`, already installed) + a `useToast()` wrapper
  so actions can surface `ActionResult` failures — every call site that
  invokes a server action must show a toast on `!result.ok`, never fail
  silently.

**Zero raw Tailwind palette classes** (`bg-indigo-600`, `text-gray-500`,
etc.) anywhere outside `globals.css` — the lint rule in
`eslint.config.mjs` will flag this; treat it as a real error, not
decoration. Use the semantic tokens (`bg-primary`, `text-muted-foreground`,
`border-border`, ...).

### 8.2 Layout (`src/components/layout/`)

- `AppShell` — sidebar + header, used by `(app)/layout.tsx`.
- `Sidebar` — nav items filtered by `hasPermission`/role, using
  `ROUTE_ROLE_MAP`'s keys as the source of truth for what exists. **Every
  link must resolve to a real page** — the prior system had 10 dead nav
  links; do not repeat that. If a module isn't in scope this pass, don't
  link to it.
- `Header` — **this is new; the prior system had no way to log out at
  all.** User menu (name, role, avatar-fallback-initials) with a
  `Sign out` item calling the `signOut()` action from
  `src/lib/auth/actions.ts`, plus a theme toggle (`next-themes`, already
  wired at root).
- `MobileNav` — the prior system had zero mobile navigation.
- `<Can permission="...">` component — wraps every destructive/edit
  control; renders nothing if `!hasPermission(sessionRole, permission)`.
  This is UX only (the real boundary is the server action + RLS) but the
  prior system built this and then used it nowhere, so every role saw
  every button and got a silent failure on click. Use it everywhere a
  create/edit/delete control renders.

### 8.3 Routes (`src/app/`)

```
(marketing)/page.tsx          simple server-rendered landing page, no client islands needed for MVP
(auth)/login/page.tsx         email+password form -> signIn() action; reads ?redirectTo and ?error=no-profile
(app)/layout.tsx              calls requireUserOrRedirect(), renders AppShell, provides session via context
(app)/error.tsx  loading.tsx  not-found.tsx
(app)/super-admin/
  page.tsx                    dashboard: school count/status summary
  schools/page.tsx            DataTable + create/edit/soft-delete via <ConfirmDialog>
(app)/admin/
  page.tsx                    dashboard: counts (students/teachers/courses), today's sessions
  students/page.tsx  students/[id]/page.tsx
  teachers/page.tsx  teachers/[id]/page.tsx
  courses/page.tsx   courses/[id]/page.tsx
  enrollments/page.tsx        by course or by student, with a term filter
  sessions/page.tsx           calendar/timetable view (week view is enough for MVP)
  attendance/page.tsx         pick a session -> roster -> mark
  settings/page.tsx           reads the school record first (see §7.1 warning), then edits it
(app)/teacher/
  page.tsx                    dashboard: today's sessions, own courses
  courses/page.tsx             own courses (teacher_id = self)
  sessions/page.tsx           own timetable
  attendance/page.tsx         mark attendance for own sessions
(app)/student/
  page.tsx                    dashboard: own enrollments, upcoming sessions
  courses/page.tsx  attendance/page.tsx   (read-only, own data)
(app)/parent/
  page.tsx                    dashboard: linked children summary
  children/page.tsx           per-child: enrollments, attendance (read-only, via parent_students)
account/profile/page.tsx      view/edit own name; change password
```

Every route segment gets `loading.tsx` (skeleton, not a spinner) and
relies on the group-level `error.tsx`. Metadata via `export const
metadata` in each `page.tsx`, never a metadata-only layout.

Filter/sort/page state lives in the URL (`useSearchParams` +
`router.push`/`replace`), not component state — this is what makes
server-side pagination in `<DataTable>` actually work, and it's what makes
a filtered list shareable/bookmarkable.

### 8.4 Feature components (`src/features/*/components/`)

Domain components composed from `components/ui`: e.g.
`features/students/components/students-table.tsx` (wraps `<DataTable>`
with student-specific columns and calls `listStudents`/`deleteStudent`),
`student-form.tsx` (RHF + `createStudentSchema`/`updateStudentSchema`,
used by both the create dialog and the edit page), `student-status-badge.tsx`.
One implementation per concern — the prior system had four
near-identical hand-rolled tables; that pattern must not return.

---

## 9. Definition of done (per module, both sides)

- [ ] Zero mock/hardcoded data — every screen reads real data via a
      `queries/*` function or shows a real empty state.
- [ ] Every list is paginated server-side.
- [ ] Every destructive action is wrapped in `<Can>` + `<ConfirmDialog>`.
- [ ] Every server action's failure surfaces as a toast — no silent
      catches.
- [ ] RLS policies exist for the table with pgTAP coverage (backend).
- [ ] Every nav link the frontend adds resolves to a real page.
- [ ] `pnpm exec tsc --noEmit` passes for the files you touched.

Report back with a short list of anything you deliberately left as a
documented gap (e.g. "teacher-scoped attendance RLS is school-scoped for
now, noted as a follow-up") rather than silently shipping a shortcut.
