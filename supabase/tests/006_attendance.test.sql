-- RLS coverage: attendance. THE regression test — the audited prototype's
-- proof-of-concept exploit was a STUDENT marking their own attendance.
-- See CONTRACTS.md §5.6.
begin;
select plan(15);

-- ---------------------------------------------------------------------
-- Fixtures
-- ---------------------------------------------------------------------
insert into public.schools (id, name, slug) values
  ('f1000000-0000-0000-0000-000000000001', 'School One', 'school-one-006');

select tests.create_test_user('f2000000-0000-0000-0000-000000000001', 'admin1@test.local', 'SCHOOL_ADMIN', 'f1000000-0000-0000-0000-000000000001', 'Admin One');
select tests.create_test_user('f2000000-0000-0000-0000-000000000002', 'teacher1@test.local', 'TEACHER', 'f1000000-0000-0000-0000-000000000001', 'Teacher One');
select tests.create_test_user('f2000000-0000-0000-0000-000000000003', 'student1@test.local', 'STUDENT', 'f1000000-0000-0000-0000-000000000001', 'Student One');
select tests.create_test_user('f2000000-0000-0000-0000-000000000004', 'parent1@test.local', 'PARENT', 'f1000000-0000-0000-0000-000000000001', 'Parent One');

insert into public.teachers (id, school_id, status) values
  ('f2000000-0000-0000-0000-000000000002', 'f1000000-0000-0000-0000-000000000001', 'active');

insert into public.students (id, school_id, profile_id, student_number, first_name, last_name) values
  ('f3000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'f2000000-0000-0000-0000-000000000003', 'STU-000001', 'Portal', 'Student'),
  ('f3000000-0000-0000-0000-000000000002', 'f1000000-0000-0000-0000-000000000001', null, 'STU-000002', 'Other', 'Student'),
  ('f3000000-0000-0000-0000-000000000003', 'f1000000-0000-0000-0000-000000000001', null, 'STU-000003', 'Third', 'Student'),
  ('f3000000-0000-0000-0000-000000000004', 'f1000000-0000-0000-0000-000000000001', null, 'STU-000004', 'Fourth', 'Student');

insert into public.parent_students (school_id, parent_id, student_id, relationship) values
  ('f1000000-0000-0000-0000-000000000001', 'f2000000-0000-0000-0000-000000000004', 'f3000000-0000-0000-0000-000000000001', 'mother');

insert into public.courses (id, school_id, title, language, level, teacher_id, capacity) values
  ('f4000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'Test Course', 'French', 'A1', 'f2000000-0000-0000-0000-000000000002', 5);

insert into public.sessions (id, school_id, course_id, teacher_id, start_at, end_at, status, room) values
  ('f7000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'f4000000-0000-0000-0000-000000000001', 'f2000000-0000-0000-0000-000000000002', now() - interval '1 day', now() - interval '23 hours', 'completed', 'Room 1');

insert into public.attendance (id, school_id, session_id, student_id, status, marked_by) values
  ('f8000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'f7000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000001', 'present', 'f2000000-0000-0000-0000-000000000002'),
  ('f8000000-0000-0000-0000-000000000002', 'f1000000-0000-0000-0000-000000000001', 'f7000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000002', 'absent', 'f2000000-0000-0000-0000-000000000002');

-- ---------------------------------------------------------------------
-- SELECT
-- ---------------------------------------------------------------------
select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.attendance), 2, 'SCHOOL_ADMIN sees school-scoped attendance');
select tests.authenticate_as('f2000000-0000-0000-0000-000000000002');
select is((select count(*)::int from public.attendance), 2, 'TEACHER sees school-scoped attendance');

select tests.authenticate_as('f2000000-0000-0000-0000-000000000003');
select is(
  (select count(*)::int from public.attendance where id = 'f8000000-0000-0000-0000-000000000001'),
  1,
  'STUDENT can see their own attendance record'
);
select is(
  (select count(*)::int from public.attendance where id = 'f8000000-0000-0000-0000-000000000002'),
  0,
  'STUDENT cannot see another student''s attendance record'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000004');
select is(
  (select count(*)::int from public.attendance where id = 'f8000000-0000-0000-0000-000000000001'),
  1,
  'PARENT can see their linked child''s attendance record'
);
select is(
  (select count(*)::int from public.attendance where id = 'f8000000-0000-0000-0000-000000000002'),
  0,
  'PARENT cannot see an unlinked student''s attendance record'
);

-- ---------------------------------------------------------------------
-- INSERT — the core regression: only SCHOOL_ADMIN/TEACHER may ever write.
-- ---------------------------------------------------------------------
select tests.authenticate_as('f2000000-0000-0000-0000-000000000003');
select throws_ok(
  $$ insert into public.attendance (school_id, session_id, student_id, status, marked_by)
     values ('f1000000-0000-0000-0000-000000000001', 'f7000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000001', 'present', 'f2000000-0000-0000-0000-000000000003') $$,
  'new row violates row-level security policy for table "attendance"',
  'STUDENT cannot mark their own attendance — this exact exploit motivated the whole rebuild'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000004');
select throws_ok(
  $$ insert into public.attendance (school_id, session_id, student_id, status, marked_by)
     values ('f1000000-0000-0000-0000-000000000001', 'f7000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000001', 'present', 'f2000000-0000-0000-0000-000000000004') $$,
  'new row violates row-level security policy for table "attendance"',
  'PARENT cannot mark attendance'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000002');
select lives_ok(
  $$ insert into public.attendance (school_id, session_id, student_id, status, marked_by)
     values ('f1000000-0000-0000-0000-000000000001', 'f7000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000003', 'present', 'f2000000-0000-0000-0000-000000000002') $$,
  'TEACHER can mark attendance'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select lives_ok(
  $$ insert into public.attendance (school_id, session_id, student_id, status, marked_by)
     values ('f1000000-0000-0000-0000-000000000001', 'f7000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000004', 'present', 'f2000000-0000-0000-0000-000000000001') $$,
  'SCHOOL_ADMIN can mark attendance'
);

-- ---------------------------------------------------------------------
-- UPDATE
-- ---------------------------------------------------------------------
select tests.authenticate_as('f2000000-0000-0000-0000-000000000002');
select is(
  (select count(*)::int from (update public.attendance set status = 'late' where id = 'f8000000-0000-0000-0000-000000000001' returning id) t),
  1,
  'TEACHER can update an attendance record'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000003');
select is(
  (select count(*)::int from (update public.attendance set status = 'present' where id = 'f8000000-0000-0000-0000-000000000001' returning id) t),
  0,
  'STUDENT cannot update their own attendance record'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000004');
select is(
  (select count(*)::int from (update public.attendance set status = 'present' where id = 'f8000000-0000-0000-0000-000000000001' returning id) t),
  0,
  'PARENT cannot update an attendance record'
);

-- ---------------------------------------------------------------------
-- DELETE
-- ---------------------------------------------------------------------
select tests.authenticate_as('f2000000-0000-0000-0000-000000000003');
select is(
  (select count(*)::int from (delete from public.attendance where id = 'f8000000-0000-0000-0000-000000000002' returning id) t),
  0,
  'STUDENT cannot delete an attendance record'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select lives_ok(
  $$ delete from public.attendance where id = 'f8000000-0000-0000-0000-000000000002' $$,
  'SCHOOL_ADMIN can delete an attendance record'
);

select * from finish();
rollback;
