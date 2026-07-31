-- Functions and triggers. See CONTRACTS.md §5.3, §5.4, §7.1.

-- ---------------------------------------------------------------------
-- set_updated_at — generic, attached to every table with `updated_at`.
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger set_updated_at before update on public.schools
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.students
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.teachers
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.courses
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.enrollments
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.sessions
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.attendance
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- handle_new_user — fires for EVERY new auth.users row (invited or not),
-- atomically creating the matching `profiles` row from
-- raw_user_meta_data. This is the fix for the audited system's defect:
-- the prior invite flow inserted `profiles` from application code in a
-- second, non-atomic step, which could leave an orphaned auth user with
-- no profile (and, for OAuth sign-ins with no invite at all, no way to
-- ever get one). See CONTRACTS.md §5.4.
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role, school_id)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'full_name',
    nullif(new.raw_user_meta_data ->> 'role', '')::public.user_role,
    nullif(new.raw_user_meta_data ->> 'school_id', '')::uuid
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- handle_user_full_name_updated — keeps `profiles.full_name` in sync when
-- a user updates their own name via `supabase.auth.updateUser({ data: {
-- full_name } })` (the account/profile self-service flow updates
-- `auth.users.raw_user_meta_data` directly, not `profiles`, since RLS only
-- permits self-updates there — see the `profiles_self_update` policy in
-- the RLS migration). Without this, `profiles.full_name` — what staff
-- listings and `teachersRepo`/`profilesRepo` actually read — would drift
-- from the name the user sees reflected in their own session.
-- ---------------------------------------------------------------------
create or replace function public.handle_user_full_name_updated()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.raw_user_meta_data ->> 'full_name' is distinct from old.raw_user_meta_data ->> 'full_name' then
    update public.profiles
    set full_name = new.raw_user_meta_data ->> 'full_name'
    where id = new.id;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_full_name_updated
  after update on auth.users
  for each row execute function public.handle_user_full_name_updated();

-- ---------------------------------------------------------------------
-- Enrollment capacity trigger — see CONTRACTS.md §5.2.
-- ---------------------------------------------------------------------
create or replace function public.check_enrollment_capacity()
returns trigger
language plpgsql
as $$
declare
  active_count integer;
  course_capacity integer;
begin
  select count(*) into active_count
  from public.enrollments
  where course_id = new.course_id
    and term_id = new.term_id
    and status <> 'cancelled';

  select capacity into course_capacity
  from public.courses
  where id = new.course_id;

  if course_capacity is null then
    raise exception 'Course % does not exist', new.course_id;
  end if;

  if active_count >= course_capacity then
    raise exception 'Course is at capacity for this term (% / %)', active_count, course_capacity
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

create trigger check_enrollment_capacity
  before insert on public.enrollments
  for each row execute function public.check_enrollment_capacity();

-- ---------------------------------------------------------------------
-- next_student_number — per-school sequence-backed generator
-- (`STU-000042`), not a UUID slice. Locks the row so concurrent
-- createStudent calls in the same school never collide. See
-- CONTRACTS.md §7.1.
-- ---------------------------------------------------------------------
create or replace function public.next_student_number(p_school_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_next integer;
begin
  insert into public.school_student_sequences (school_id, next_value)
  values (p_school_id, 1)
  on conflict (school_id) do nothing;

  update public.school_student_sequences
  set next_value = next_value + 1
  where school_id = p_school_id
  returning next_value - 1 into v_next;

  return 'STU-' || lpad(v_next::text, 6, '0');
end;
$$;

grant execute on function public.next_student_number(uuid) to authenticated;
