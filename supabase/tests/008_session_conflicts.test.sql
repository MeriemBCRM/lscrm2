-- Business-rule coverage: the sessions EXCLUDE constraints (teacher/room
-- double-booking). See CONTRACTS.md §5.2.
begin;
select plan(5);

insert into public.schools (id, name, slug) values
  ('f1000000-0000-0000-0000-000000000001', 'School One', 'school-one-008');

select tests.create_test_user('f2000000-0000-0000-0000-000000000001', 'teacher1@test.local', 'TEACHER', 'f1000000-0000-0000-0000-000000000001', 'Teacher One');
select tests.create_test_user('f2000000-0000-0000-0000-000000000002', 'teacher2@test.local', 'TEACHER', 'f1000000-0000-0000-0000-000000000001', 'Teacher Two');

insert into public.courses (id, school_id, title, language, level, capacity) values
  ('f4000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'Test Course', 'French', 'A1', 5);

select lives_ok(
  $$ insert into public.sessions (school_id, course_id, teacher_id, start_at, end_at, room)
     values ('f1000000-0000-0000-0000-000000000001', 'f4000000-0000-0000-0000-000000000001', 'f2000000-0000-0000-0000-000000000001', '2026-09-01 10:00+00', '2026-09-01 11:00+00', 'Room 1') $$,
  'First session for a teacher/room/time slot succeeds'
);

select throws_like(
  $$ insert into public.sessions (school_id, course_id, teacher_id, start_at, end_at, room)
     values ('f1000000-0000-0000-0000-000000000001', 'f4000000-0000-0000-0000-000000000001', 'f2000000-0000-0000-0000-000000000001', '2026-09-01 10:30+00', '2026-09-01 11:30+00', 'Room 2') $$,
  '%sessions_no_teacher_overlap%',
  'The same teacher cannot be double-booked at an overlapping time, even in a different room'
);

select throws_like(
  $$ insert into public.sessions (school_id, course_id, teacher_id, start_at, end_at, room)
     values ('f1000000-0000-0000-0000-000000000001', 'f4000000-0000-0000-0000-000000000001', 'f2000000-0000-0000-0000-000000000002', '2026-09-01 10:30+00', '2026-09-01 11:30+00', 'Room 1') $$,
  '%sessions_no_room_overlap%',
  'The same room cannot be double-booked at an overlapping time, even with a different teacher'
);

select lives_ok(
  $$ insert into public.sessions (school_id, course_id, teacher_id, start_at, end_at, room)
     values ('f1000000-0000-0000-0000-000000000001', 'f4000000-0000-0000-0000-000000000001', 'f2000000-0000-0000-0000-000000000001', '2026-09-01 12:00+00', '2026-09-01 13:00+00', 'Room 1') $$,
  'The same teacher/room can be booked again once the first session has ended'
);

select lives_ok(
  $$ insert into public.sessions (school_id, course_id, teacher_id, start_at, end_at, status, room)
     values ('f1000000-0000-0000-0000-000000000001', 'f4000000-0000-0000-0000-000000000001', 'f2000000-0000-0000-0000-000000000001', '2026-09-01 10:00+00', '2026-09-01 11:00+00', 'cancelled', 'Room 1') $$,
  'A cancelled session does not participate in the overlap check'
);

select * from finish();
rollback;
