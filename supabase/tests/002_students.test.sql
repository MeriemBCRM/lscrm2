-- RLS coverage: students. This is the primary regression test for the
-- audited system's fatal defect (STUDENT/PARENT write access). See
-- CONTRACTS.md §5.6.
begin;
select plan(18);

-- ---------------------------------------------------------------------
-- Fixtures
-- ---------------------------------------------------------------------
insert into public.schools (id, name, slug) values
  ('f1000000-0000-0000-0000-000000000001', 'School One', 'school-one-002'),
  ('f1000000-0000-0000-0000-000000000002', 'School Two', 'school-two-002');

select tests.create_test_user('f2000000-0000-0000-0000-000000000001', 'admin1@test.local', 'SCHOOL_ADMIN', 'f1000000-0000-0000-0000-000000000001', 'Admin One');
select tests.create_test_user('f2000000-0000-0000-0000-000000000002', 'teacher1@test.local', 'TEACHER', 'f1000000-0000-0000-0000-000000000001', 'Teacher One');
select tests.create_test_user('f2000000-0000-0000-0000-000000000003', 'student1@test.local', 'STUDENT', 'f1000000-0000-0000-0000-000000000001', 'Student One');
select tests.create_test_user('f2000000-0000-0000-0000-000000000004', 'parent1@test.local', 'PARENT', 'f1000000-0000-0000-0000-000000000001', 'Parent One');

insert into public.students (id, school_id, profile_id, student_number, first_name, last_name) values
  ('f3000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'f2000000-0000-0000-0000-000000000003', 'STU-000001', 'Portal', 'Student'),
  ('f3000000-0000-0000-0000-000000000002', 'f1000000-0000-0000-0000-000000000001', null, 'STU-000002', 'Other', 'Student'),
  ('f3000000-0000-0000-0000-000000000003', 'f1000000-0000-0000-0000-000000000002', null, 'STU-000001', 'Cross', 'Tenant');

insert into public.parent_students (school_id, parent_id, student_id, relationship) values
  ('f1000000-0000-0000-0000-000000000001', 'f2000000-0000-0000-0000-000000000004', 'f3000000-0000-0000-0000-000000000001', 'mother');

-- ---------------------------------------------------------------------
-- SELECT
-- ---------------------------------------------------------------------
select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.students), 2, 'SCHOOL_ADMIN sees all students in their school');
select is(
  (select count(*)::int from public.students where id = 'f3000000-0000-0000-0000-000000000003'),
  0,
  'SCHOOL_ADMIN cannot see a student from another school'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000002');
select is((select count(*)::int from public.students), 2, 'TEACHER sees all students in their school');

select tests.authenticate_as('f2000000-0000-0000-0000-000000000003');
select is(
  (select count(*)::int from public.students where id = 'f3000000-0000-0000-0000-000000000001'),
  1,
  'STUDENT can select their own student row'
);
select is(
  (select count(*)::int from public.students where id = 'f3000000-0000-0000-0000-000000000002'),
  0,
  'STUDENT cannot select another student row'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000004');
select is(
  (select count(*)::int from public.students where id = 'f3000000-0000-0000-0000-000000000001'),
  1,
  'PARENT can select their linked child'
);
select is(
  (select count(*)::int from public.students where id = 'f3000000-0000-0000-0000-000000000002'),
  0,
  'PARENT cannot select an unlinked student'
);

-- ---------------------------------------------------------------------
-- INSERT
-- ---------------------------------------------------------------------
select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select lives_ok(
  $$ insert into public.students (school_id, student_number, first_name, last_name)
     values ('f1000000-0000-0000-0000-000000000001', 'STU-000099', 'New', 'Student') $$,
  'SCHOOL_ADMIN can create a student'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000002');
select throws_ok(
  $$ insert into public.students (school_id, student_number, first_name, last_name)
     values ('f1000000-0000-0000-0000-000000000001', 'STU-000098', 'Teacher', 'Created') $$,
  'new row violates row-level security policy for table "students"',
  'TEACHER cannot create a student'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000003');
select throws_ok(
  $$ insert into public.students (school_id, student_number, first_name, last_name)
     values ('f1000000-0000-0000-0000-000000000001', 'STU-000097', 'Self', 'Registered') $$,
  'new row violates row-level security policy for table "students"',
  'STUDENT cannot create a student row (the exact regression this rebuild fixes)'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000004');
select throws_ok(
  $$ insert into public.students (school_id, student_number, first_name, last_name)
     values ('f1000000-0000-0000-0000-000000000001', 'STU-000096', 'Parent', 'Created') $$,
  'new row violates row-level security policy for table "students"',
  'PARENT cannot create a student row'
);

-- ---------------------------------------------------------------------
-- UPDATE
-- ---------------------------------------------------------------------
select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select is(
  (select count(*)::int from (
    update public.students set notes = 'reviewed' where id = 'f3000000-0000-0000-0000-000000000001' returning id
  ) t),
  1,
  'SCHOOL_ADMIN can update a student'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000002');
select is(
  (select count(*)::int from (
    update public.students set notes = 'teacher edit' where id = 'f3000000-0000-0000-0000-000000000001' returning id
  ) t),
  0,
  'TEACHER cannot update a student'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000003');
select is(
  (select count(*)::int from (
    update public.students set first_name = 'Hacked' where id = 'f3000000-0000-0000-0000-000000000001' returning id
  ) t),
  0,
  'STUDENT cannot update their own student row (the exact regression this rebuild fixes)'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000004');
select is(
  (select count(*)::int from (
    update public.students set first_name = 'Hacked' where id = 'f3000000-0000-0000-0000-000000000001' returning id
  ) t),
  0,
  'PARENT cannot update their linked child''s student row'
);

-- ---------------------------------------------------------------------
-- DELETE
-- ---------------------------------------------------------------------
select tests.authenticate_as('f2000000-0000-0000-0000-000000000002');
select is(
  (select count(*)::int from (
    delete from public.students where id = 'f3000000-0000-0000-0000-000000000002' returning id
  ) t),
  0,
  'TEACHER cannot delete a student'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000003');
select is(
  (select count(*)::int from (
    delete from public.students where id = 'f3000000-0000-0000-0000-000000000001' returning id
  ) t),
  0,
  'STUDENT cannot delete a student row'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select lives_ok(
  $$ delete from public.students where id = 'f3000000-0000-0000-0000-000000000002' $$,
  'SCHOOL_ADMIN can delete a student'
);

select * from finish();
rollback;
