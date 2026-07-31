-- Business-rule coverage: next_student_number(). See CONTRACTS.md §7.1.
begin;
select plan(3);

insert into public.schools (id, name, slug) values
  ('f1000000-0000-0000-0000-000000000001', 'School One', 'school-one-009'),
  ('f1000000-0000-0000-0000-000000000002', 'School Two', 'school-two-009');

select is(public.next_student_number('f1000000-0000-0000-0000-000000000001'), 'STU-000001', 'First call for a school returns STU-000001');
select is(public.next_student_number('f1000000-0000-0000-0000-000000000001'), 'STU-000002', 'Second call for the same school increments to STU-000002');
select is(public.next_student_number('f1000000-0000-0000-0000-000000000002'), 'STU-000001', 'A different school has its own independent sequence');

select * from finish();
rollback;
