-- Core MVP tables. See CONTRACTS.md §5.2.
-- Vocabulary note: "course" = recurring offering, "session" = one dated
-- occurrence, "term" = academic period, "enrollment" = a student's place in
-- a course for a term. Never `class`/`classes`/`class_sessions`.

-- ---------------------------------------------------------------------
-- schools — tenant root
-- ---------------------------------------------------------------------
create table public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  plan public.school_plan not null default 'starter',
  status public.school_status not null default 'trial',
  currency text not null default 'USD',
  timezone text not null default 'UTC',
  address text,
  phone text,
  contact_email text,
  website text,
  brand_color text,
  trial_ends_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- profiles — identity, 1:1 with auth.users
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  role public.user_role,
  school_id uuid references public.schools (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_role_school_check
    check (role is null or role = 'SUPER_ADMIN' or school_id is not null)
);

create unique index profiles_email_key on public.profiles (email);
create index profiles_school_id_idx on public.profiles (school_id);

-- ---------------------------------------------------------------------
-- school_student_sequences — per-school sequence backing `STU-000042`
-- style student numbers (see CONTRACTS.md §7.1).
-- ---------------------------------------------------------------------
create table public.school_student_sequences (
  school_id uuid primary key references public.schools (id) on delete cascade,
  next_value integer not null default 1
);

-- ---------------------------------------------------------------------
-- students
-- ---------------------------------------------------------------------
create table public.students (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  profile_id uuid references public.profiles (id) on delete set null,
  student_number text not null,
  first_name text not null,
  last_name text not null,
  email text,
  phone text,
  date_of_birth date,
  address text,
  status public.student_status not null default 'trial',
  notes text,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint students_school_student_number_key unique (school_id, student_number)
);

create unique index students_profile_id_key on public.students (profile_id) where profile_id is not null;
create index students_school_id_status_idx on public.students (school_id, status);

-- ---------------------------------------------------------------------
-- parent_students — link table (read-only for parents this pass)
-- ---------------------------------------------------------------------
create table public.parent_students (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  parent_id uuid not null references public.profiles (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  relationship text,
  created_at timestamptz not null default now(),
  constraint parent_students_parent_student_key unique (parent_id, student_id)
);

create index parent_students_school_id_idx on public.parent_students (school_id);
create index parent_students_student_id_idx on public.parent_students (student_id);

-- ---------------------------------------------------------------------
-- teachers — 1:1 extension of profiles (every FK to "a teacher" points at
-- profiles(id), not teachers(id) — deliberate, see CONTRACTS.md §5.2)
-- ---------------------------------------------------------------------
create table public.teachers (
  id uuid primary key references public.profiles (id) on delete cascade,
  school_id uuid not null references public.schools (id) on delete cascade,
  specialization text,
  languages text[] not null default '{}',
  phone text,
  bio text,
  status public.teacher_status not null default 'active',
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index teachers_school_id_idx on public.teachers (school_id);

-- ---------------------------------------------------------------------
-- courses
-- ---------------------------------------------------------------------
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  title text not null,
  language text not null,
  level text not null,
  duration_weeks integer not null default 1,
  price numeric(10, 2) not null default 0,
  teacher_id uuid references public.profiles (id) on delete set null,
  capacity integer not null default 1,
  status public.course_status not null default 'upcoming',
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint courses_capacity_positive check (capacity > 0)
);

create index courses_school_id_status_idx on public.courses (school_id, status);
create index courses_teacher_id_idx on public.courses (teacher_id);

-- ---------------------------------------------------------------------
-- terms
-- ---------------------------------------------------------------------
create table public.terms (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  name text not null,
  start_date date not null,
  end_date date not null,
  created_at timestamptz not null default now(),
  constraint terms_school_name_key unique (school_id, name),
  constraint terms_end_after_start check (end_date > start_date)
);

create index terms_school_id_idx on public.terms (school_id);

-- ---------------------------------------------------------------------
-- enrollments
-- ---------------------------------------------------------------------
create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  term_id uuid not null references public.terms (id) on delete cascade,
  status public.enrollment_status not null default 'trial',
  price_snapshot numeric(10, 2) not null,
  enrolled_at timestamptz not null default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint enrollments_student_course_term_key unique (student_id, course_id, term_id)
);

create index enrollments_school_id_idx on public.enrollments (school_id);
create index enrollments_course_id_idx on public.enrollments (course_id);
create index enrollments_student_id_idx on public.enrollments (student_id);

-- ---------------------------------------------------------------------
-- sessions
-- ---------------------------------------------------------------------
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  teacher_id uuid references public.profiles (id) on delete set null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  status public.session_status not null default 'scheduled',
  room text,
  cancellation_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sessions_end_after_start check (end_at > start_at)
);

create index sessions_school_id_start_at_idx on public.sessions (school_id, start_at);
create index sessions_course_id_idx on public.sessions (course_id);
create index sessions_teacher_id_idx on public.sessions (teacher_id);

-- Conflict constraints (requires btree_gist, enabled in the previous
-- migration). A cancelled session never blocks a new booking.
alter table public.sessions
  add constraint sessions_no_teacher_overlap
  exclude using gist (teacher_id with =, tstzrange(start_at, end_at) with &&)
  where (teacher_id is not null and status <> 'cancelled');

alter table public.sessions
  add constraint sessions_no_room_overlap
  exclude using gist (room with =, tstzrange(start_at, end_at) with &&)
  where (room is not null and status <> 'cancelled');

-- ---------------------------------------------------------------------
-- attendance
-- ---------------------------------------------------------------------
create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  session_id uuid not null references public.sessions (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  status public.attendance_status not null default 'present',
  notes text,
  marked_by uuid references public.profiles (id) on delete set null,
  marked_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint attendance_session_student_key unique (session_id, student_id)
);

create index attendance_school_id_idx on public.attendance (school_id);
create index attendance_session_id_idx on public.attendance (session_id);
create index attendance_student_id_status_idx on public.attendance (student_id, status);
