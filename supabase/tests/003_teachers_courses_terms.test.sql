-- RLS coverage: teachers, courses, terms. See CONTRACTS.md §5.6.
begin;
select plan(26);

-- ---------------------------------------------------------------------
-- Fixtures
-- ---------------------------------------------------------------------
insert into public.schools (id, name, slug) values
  ('f1000000-0000-0000-0000-000000000001', 'School One', 'school-one-003'),
  ('f1000000-0000-0000-0000-000000000002', 'School Two', 'school-two-003');

select tests.create_test_user('f2000000-0000-0000-0000-000000000001', 'admin1@test.local', 'SCHOOL_ADMIN', 'f1000000-0000-0000-0000-000000000001', 'Admin One');
select tests.create_test_user('f2000000-0000-0000-0000-000000000002', 'teacher1@test.local', 'TEACHER', 'f1000000-0000-0000-0000-000000000001', 'Teacher One');
select tests.create_test_user('f2000000-0000-0000-0000-000000000003', 'teacher2@test.local', 'TEACHER', 'f1000000-0000-0000-0000-000000000001', 'Teacher Two');
select tests.create_test_user('f2000000-0000-0000-0000-000000000004', 'teacher3@test.local', 'TEACHER', 'f1000000-0000-0000-0000-000000000001', 'Teacher Three');
select tests.create_test_user('f2000000-0000-0000-0000-000000000005', 'student1@test.local', 'STUDENT', 'f1000000-0000-0000-0000-000000000001', 'Student One');
select tests.create_test_user('f2000000-0000-0000-0000-000000000006', 'admin2@test.local', 'SCHOOL_ADMIN', 'f1000000-0000-0000-0000-000000000002', 'Admin Two');

insert into public.teachers (id, school_id, status) values
  ('f2000000-0000-0000-0000-000000000002', 'f1000000-0000-0000-0000-000000000001', 'active'),
  ('f2000000-0000-0000-0000-000000000003', 'f1000000-0000-0000-0000-000000000001', 'active');
-- teacher3 (…004) deliberately has no `teachers` row yet — used for insert tests below.

insert into public.terms (id, school_id, name, start_date, end_date) values
  ('f5000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'Test Term', current_date, current_date + 30);

insert into public.courses (id, school_id, title, language, level, teacher_id, capacity) values
  ('f4000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'Test Course', 'French', 'A1', 'f2000000-0000-0000-0000-000000000002', 5);

-- ---------------------------------------------------------------------
-- teachers
-- ---------------------------------------------------------------------
select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.teachers), 2, 'SCHOOL_ADMIN sees school-scoped teachers');
select tests.authenticate_as('f2000000-0000-0000-0000-000000000005');
select is((select count(*)::int from public.teachers), 2, 'STUDENT sees school-scoped teachers (needed for course "taught by")');
select tests.authenticate_as('f2000000-0000-0000-0000-000000000006');
select is((select count(*)::int from public.teachers), 0, 'Cross-tenant SCHOOL_ADMIN sees no teachers from another school');

select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select lives_ok(
  $$ insert into public.teachers (id, school_id, status) values ('f2000000-0000-0000-0000-000000000004', 'f1000000-0000-0000-0000-000000000001', 'active') $$,
  'SCHOOL_ADMIN can create a teacher row'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000002');
select throws_ok(
  $$ insert into public.teachers (id, school_id, status) values (gen_random_uuid(), 'f1000000-0000-0000-0000-000000000001', 'active') $$,
  'new row violates row-level security policy for table "teachers"',
  'TEACHER cannot create a teacher row'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select is(
  (select count(*)::int from (update public.teachers set bio = 'Admin edit' where id = 'f2000000-0000-0000-0000-000000000003' returning id) t),
  1,
  'SCHOOL_ADMIN can update any teacher in their school'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000002');
select is(
  (select count(*)::int from (update public.teachers set bio = 'Self edit' where id = 'f2000000-0000-0000-0000-000000000002' returning id) t),
  1,
  'TEACHER can update their own teacher row'
);
select is(
  (select count(*)::int from (update public.teachers set bio = 'Hostile edit' where id = 'f2000000-0000-0000-0000-000000000003' returning id) t),
  0,
  'TEACHER cannot update another teacher''s row'
);
select is(
  (select count(*)::int from (delete from public.teachers where id = 'f2000000-0000-0000-0000-000000000004' returning id) t),
  0,
  'TEACHER cannot delete a teacher row'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select lives_ok(
  $$ delete from public.teachers where id = 'f2000000-0000-0000-0000-000000000004' $$,
  'SCHOOL_ADMIN can delete a teacher row'
);

-- ---------------------------------------------------------------------
-- courses
-- ---------------------------------------------------------------------
select tests.authenticate_as('f2000000-0000-0000-0000-000000000005');
select is((select count(*)::int from public.courses), 1, 'STUDENT sees school-scoped courses');
select tests.authenticate_as('f2000000-0000-0000-0000-000000000006');
select is((select count(*)::int from public.courses), 0, 'Cross-tenant SCHOOL_ADMIN sees no courses from another school');

select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select lives_ok(
  $$ insert into public.courses (school_id, title, language, level, capacity) values ('f1000000-0000-0000-0000-000000000001', 'Second Course', 'Spanish', 'B1', 5) $$,
  'SCHOOL_ADMIN can create a course'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000003');
select throws_ok(
  $$ insert into public.courses (school_id, title, language, level, capacity) values ('f1000000-0000-0000-0000-000000000001', 'Rogue Course', 'German', 'A1', 5) $$,
  'new row violates row-level security policy for table "courses"',
  'A TEACHER not acting as SCHOOL_ADMIN cannot create a course'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select is(
  (select count(*)::int from (update public.courses set status = 'active' where id = 'f4000000-0000-0000-0000-000000000001' returning id) t),
  1,
  'SCHOOL_ADMIN can update any course'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000002');
select is(
  (select count(*)::int from (update public.courses set capacity = 6 where id = 'f4000000-0000-0000-0000-000000000001' returning id) t),
  1,
  'The assigned TEACHER can update their own course'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000003');
select is(
  (select count(*)::int from (update public.courses set capacity = 99 where id = 'f4000000-0000-0000-0000-000000000001' returning id) t),
  0,
  'An unassigned TEACHER cannot update someone else''s course'
);
select is(
  (select count(*)::int from (delete from public.courses where id = 'f4000000-0000-0000-0000-000000000001' returning id) t),
  0,
  'TEACHER cannot delete a course'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select lives_ok(
  $$ delete from public.courses where id = 'f4000000-0000-0000-0000-000000000001' $$,
  'SCHOOL_ADMIN can delete a course'
);

-- ---------------------------------------------------------------------
-- terms
-- ---------------------------------------------------------------------
select tests.authenticate_as('f2000000-0000-0000-0000-000000000005');
select is((select count(*)::int from public.terms), 1, 'STUDENT sees school-scoped terms');

select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select lives_ok(
  $$ insert into public.terms (school_id, name, start_date, end_date) values ('f1000000-0000-0000-0000-000000000001', 'Second Term', current_date + 60, current_date + 90) $$,
  'SCHOOL_ADMIN can create a term'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000002');
select throws_ok(
  $$ insert into public.terms (school_id, name, start_date, end_date) values ('f1000000-0000-0000-0000-000000000001', 'Rogue Term', current_date, current_date + 10) $$,
  'new row violates row-level security policy for table "terms"',
  'TEACHER cannot create a term'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select is(
  (select count(*)::int from (update public.terms set name = 'Renamed Term' where id = 'f5000000-0000-0000-0000-000000000001' returning id) t),
  1,
  'SCHOOL_ADMIN can update a term'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000002');
select is(
  (select count(*)::int from (update public.terms set name = 'Hostile Term' where id = 'f5000000-0000-0000-0000-000000000001' returning id) t),
  0,
  'TEACHER cannot update a term'
);
select is(
  (select count(*)::int from (delete from public.terms where id = 'f5000000-0000-0000-0000-000000000001' returning id) t),
  0,
  'TEACHER cannot delete a term'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select lives_ok(
  $$ delete from public.terms where id = 'f5000000-0000-0000-0000-000000000001' $$,
  'SCHOOL_ADMIN can delete a term'
);

select * from finish();
rollback;
