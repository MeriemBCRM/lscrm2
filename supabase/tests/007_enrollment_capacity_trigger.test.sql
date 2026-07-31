-- Business-rule coverage: the enrollment capacity trigger. See
-- CONTRACTS.md §5.2. Runs as the fixture-owning role (RLS bypassed via
-- `tests.clear_authentication()`), since this is testing the trigger, not
-- RLS — RLS is covered in 004_enrollments.test.sql.
begin;
select plan(4);

insert into public.schools (id, name, slug) values
  ('f1000000-0000-0000-0000-000000000001', 'School One', 'school-one-007');

insert into public.terms (id, school_id, name, start_date, end_date) values
  ('f5000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'Test Term', current_date, current_date + 30);

insert into public.courses (id, school_id, title, language, level, capacity) values
  ('f4000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'Small Course', 'French', 'A1', 2);

insert into public.students (id, school_id, student_number, first_name, last_name) values
  ('f3000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'STU-000001', 'One', 'Student'),
  ('f3000000-0000-0000-0000-000000000002', 'f1000000-0000-0000-0000-000000000001', 'STU-000002', 'Two', 'Student'),
  ('f3000000-0000-0000-0000-000000000003', 'f1000000-0000-0000-0000-000000000001', 'STU-000003', 'Three', 'Student');

select lives_ok(
  $$ insert into public.enrollments (school_id, student_id, course_id, term_id, price_snapshot)
     values ('f1000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000001', 'f4000000-0000-0000-0000-000000000001', 'f5000000-0000-0000-0000-000000000001', 100) $$,
  'First enrollment into a capacity-2 course succeeds'
);
select lives_ok(
  $$ insert into public.enrollments (school_id, student_id, course_id, term_id, price_snapshot)
     values ('f1000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000002', 'f4000000-0000-0000-0000-000000000001', 'f5000000-0000-0000-0000-000000000001', 100) $$,
  'Second enrollment into a capacity-2 course succeeds (now at capacity)'
);
select throws_like(
  $$ insert into public.enrollments (school_id, student_id, course_id, term_id, price_snapshot)
     values ('f1000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000003', 'f4000000-0000-0000-0000-000000000001', 'f5000000-0000-0000-0000-000000000001', 100) $$,
  'Course is at capacity%',
  'A third enrollment into a full capacity-2 course is rejected by the trigger'
);

update public.enrollments set status = 'cancelled'
where student_id = 'f3000000-0000-0000-0000-000000000001'
  and course_id = 'f4000000-0000-0000-0000-000000000001';

select lives_ok(
  $$ insert into public.enrollments (school_id, student_id, course_id, term_id, price_snapshot)
     values ('f1000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000003', 'f4000000-0000-0000-0000-000000000001', 'f5000000-0000-0000-0000-000000000001', 100) $$,
  'Cancelling a seat frees capacity for a new enrollment (cancelled rows are excluded from the count)'
);

select * from finish();
rollback;
