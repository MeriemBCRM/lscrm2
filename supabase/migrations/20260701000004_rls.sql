-- Row Level Security. See CONTRACTS.md §5.6 — this is the point of the
-- whole rebuild. The prior system's fatal defect was RLS that checked
-- tenant but never role, so any authenticated STUDENT/PARENT had full
-- write access to every table via the anon key.
--
-- RULE: no `FOR ALL` policy on any business table, ever. Every policy
-- names exactly one role (or a small explicit set) and exactly one verb.

-- ---------------------------------------------------------------------
-- Helper functions — security definer so they can read `profiles`
-- regardless of the caller's own row-level visibility into it, stable so
-- the planner can cache them within a statement.
-- ---------------------------------------------------------------------
create or replace function public.auth_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.auth_school_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select school_id from public.profiles where id = auth.uid()
$$;

grant execute on function public.auth_role() to authenticated;
grant execute on function public.auth_school_id() to authenticated;

-- ---------------------------------------------------------------------
-- Enable RLS everywhere.
-- ---------------------------------------------------------------------
alter table public.schools enable row level security;
alter table public.profiles enable row level security;
alter table public.school_student_sequences enable row level security;
alter table public.students enable row level security;
alter table public.parent_students enable row level security;
alter table public.teachers enable row level security;
alter table public.courses enable row level security;
alter table public.terms enable row level security;
alter table public.enrollments enable row level security;
alter table public.sessions enable row level security;
alter table public.attendance enable row level security;

-- =======================================================================
-- schools — own school only (all roles); SUPER_ADMIN sees/manages all.
--
-- Deviation from the literal §5.6 matrix ("INSERT/UPDATE/DELETE:
-- SUPER_ADMIN only"), documented per §2's "note a genuine conflict
-- instead of guessing silently": §7.1 explicitly requires
-- `updateSchool` to let SCHOOL_ADMIN edit their own school's settings
-- fields. A hard SUPER_ADMIN-only policy would make that requirement
-- impossible to build. Resolution: SUPER_ADMIN keeps full read/write
-- (including insert/delete-equivalent soft-delete); SCHOOL_ADMIN gets an
-- additional UPDATE policy scoped to their own school, with the
-- updatable column set restricted at the grant level to the documented
-- settings fields (never plan/status/trial_ends_at/deleted_at).
-- =======================================================================
create policy schools_super_admin_select on public.schools for select
  using (auth_role() = 'SUPER_ADMIN');

create policy schools_own_select on public.schools for select
  using (id = auth_school_id());

create policy schools_super_admin_insert on public.schools for insert
  with check (auth_role() = 'SUPER_ADMIN');

create policy schools_super_admin_update on public.schools for update
  using (auth_role() = 'SUPER_ADMIN')
  with check (auth_role() = 'SUPER_ADMIN');

create policy schools_super_admin_delete on public.schools for delete
  using (auth_role() = 'SUPER_ADMIN');

grant update (
  name, address, phone, contact_email, website, brand_color, currency, timezone
) on public.schools to authenticated;

create policy schools_admin_update_own on public.schools for update
  using (id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN')
  with check (id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN');

-- =======================================================================
-- profiles — own row; SCHOOL_ADMIN/TEACHER see school-mates; SUPER_ADMIN
-- all. Own-row UPDATE is restricted to `full_name` via column grant (not
-- a broad policy). Everything else (insert/delete/role changes) is
-- service-role only — deliberately no client insert/delete policy at all.
-- =======================================================================
create policy profiles_self_select on public.profiles for select
  using (id = auth.uid());

create policy profiles_school_staff_select on public.profiles for select
  using (
    school_id = auth_school_id()
    and auth_role() in ('SCHOOL_ADMIN', 'TEACHER')
  );

create policy profiles_super_admin_select on public.profiles for select
  using (auth_role() = 'SUPER_ADMIN');

grant update (full_name) on public.profiles to authenticated;

create policy profiles_self_update on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- =======================================================================
-- school_student_sequences — internal bookkeeping table, never read or
-- written directly by clients. `next_student_number()` is `security
-- definer` and does the only permitted writes; no policies for
-- `authenticated`/`anon` means RLS denies all client access by default.
-- =======================================================================

-- =======================================================================
-- students
-- =======================================================================
create policy students_staff_select on public.students for select
  using (
    school_id = auth_school_id()
    and auth_role() in ('SCHOOL_ADMIN', 'TEACHER')
  );

create policy students_self_select on public.students for select
  using (profile_id = auth.uid());

create policy students_parent_select on public.students for select
  using (
    exists (
      select 1 from public.parent_students ps
      where ps.student_id = students.id and ps.parent_id = auth.uid()
    )
  );

create policy students_admin_insert on public.students for insert
  with check (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN');

create policy students_admin_update on public.students for update
  using (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN')
  with check (school_id = auth_school_id());

create policy students_admin_delete on public.students for delete
  using (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN');

-- =======================================================================
-- parent_students — own row (parent_id = auth.uid()); SCHOOL_ADMIN
-- school-scoped read/write (link management is admin-only for this pass).
-- =======================================================================
create policy parent_students_self_select on public.parent_students for select
  using (parent_id = auth.uid());

create policy parent_students_admin_select on public.parent_students for select
  using (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN');

create policy parent_students_admin_insert on public.parent_students for insert
  with check (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN');

create policy parent_students_admin_update on public.parent_students for update
  using (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN')
  with check (school_id = auth_school_id());

create policy parent_students_admin_delete on public.parent_students for delete
  using (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN');

-- =======================================================================
-- teachers — school-scoped select for all five roles; SCHOOL_ADMIN
-- insert/delete; SCHOOL_ADMIN or the teacher themself (id = auth.uid())
-- update.
-- =======================================================================
create policy teachers_school_select on public.teachers for select
  using (school_id = auth_school_id());

create policy teachers_admin_insert on public.teachers for insert
  with check (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN');

create policy teachers_admin_update on public.teachers for update
  using (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN')
  with check (school_id = auth_school_id());

create policy teachers_self_update on public.teachers for update
  using (id = auth.uid() and auth_role() = 'TEACHER')
  with check (id = auth.uid());

create policy teachers_admin_delete on public.teachers for delete
  using (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN');

-- =======================================================================
-- courses — school-scoped select for all five roles; SCHOOL_ADMIN
-- insert/delete; SCHOOL_ADMIN or the assigned teacher (teacher_id =
-- auth.uid()) update.
-- =======================================================================
create policy courses_school_select on public.courses for select
  using (school_id = auth_school_id());

create policy courses_admin_insert on public.courses for insert
  with check (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN');

create policy courses_admin_update on public.courses for update
  using (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN')
  with check (school_id = auth_school_id());

create policy courses_teacher_update on public.courses for update
  using (teacher_id = auth.uid() and auth_role() = 'TEACHER')
  with check (teacher_id = auth.uid());

create policy courses_admin_delete on public.courses for delete
  using (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN');

-- =======================================================================
-- terms — school-scoped select for all five roles; SCHOOL_ADMIN only for
-- writes.
-- =======================================================================
create policy terms_school_select on public.terms for select
  using (school_id = auth_school_id());

create policy terms_admin_insert on public.terms for insert
  with check (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN');

create policy terms_admin_update on public.terms for update
  using (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN')
  with check (school_id = auth_school_id());

create policy terms_admin_delete on public.terms for delete
  using (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN');

-- =======================================================================
-- enrollments — SCHOOL_ADMIN/TEACHER school-scoped select; STUDENT self;
-- PARENT via link. SCHOOL_ADMIN only for writes. This (plus attendance
-- below) is the exact regression surface for the defect this rebuild
-- exists to fix.
-- =======================================================================
create policy enrollments_staff_select on public.enrollments for select
  using (
    school_id = auth_school_id()
    and auth_role() in ('SCHOOL_ADMIN', 'TEACHER')
  );

create policy enrollments_self_select on public.enrollments for select
  using (
    exists (
      select 1 from public.students s
      where s.id = enrollments.student_id and s.profile_id = auth.uid()
    )
  );

create policy enrollments_parent_select on public.enrollments for select
  using (
    exists (
      select 1 from public.parent_students ps
      where ps.student_id = enrollments.student_id and ps.parent_id = auth.uid()
    )
  );

create policy enrollments_admin_insert on public.enrollments for insert
  with check (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN');

create policy enrollments_admin_update on public.enrollments for update
  using (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN')
  with check (school_id = auth_school_id());

create policy enrollments_admin_delete on public.enrollments for delete
  using (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN');

-- =======================================================================
-- sessions — school-scoped select for all five roles; SCHOOL_ADMIN
-- insert/delete; SCHOOL_ADMIN or the session's teacher (teacher_id =
-- auth.uid()) update.
-- =======================================================================
create policy sessions_school_select on public.sessions for select
  using (school_id = auth_school_id());

create policy sessions_admin_insert on public.sessions for insert
  with check (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN');

create policy sessions_admin_update on public.sessions for update
  using (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN')
  with check (school_id = auth_school_id());

create policy sessions_teacher_update on public.sessions for update
  using (teacher_id = auth.uid() and auth_role() = 'TEACHER')
  with check (teacher_id = auth.uid());

create policy sessions_admin_delete on public.sessions for delete
  using (school_id = auth_school_id() and auth_role() = 'SCHOOL_ADMIN');

-- =======================================================================
-- attendance — SCHOOL_ADMIN/TEACHER school-scoped select (teacher ideally
-- scoped to their own sessions only; scoped to school for this pass, see
-- README/final-report follow-up note); STUDENT self; PARENT via link.
-- Writes: SCHOOL_ADMIN and TEACHER ONLY. Never STUDENT/PARENT — this
-- exact gap (a student marking their own attendance) was the audited
-- system's proof-of-concept exploit; see supabase/tests/attendance.test.sql.
-- =======================================================================
create policy attendance_staff_select on public.attendance for select
  using (
    school_id = auth_school_id()
    and auth_role() in ('SCHOOL_ADMIN', 'TEACHER')
  );

create policy attendance_self_select on public.attendance for select
  using (
    exists (
      select 1 from public.students s
      where s.id = attendance.student_id and s.profile_id = auth.uid()
    )
  );

create policy attendance_parent_select on public.attendance for select
  using (
    exists (
      select 1 from public.parent_students ps
      where ps.student_id = attendance.student_id and ps.parent_id = auth.uid()
    )
  );

create policy attendance_staff_insert on public.attendance for insert
  with check (
    school_id = auth_school_id()
    and auth_role() in ('SCHOOL_ADMIN', 'TEACHER')
  );

create policy attendance_staff_update on public.attendance for update
  using (
    school_id = auth_school_id()
    and auth_role() in ('SCHOOL_ADMIN', 'TEACHER')
  )
  with check (school_id = auth_school_id());

create policy attendance_staff_delete on public.attendance for delete
  using (
    school_id = auth_school_id()
    and auth_role() in ('SCHOOL_ADMIN', 'TEACHER')
  );
