-- Extensions and enums for the Core MVP schema.
-- See CONTRACTS.md §5 for the full spec this migration implements.

create extension if not exists "pgcrypto";   -- gen_random_uuid()
create extension if not exists "btree_gist"; -- EXCLUDE USING gist on sessions

create type public.user_role as enum ('SUPER_ADMIN','SCHOOL_ADMIN','TEACHER','STUDENT','PARENT');
create type public.school_plan as enum ('starter','growth','enterprise');
create type public.school_status as enum ('trial','active','suspended','cancelled');
create type public.student_status as enum ('trial','active','paused','inactive');
create type public.teacher_status as enum ('active','on_leave','inactive');
create type public.course_status as enum ('upcoming','active','completed','archived');
create type public.enrollment_status as enum ('trial','active','paused','completed','cancelled');
create type public.session_status as enum ('scheduled','in_progress','completed','cancelled');
create type public.attendance_status as enum ('present','late','absent','excused');
