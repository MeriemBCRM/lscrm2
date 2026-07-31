-- RLS coverage: sessions. See CONTRACTS.md §5.6.
begin;
select plan(9);

-- ---------------------------------------------------------------------
-- Fixtures
-- ---------------------------------------------------------------------
insert into public.schools (id, name, slug) values
  ('f1000000-0000-0000-0000-000000000001', 'School One', 'school-one-005');

select tests.create_test_user('f2000000-0000-0000-0000-000000000001', 'admin1@test.local', 'SCHOOL_ADMIN', 'f1000000-0000-0000-0000-000000000001', 'Admin One');
select tests.create_test_user('f2000000-0000-0000-0000-000000000002', 'teacher1@test.local', 'TEACHER', 'f1000000-0000-0000-0000-000000000001', 'Teacher One');
select tests.create_test_user('f2000000-0000-0000-0000-000000000003', 'teacher2@test.local', 'TEACHER', 'f1000000-0000-0000-0000-000000000001', 'Teacher Two');
select tests.create_test_user('f2000000-0000-0000-0000-000000000004', 'student1@test.local', 'STUDENT', 'f1000000-0000-0000-0000-000000000001', 'Student One');

insert into public.teachers (id, school_id, status) values
  ('f2000000-0000-0000-0000-000000000002', 'f1000000-0000-0000-0000-000000000001', 'active'),
  ('f2000000-0000-0000-0000-000000000003', 'f1000000-0000-0000-0000-000000000001', 'active');

insert into public.courses (id, school_id, title, language, level, teacher_id, capacity) values
  ('f4000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'Test Course', 'French', 'A1', 'f2000000-0000-0000-0000-000000000002', 5);

insert into public.sessions (id, school_id, course_id, teacher_id, start_at, end_at, room) values
  ('f7000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'f4000000-0000-0000-0000-000000000001', 'f2000000-0000-0000-0000-000000000002', now() + interval '1 day', now() + interval '1 day 1 hour', 'Room 1');

-- ---------------------------------------------------------------------
-- SELECT
-- ---------------------------------------------------------------------
select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.sessions), 1, 'SCHOOL_ADMIN sees school-scoped sessions');
select tests.authenticate_as('f2000000-0000-0000-0000-000000000004');
select is((select count(*)::int from public.sessions), 1, 'STUDENT sees school-scoped sessions');

-- ---------------------------------------------------------------------
-- INSERT
-- ---------------------------------------------------------------------
select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select lives_ok(
  $$ insert into public.sessions (school_id, course_id, teacher_id, start_at, end_at, room)
     values ('f1000000-0000-0000-0000-000000000001', 'f4000000-0000-0000-0000-000000000001', 'f2000000-0000-0000-0000-000000000003', now() + interval '2 days', now() + interval '2 days 1 hour', 'Room 2') $$,
  'SCHOOL_ADMIN can create a session'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000002');
select throws_ok(
  $$ insert into public.sessions (school_id, course_id, teacher_id, start_at, end_at, room)
     values ('f1000000-0000-0000-0000-000000000001', 'f4000000-0000-0000-0000-000000000001', 'f2000000-0000-0000-0000-000000000002', now() + interval '3 days', now() + interval '3 days 1 hour', 'Room 3') $$,
  'new row violates row-level security policy for table "sessions"',
  'TEACHER cannot create a session'
);

-- ---------------------------------------------------------------------
-- UPDATE
-- ---------------------------------------------------------------------
select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select is(
  (select count(*)::int from (update public.sessions set room = 'Room 1B' where id = 'f7000000-0000-0000-0000-000000000001' returning id) t),
  1,
  'SCHOOL_ADMIN can update any session'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000002');
select is(
  (select count(*)::int from (update public.sessions set room = 'Room 1C' where id = 'f7000000-0000-0000-0000-000000000001' returning id) t),
  1,
  'The assigned TEACHER can update their own session'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000003');
select is(
  (select count(*)::int from (update public.sessions set room = 'Room 1D' where id = 'f7000000-0000-0000-0000-000000000001' returning id) t),
  0,
  'An unassigned TEACHER cannot update someone else''s session'
);
select is(
  (select count(*)::int from (delete from public.sessions where id = 'f7000000-0000-0000-0000-000000000001' returning id) t),
  0,
  'TEACHER cannot delete a session'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select lives_ok(
  $$ delete from public.sessions where id = 'f7000000-0000-0000-0000-000000000001' $$,
  'SCHOOL_ADMIN can delete a session'
);

select * from finish();
rollback;
