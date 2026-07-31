-- RLS coverage: schools, profiles. See CONTRACTS.md §5.6.
begin;
select plan(19);

-- ---------------------------------------------------------------------
-- Fixtures
-- ---------------------------------------------------------------------
insert into public.schools (id, name, slug) values
  ('f1000000-0000-0000-0000-000000000001', 'School One', 'school-one-001'),
  ('f1000000-0000-0000-0000-000000000002', 'School Two', 'school-two-001');

select tests.create_test_user('f2000000-0000-0000-0000-000000000001', 'admin1@test.local', 'SCHOOL_ADMIN', 'f1000000-0000-0000-0000-000000000001', 'Admin One');
select tests.create_test_user('f2000000-0000-0000-0000-000000000002', 'teacher1@test.local', 'TEACHER', 'f1000000-0000-0000-0000-000000000001', 'Teacher One');
select tests.create_test_user('f2000000-0000-0000-0000-000000000003', 'student1@test.local', 'STUDENT', 'f1000000-0000-0000-0000-000000000001', 'Student One');
select tests.create_test_user('f2000000-0000-0000-0000-000000000005', 'admin2@test.local', 'SCHOOL_ADMIN', 'f1000000-0000-0000-0000-000000000002', 'Admin Two');
select tests.create_test_user('f2000000-0000-0000-0000-000000000009', 'root@test.local', 'SUPER_ADMIN', null, 'Root');

-- ---------------------------------------------------------------------
-- schools
-- ---------------------------------------------------------------------
select tests.authenticate_as('f2000000-0000-0000-0000-000000000009');
select is((select count(*)::int from public.schools), 2, 'SUPER_ADMIN sees every school');

select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.schools), 1, 'SCHOOL_ADMIN sees only their own school');
select is(
  (select count(*)::int from public.schools where id = 'f1000000-0000-0000-0000-000000000002'),
  0,
  'SCHOOL_ADMIN cannot see another school'
);

select is(
  (select count(*)::int from (
    update public.schools set name = 'Renamed by admin1' where id = 'f1000000-0000-0000-0000-000000000001' returning id
  ) t),
  1,
  'SCHOOL_ADMIN can update their own school settings'
);
select is(
  (select count(*)::int from (
    update public.schools set name = 'Hostile rename' where id = 'f1000000-0000-0000-0000-000000000002' returning id
  ) t),
  0,
  'SCHOOL_ADMIN cannot update another school'
);
select throws_ok(
  $$ insert into public.schools (name, slug) values ('Rogue School', 'rogue-school') $$,
  'new row violates row-level security policy for table "schools"',
  'SCHOOL_ADMIN cannot insert a new school'
);
select is(
  (select count(*)::int from (
    delete from public.schools where id = 'f1000000-0000-0000-0000-000000000001' returning id
  ) t),
  0,
  'SCHOOL_ADMIN cannot delete a school'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000002');
select is(
  (select count(*)::int from (
    update public.schools set name = 'Teacher rename' where id = 'f1000000-0000-0000-0000-000000000001' returning id
  ) t),
  0,
  'TEACHER cannot update school settings even within their own school'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000009');
select lives_ok(
  $$ insert into public.schools (id, name, slug) values ('f1000000-0000-0000-0000-000000000003', 'School Three', 'school-three-001') $$,
  'SUPER_ADMIN can insert a new school'
);
select lives_ok(
  $$ update public.schools set status = 'suspended' where id = 'f1000000-0000-0000-0000-000000000002' $$,
  'SUPER_ADMIN can update any school'
);
select lives_ok(
  $$ delete from public.schools where id = 'f1000000-0000-0000-0000-000000000003' $$,
  'SUPER_ADMIN can delete a school'
);

-- ---------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------
select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select is(
  (select count(*)::int from public.profiles where id = 'f2000000-0000-0000-0000-000000000001'),
  1,
  'A user can always select their own profile'
);
select is(
  (select count(*)::int from public.profiles where id = 'f2000000-0000-0000-0000-000000000002'),
  1,
  'SCHOOL_ADMIN can see school-mates via staff select'
);
select is(
  (select count(*)::int from public.profiles where id = 'f2000000-0000-0000-0000-000000000005'),
  0,
  'SCHOOL_ADMIN cannot see a profile from another school'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000003');
select is(
  (select count(*)::int from public.profiles where id = 'f2000000-0000-0000-0000-000000000003'),
  1,
  'STUDENT can select their own profile'
);
select is(
  (select count(*)::int from public.profiles where id = 'f2000000-0000-0000-0000-000000000002'),
  0,
  'STUDENT cannot select a staff profile (no staff-select policy grants that role)'
);

select tests.authenticate_as('f2000000-0000-0000-0000-000000000001');
select is(
  (select count(*)::int from (
    update public.profiles set full_name = 'Admin One Renamed' where id = 'f2000000-0000-0000-0000-000000000001' returning id
  ) t),
  1,
  'A user can update their own full_name'
);
select throws_ok(
  $$ update public.profiles set role = 'SUPER_ADMIN' where id = 'f2000000-0000-0000-0000-000000000001' $$,
  'permission denied for table profiles',
  'A user cannot update their own role column (column-level grant restricts to full_name)'
);
select throws_ok(
  $$ insert into public.profiles (id, email) values (gen_random_uuid(), 'nope@test.local') $$,
  'new row violates row-level security policy for table "profiles"',
  'No client insert policy exists on profiles at all'
);
select is(
  (select count(*)::int from (
    delete from public.profiles where id = 'f2000000-0000-0000-0000-000000000002' returning id
  ) t),
  0,
  'No client delete policy exists on profiles at all'
);

select * from finish();
rollback;
