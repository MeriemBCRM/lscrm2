-- RLS coverage: enrollments. Second half of the regression surface for the
-- audited system's fatal defect. See CONTRACTS.md §5.6.
begin;
select plan(15);

-- ---------------------------------------------------------------------
-- Fixtures
-- ---------------------------------------------------------------------
insert into public.schools (id, name, slug) values
  ('f1000000-0000-0000-0000-000000000001', 'School One', 'school-one-004');

select tests.create_test_user('f2000000-0000-0000-0000-000000000001', 'admin1@test.local', 'SCHOOL_ADMIN', 'f1000000-0000-0000-0000-000000000001', 'Admin One');
select tests.create_test_user('f2000000-0000-0000-0000-000000000002', 'teacher1@test.local', 'TEACHER', 'f1000000-0000-0000-0000-000000000001', 'Teacher One');
select tests.create_test_user('f2000000-0000-0000-0000-000000000003', 'student1@test.local', 'STUDENT', 'f1000000-0000-0000-0000-000000000001', 'Student One');
select tests.create_test_user('f2000000-0000-0000-0000-000000000004', 'parent1@test.local', 'PARENT', 'f1000000-0000-0000-0000-000000000001', 'Parent One');

insert into public.students (id, school_id, profile_id, student_number, first_name, last_name) values
  ('f3000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'f2000000-0000-0000-0000-000000000003', 'STU-000001', 'Portal', 'Student'),
  ('f3000000-0000-0000-0000-000000000002', 'f1000000-0000-0000-0000-000000000001', null, 'STU-000002', 'Other', 'Student');

insert into public.parent_students (school_id, parent_id, student_id, relationship) values
  ('f1000000-0000-0000-0000-000000000001', 'f2000000-0000-0000-0000-000000000004', 'f3000000-0000-0000-0000-000000000001', 'mother');

insert into public.terms (id, school_id, name, start_date, end_date) values
  ('f5000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'Test Term', current_date, current_date + 30);

insert into public.courses (id, school_id, title, language, level, capacity) values
  ('f4000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'Test Course', 'French', 'A1', 5);

insert into public.enrollments (id, school_id, student_id, course_id, term_id, price_snapshot) values
  ('f6000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000001', 'f4000000-0000-0000-0000-000000000001', 'f5000000-0000-0000-0000-000000000001', 100.00),
  ('f6000000-0000-0000-0000-000000000002', 'f1000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000002', 'f4000000-0000-0000-0000-000000000001', 'f5000000-0000-0000-0000-000000000001', 100.00);

-- ---------------------------------------------------------------------
-- SELECT
-- ---------------------------------------------------------------------
select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.enrollments), 2, 'SCHOOL_ADMIN sees all school-scoped enrollments');
select tests.authenticate_as('f2000000-0000-0000-0000-000000000002');
select is((select count(*)::int from public.enrollments), 2, 'TEACHER sees all school-scoped enrollments');

select tests.authenticate_as('f2000000-0000-0000-0000-000000000003');
select is(
  (select count(*)::int from public.enrollments where id = 'f6000000-0000-0000-0000-000000000001'),
  1,
  'STUDENT can see their own enrollment'
);
select is(
  (select count(*)::int from public.enrollments where id = 'f6000000-0000-0000-0000-000000000002'),
  0,
  'STUDENT cannot see another student''s enrollment'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000004');
select is(
  (select count(*)::int from public.enrollments where id = 'f6000000-0000-0000-0000-000000000001'),
  1,
  'PARENT can see their linked child''s enrollment'
);
select is(
  (select count(*)::int from public.enrollments where id = 'f6000000-0000-0000-0000-000000000002'),
  0,
  'PARENT cannot see an unlinked student''s enrollment'
);

-- ---------------------------------------------------------------------
-- INSERT
-- ---------------------------------------------------------------------
select tests.authenticate_as('f2000000-0000-0000-0000-000000000002');
select throws_ok(
  $$ insert into public.enrollments (school_id, student_id, course_id, term_id, price_snapshot)
     values ('f1000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000002', 'f4000000-0000-0000-0000-000000000001', 'f5000000-0000-0000-0000-000000000001', 100.00) $$,
  'new row violates row-level security policy for table "enrollments"',
  'TEACHER cannot create an enrollment'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000003');
select throws_ok(
  $$ insert into public.enrollments (school_id, student_id, course_id, term_id, price_snapshot)
     values ('f1000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000001', 'f4000000-0000-0000-0000-000000000001', 'f5000000-0000-0000-0000-000000000001', 100.00) $$,
  'new row violates row-level security policy for table "enrollments"',
  'STUDENT cannot self-enroll (the exact regression this rebuild fixes)'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000004');
select throws_ok(
  $$ insert into public.enrollments (school_id, student_id, course_id, term_id, price_snapshot)
     values ('f1000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000001', 'f4000000-0000-0000-0000-000000000001', 'f5000000-0000-0000-0000-000000000001', 100.00) $$,
  'new row violates row-level security policy for table "enrollments"',
  'PARENT cannot create an enrollment'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select lives_ok(
  $$ insert into public.enrollments (school_id, student_id, course_id, term_id, price_snapshot)
     values ('f1000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000001', 'f4000000-0000-0000-0000-000000000001', 'f5000000-0000-0000-0000-000000000001', 100.00) $$,
  'SCHOOL_ADMIN can create an enrollment'
);

-- ---------------------------------------------------------------------
-- UPDATE
-- ---------------------------------------------------------------------
select tests.authenticate_as('f2000000-0000-0000-0000-000000000002');
select is(
  (select count(*)::int from (update public.enrollments set status = 'active' where id = 'f6000000-0000-0000-0000-000000000001' returning id) t),
  0,
  'TEACHER cannot update an enrollment'
);
select tests.authenticate_as('f2000000-0000-0000-0000-000000000003');
select is(
  (select count(*)::int from (update public.enrollments set status = 'cancelled' where id = 'f6000000-0000-0000-0000-000000000001' returning id) t),
  0,
  'STUDENT cannot update their own enrollment (the exact regression this rebuild fixes)'
);
select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select is(
  (select count(*)::int from (update public.enrollments set status = 'active' where id = 'f6000000-0000-0000-0000-000000000001' returning id) t),
  1,
  'SCHOOL_ADMIN can update an enrollment'
);

-- ---------------------------------------------------------------------
-- DELETE
-- ---------------------------------------------------------------------
select tests.authenticate_as('f2000000-0000-0000-0000-000000000003');
select is(
  (select count(*)::int from (delete from public.enrollments where id = 'f6000000-0000-0000-0000-000000000001' returning id) t),
  0,
  'STUDENT cannot delete an enrollment'
);
select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select lives_ok(
  $$ delete from public.enrollments where id = 'f6000000-0000-0000-0000-000000000001' $$,
  'SCHOOL_ADMIN can delete an enrollment'
);

select * from finish();
rollback;
