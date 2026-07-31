-- ============================================================================
-- Seed data for local development / demo. NOT executed by this build session
-- (no live Supabase project attached — see CONTRACTS.md §0) but written as
-- valid, reviewable SQL that a reviewer can trust and a real project can run.
--
-- Login: every seeded human user (SUPER_ADMIN / SCHOOL_ADMIN / TEACHER /
-- PARENT) can sign in with password:  Password123!
-- (Students in Core MVP do not get portal accounts — see CONTRACTS.md §5.4 —
-- so no student row here has a `profile_id`.)
--
-- Seeding `auth.users` directly (rather than through the Admin API) is the
-- documented Supabase pattern for local seed data: encrypt the password with
-- pgcrypto's `crypt()`/`gen_salt('bf')`, set `email_confirmed_at` so the user
-- doesn't need to click a confirmation link, and add a matching
-- `auth.identities` row for the `email` provider (required by GoTrue for
-- password sign-in since the identities table was introduced). Inserting
-- into `auth.users` fires `handle_new_user()` (see migrations), which
-- creates the matching `public.profiles` row atomically from
-- `raw_user_meta_data` — no separate profile insert needed here.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Schools
-- ----------------------------------------------------------------------------
insert into public.schools (id, name, slug, plan, status, currency, timezone, address, phone, contact_email, website, brand_color)
values
  ('10000000-0000-0000-0000-000000000001', 'Lumière Language Institute', 'lumiere-language-institute', 'growth', 'active', 'EUR', 'Europe/Paris', '12 Rue de la Paix, Paris', '+33 1 42 68 53 00', 'contact@lumiere.example', 'https://lumiere.example', '#7C3AED'),
  ('10000000-0000-0000-0000-000000000002', 'Nordic Tongues Academy', 'nordic-tongues-academy', 'starter', 'active', 'SEK', 'Europe/Stockholm', 'Kungsgatan 14, Stockholm', '+46 8 555 123 00', 'hello@nordictongues.example', 'https://nordictongues.example', '#0EA5E9');

-- ----------------------------------------------------------------------------
-- Auth users -> profiles (via handle_new_user trigger)
-- Password for every seeded user: Password123!
-- ----------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, is_super_admin, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current, reauthentication_token
)
values
  -- Platform
  ('00000000-0000-0000-0000-000000000000', '20000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'platform.admin@linguo.example', crypt('Password123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', 'Priya Natarajan', 'role', 'SUPER_ADMIN'), false, now(), now(), '', '', '', '', '', ''),
  -- School A staff
  ('00000000-0000-0000-0000-000000000000', '20000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'admin@lumiere.example', crypt('Password123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', 'Camille Bernard', 'role', 'SCHOOL_ADMIN', 'school_id', '10000000-0000-0000-0000-000000000001'), false, now(), now(), '', '', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '20000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'j.moreau@lumiere.example', crypt('Password123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', 'Julien Moreau', 'role', 'TEACHER', 'school_id', '10000000-0000-0000-0000-000000000001'), false, now(), now(), '', '', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '20000000-0000-0000-0000-000000000003', 'authenticated', 'authenticated', 'e.rossi@lumiere.example', crypt('Password123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', 'Elena Rossi', 'role', 'TEACHER', 'school_id', '10000000-0000-0000-0000-000000000001'), false, now(), now(), '', '', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '20000000-0000-0000-0000-000000000004', 'authenticated', 'authenticated', 'parent.dubois@example.com', crypt('Password123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', 'Nathalie Dubois', 'role', 'PARENT', 'school_id', '10000000-0000-0000-0000-000000000001'), false, now(), now(), '', '', '', '', '', ''),
  -- School B staff
  ('00000000-0000-0000-0000-000000000000', '20000000-0000-0000-0000-000000000011', 'authenticated', 'authenticated', 'admin@nordictongues.example', crypt('Password123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', 'Astrid Lindqvist', 'role', 'SCHOOL_ADMIN', 'school_id', '10000000-0000-0000-0000-000000000002'), false, now(), now(), '', '', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '20000000-0000-0000-0000-000000000012', 'authenticated', 'authenticated', 'e.karlsson@nordictongues.example', crypt('Password123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', 'Erik Karlsson', 'role', 'TEACHER', 'school_id', '10000000-0000-0000-0000-000000000002'), false, now(), now(), '', '', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '20000000-0000-0000-0000-000000000013', 'authenticated', 'authenticated', 'b.solberg@nordictongues.example', crypt('Password123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', 'Birgitte Solberg', 'role', 'TEACHER', 'school_id', '10000000-0000-0000-0000-000000000002'), false, now(), now(), '', '', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '20000000-0000-0000-0000-000000000014', 'authenticated', 'authenticated', 'parent.andersson@example.com', crypt('Password123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', 'Karin Andersson', 'role', 'PARENT', 'school_id', '10000000-0000-0000-0000-000000000002'), false, now(), now(), '', '', '', '', '', '');

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text, jsonb_build_object('sub', u.id::text, 'email', u.email), 'email', now(), now(), now()
from auth.users u
where u.id in (
  '20000000-0000-0000-0000-000000000000',
  '20000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000004',
  '20000000-0000-0000-0000-000000000011', '20000000-0000-0000-0000-000000000012', '20000000-0000-0000-0000-000000000013', '20000000-0000-0000-0000-000000000014'
);

-- ----------------------------------------------------------------------------
-- Teachers (1:1 extension of profiles)
-- ----------------------------------------------------------------------------
insert into public.teachers (id, school_id, specialization, languages, phone, bio, status)
values
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'Conversational French', array['French','English'], '+33 6 12 34 56 78', 'Ten years teaching French as a foreign language, DELF/DALF examiner.', 'active'),
  ('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', 'Business Spanish & English', array['Spanish','English','Italian'], '+33 6 98 76 54 32', 'Former corporate trainer, specializes in exam prep and business communication.', 'active'),
  ('20000000-0000-0000-0000-000000000012', '10000000-0000-0000-0000-000000000002', 'Swedish for beginners', array['Swedish','English'], '+46 70 111 22 33', 'SFI-certified instructor focused on newcomer onboarding.', 'active'),
  ('20000000-0000-0000-0000-000000000013', '10000000-0000-0000-0000-000000000002', 'Norwegian & Danish', array['Norwegian','Danish','Swedish'], '+46 70 444 55 66', 'Scandinavian languages specialist, ten years in adult education.', 'active');

-- ----------------------------------------------------------------------------
-- Students — 15 per school, no portal accounts (profile_id null throughout,
-- per CONTRACTS.md §5.4). student_number generated via next_student_number()
-- to exercise the same path createStudent() uses.
-- ----------------------------------------------------------------------------
insert into public.students (id, school_id, student_number, first_name, last_name, email, phone, date_of_birth, status)
values
  ('30000000-0000-0000-0000-000000001001', '10000000-0000-0000-0000-000000000001', public.next_student_number('10000000-0000-0000-0000-000000000001'), 'Alice', 'Dubois', 'alice.dubois@example.com', '+33 6 01 02 03 04', '1998-03-12', 'active'),
  ('30000000-0000-0000-0000-000000001002', '10000000-0000-0000-0000-000000000001', public.next_student_number('10000000-0000-0000-0000-000000000001'), 'Marco', 'Ferrari', 'marco.ferrari@example.com', '+33 6 02 03 04 05', '1995-07-22', 'active'),
  ('30000000-0000-0000-0000-000000001003', '10000000-0000-0000-0000-000000000001', public.next_student_number('10000000-0000-0000-0000-000000000001'), 'Sofia', 'Vidal', 'sofia.vidal@example.com', '+33 6 03 04 05 06', '2000-11-02', 'trial'),
  ('30000000-0000-0000-0000-000000001004', '10000000-0000-0000-0000-000000000001', public.next_student_number('10000000-0000-0000-0000-000000000001'), 'Liam', 'O''Connor', 'liam.oconnor@example.com', '+33 6 04 05 06 07', '1992-01-30', 'active'),
  ('30000000-0000-0000-0000-000000001005', '10000000-0000-0000-0000-000000000001', public.next_student_number('10000000-0000-0000-0000-000000000001'), 'Hana', 'Suzuki', 'hana.suzuki@example.com', '+33 6 05 06 07 08', '1999-05-18', 'active'),
  ('30000000-0000-0000-0000-000000001006', '10000000-0000-0000-0000-000000000001', public.next_student_number('10000000-0000-0000-0000-000000000001'), 'Youssef', 'El Amrani', 'youssef.elamrani@example.com', '+33 6 06 07 08 09', '1997-09-09', 'active'),
  ('30000000-0000-0000-0000-000000001007', '10000000-0000-0000-0000-000000000001', public.next_student_number('10000000-0000-0000-0000-000000000001'), 'Ines', 'Alvarez', 'ines.alvarez@example.com', '+33 6 07 08 09 10', '2001-02-14', 'trial'),
  ('30000000-0000-0000-0000-000000001008', '10000000-0000-0000-0000-000000000001', public.next_student_number('10000000-0000-0000-0000-000000000001'), 'Tom', 'Weber', 'tom.weber@example.com', '+33 6 08 09 10 11', '1994-12-25', 'active'),
  ('30000000-0000-0000-0000-000000001009', '10000000-0000-0000-0000-000000000001', public.next_student_number('10000000-0000-0000-0000-000000000001'), 'Chloe', 'Martin', 'chloe.martin@example.com', '+33 6 09 10 11 12', '1996-06-06', 'active'),
  ('30000000-0000-0000-0000-000000001010', '10000000-0000-0000-0000-000000000001', public.next_student_number('10000000-0000-0000-0000-000000000001'), 'Diego', 'Fernandez', 'diego.fernandez@example.com', '+33 6 10 11 12 13', '1993-08-08', 'active'),
  ('30000000-0000-0000-0000-000000001011', '10000000-0000-0000-0000-000000000001', public.next_student_number('10000000-0000-0000-0000-000000000001'), 'Mei', 'Lin', 'mei.lin@example.com', '+33 6 11 12 13 14', '1998-10-10', 'paused'),
  ('30000000-0000-0000-0000-000000001012', '10000000-0000-0000-0000-000000000001', public.next_student_number('10000000-0000-0000-0000-000000000001'), 'Noah', 'Kowalski', 'noah.kowalski@example.com', '+33 6 12 13 14 15', '2002-04-04', 'active'),
  ('30000000-0000-0000-0000-000000001013', '10000000-0000-0000-0000-000000000001', public.next_student_number('10000000-0000-0000-0000-000000000001'), 'Amara', 'Okafor', 'amara.okafor@example.com', '+33 6 13 14 15 16', '1997-03-03', 'active'),
  ('30000000-0000-0000-0000-000000001014', '10000000-0000-0000-0000-000000000001', public.next_student_number('10000000-0000-0000-0000-000000000001'), 'Lucas', 'Petit', 'lucas.petit@example.com', '+33 6 14 15 16 17', '1990-01-01', 'inactive'),
  ('30000000-0000-0000-0000-000000001015', '10000000-0000-0000-0000-000000000001', public.next_student_number('10000000-0000-0000-0000-000000000001'), 'Zara', 'Haidari', 'zara.haidari@example.com', '+33 6 15 16 17 18', '2000-07-07', 'trial');

insert into public.students (id, school_id, student_number, first_name, last_name, email, phone, date_of_birth, status)
values
  ('30000000-0000-0000-0000-000000002001', '10000000-0000-0000-0000-000000000002', public.next_student_number('10000000-0000-0000-0000-000000000002'), 'Elin', 'Andersson', 'elin.andersson@example.com', '+46 70 201 02 03', '1999-02-11', 'active'),
  ('30000000-0000-0000-0000-000000002002', '10000000-0000-0000-0000-000000000002', public.next_student_number('10000000-0000-0000-0000-000000000002'), 'Oskar', 'Berg', 'oskar.berg@example.com', '+46 70 202 03 04', '1996-05-05', 'active'),
  ('30000000-0000-0000-0000-000000002003', '10000000-0000-0000-0000-000000000002', public.next_student_number('10000000-0000-0000-0000-000000000002'), 'Freja', 'Nilsson', 'freja.nilsson@example.com', '+46 70 203 04 05', '2001-09-09', 'trial'),
  ('30000000-0000-0000-0000-000000002004', '10000000-0000-0000-0000-000000000002', public.next_student_number('10000000-0000-0000-0000-000000000002'), 'Anders', 'Holm', 'anders.holm@example.com', '+46 70 204 05 06', '1994-12-12', 'active'),
  ('30000000-0000-0000-0000-000000002005', '10000000-0000-0000-0000-000000000002', public.next_student_number('10000000-0000-0000-0000-000000000002'), 'Ingrid', 'Larsen', 'ingrid.larsen@example.com', '+46 70 205 06 07', '1998-03-03', 'active'),
  ('30000000-0000-0000-0000-000000002006', '10000000-0000-0000-0000-000000000002', public.next_student_number('10000000-0000-0000-0000-000000000002'), 'Magnus', 'Eriksson', 'magnus.eriksson@example.com', '+46 70 206 07 08', '1993-07-01', 'active'),
  ('30000000-0000-0000-0000-000000002007', '10000000-0000-0000-0000-000000000002', public.next_student_number('10000000-0000-0000-0000-000000000002'), 'Sara', 'Johansson', 'sara.johansson@example.com', '+46 70 207 08 09', '2000-01-20', 'active'),
  ('30000000-0000-0000-0000-000000002008', '10000000-0000-0000-0000-000000000002', public.next_student_number('10000000-0000-0000-0000-000000000002'), 'Henrik', 'Dahl', 'henrik.dahl@example.com', '+46 70 208 09 10', '1995-11-11', 'active'),
  ('30000000-0000-0000-0000-000000002009', '10000000-0000-0000-0000-000000000002', public.next_student_number('10000000-0000-0000-0000-000000000002'), 'Linnea', 'Sandberg', 'linnea.sandberg@example.com', '+46 70 209 10 11', '1997-04-04', 'trial'),
  ('30000000-0000-0000-0000-000000002010', '10000000-0000-0000-0000-000000000002', public.next_student_number('10000000-0000-0000-0000-000000000002'), 'Viktor', 'Pettersson', 'viktor.pettersson@example.com', '+46 70 210 11 12', '1992-06-06', 'active'),
  ('30000000-0000-0000-0000-000000002011', '10000000-0000-0000-0000-000000000002', public.next_student_number('10000000-0000-0000-0000-000000000002'), 'Astrid', 'Nystrom', 'astrid.nystrom@example.com', '+46 70 211 12 13', '1999-08-08', 'active'),
  ('30000000-0000-0000-0000-000000002012', '10000000-0000-0000-0000-000000000002', public.next_student_number('10000000-0000-0000-0000-000000000002'), 'Gustav', 'Lund', 'gustav.lund@example.com', '+46 70 212 13 14', '1996-10-10', 'active'),
  ('30000000-0000-0000-0000-000000002013', '10000000-0000-0000-0000-000000000002', public.next_student_number('10000000-0000-0000-0000-000000000002'), 'Signe', 'Bakke', 'signe.bakke@example.com', '+46 70 213 14 15', '2001-12-01', 'paused'),
  ('30000000-0000-0000-0000-000000002014', '10000000-0000-0000-0000-000000000002', public.next_student_number('10000000-0000-0000-0000-000000000002'), 'Filip', 'Strand', 'filip.strand@example.com', '+46 70 214 15 16', '1990-02-02', 'inactive'),
  ('30000000-0000-0000-0000-000000002015', '10000000-0000-0000-0000-000000000002', public.next_student_number('10000000-0000-0000-0000-000000000002'), 'Maja', 'Olsen', 'maja.olsen@example.com', '+46 70 215 16 17', '2002-05-15', 'trial');

-- ----------------------------------------------------------------------------
-- Parent links — one demo parent per school, linked to their first student.
-- ----------------------------------------------------------------------------
insert into public.parent_students (school_id, parent_id, student_id, relationship)
values
  ('10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000001001', 'mother'),
  ('10000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000014', '30000000-0000-0000-0000-000000002001', 'mother');

-- ----------------------------------------------------------------------------
-- Courses
-- ----------------------------------------------------------------------------
insert into public.courses (id, school_id, title, language, level, duration_weeks, price, teacher_id, capacity, status)
values
  ('40000000-0000-0000-0000-000000001001', '10000000-0000-0000-0000-000000000001', 'French A1 Morning', 'French', 'A1', 12, 420.00, '20000000-0000-0000-0000-000000000002', 8, 'active'),
  ('40000000-0000-0000-0000-000000001002', '10000000-0000-0000-0000-000000000001', 'French B2 Conversation', 'French', 'B2', 10, 480.00, '20000000-0000-0000-0000-000000000003', 6, 'active'),
  ('40000000-0000-0000-0000-000000001003', '10000000-0000-0000-0000-000000000001', 'Spanish A2 Evening', 'Spanish', 'A2', 12, 400.00, '20000000-0000-0000-0000-000000000002', 10, 'active'),
  ('40000000-0000-0000-0000-000000001004', '10000000-0000-0000-0000-000000000001', 'English C1 Business', 'English', 'C1', 8, 560.00, '20000000-0000-0000-0000-000000000003', 8, 'active');

insert into public.courses (id, school_id, title, language, level, duration_weeks, price, teacher_id, capacity, status)
values
  ('40000000-0000-0000-0000-000000002001', '10000000-0000-0000-0000-000000000002', 'Swedish A1 Beginners', 'Swedish', 'A1', 12, 3800.00, '20000000-0000-0000-0000-000000000012', 8, 'active'),
  ('40000000-0000-0000-0000-000000002002', '10000000-0000-0000-0000-000000000002', 'Norwegian B1 Intermediate', 'Norwegian', 'B1', 10, 4200.00, '20000000-0000-0000-0000-000000000013', 6, 'active'),
  ('40000000-0000-0000-0000-000000002003', '10000000-0000-0000-0000-000000000002', 'Danish A2 Elementary', 'Danish', 'A2', 10, 3900.00, '20000000-0000-0000-0000-000000000013', 8, 'active');

-- ----------------------------------------------------------------------------
-- Terms — one current term per school, spanning "now" so it reads as active
-- whenever this seed is actually run.
-- ----------------------------------------------------------------------------
insert into public.terms (id, school_id, name, start_date, end_date)
values
  ('50000000-0000-0000-0000-000000001001', '10000000-0000-0000-0000-000000000001', 'Summer 2026', (current_date - interval '6 weeks')::date, (current_date + interval '6 weeks')::date),
  ('50000000-0000-0000-0000-000000002001', '10000000-0000-0000-0000-000000000002', 'Summer 2026', (current_date - interval '6 weeks')::date, (current_date + interval '6 weeks')::date);

-- ----------------------------------------------------------------------------
-- Enrollments — respect course capacity, price_snapshot copied from the
-- course's current price.
-- ----------------------------------------------------------------------------
insert into public.enrollments (school_id, student_id, course_id, term_id, status, price_snapshot)
values
  ('10000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000001001', '40000000-0000-0000-0000-000000001001', '50000000-0000-0000-0000-000000001001', 'active', 420.00),
  ('10000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000001002', '40000000-0000-0000-0000-000000001001', '50000000-0000-0000-0000-000000001001', 'active', 420.00),
  ('10000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000001003', '40000000-0000-0000-0000-000000001001', '50000000-0000-0000-0000-000000001001', 'trial', 420.00),
  ('10000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000001004', '40000000-0000-0000-0000-000000001001', '50000000-0000-0000-0000-000000001001', 'active', 420.00),
  ('10000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000001005', '40000000-0000-0000-0000-000000001002', '50000000-0000-0000-0000-000000001001', 'active', 480.00),
  ('10000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000001006', '40000000-0000-0000-0000-000000001002', '50000000-0000-0000-0000-000000001001', 'active', 480.00),
  ('10000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000001007', '40000000-0000-0000-0000-000000001002', '50000000-0000-0000-0000-000000001001', 'trial', 480.00),
  ('10000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000001008', '40000000-0000-0000-0000-000000001003', '50000000-0000-0000-0000-000000001001', 'active', 400.00),
  ('10000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000001009', '40000000-0000-0000-0000-000000001003', '50000000-0000-0000-0000-000000001001', 'active', 400.00),
  ('10000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000001010', '40000000-0000-0000-0000-000000001003', '50000000-0000-0000-0000-000000001001', 'active', 400.00),
  ('10000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000001012', '40000000-0000-0000-0000-000000001004', '50000000-0000-0000-0000-000000001001', 'active', 560.00),
  ('10000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000001013', '40000000-0000-0000-0000-000000001004', '50000000-0000-0000-0000-000000001001', 'active', 560.00);

insert into public.enrollments (school_id, student_id, course_id, term_id, status, price_snapshot)
values
  ('10000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000002001', '40000000-0000-0000-0000-000000002001', '50000000-0000-0000-0000-000000002001', 'active', 3800.00),
  ('10000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000002002', '40000000-0000-0000-0000-000000002001', '50000000-0000-0000-0000-000000002001', 'active', 3800.00),
  ('10000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000002003', '40000000-0000-0000-0000-000000002001', '50000000-0000-0000-0000-000000002001', 'trial', 3800.00),
  ('10000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000002004', '40000000-0000-0000-0000-000000002001', '50000000-0000-0000-0000-000000002001', 'active', 3800.00),
  ('10000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000002005', '40000000-0000-0000-0000-000000002002', '50000000-0000-0000-0000-000000002001', 'active', 4200.00),
  ('10000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000002006', '40000000-0000-0000-0000-000000002002', '50000000-0000-0000-0000-000000002001', 'active', 4200.00),
  ('10000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000002007', '40000000-0000-0000-0000-000000002002', '50000000-0000-0000-0000-000000002001', 'trial', 4200.00),
  ('10000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000002008', '40000000-0000-0000-0000-000000002003', '50000000-0000-0000-0000-000000002001', 'active', 3900.00),
  ('10000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000002009', '40000000-0000-0000-0000-000000002003', '50000000-0000-0000-0000-000000002001', 'active', 3900.00);

-- ----------------------------------------------------------------------------
-- Sessions — a week's worth per school, distinct rooms per course so the
-- `sessions_no_room_overlap` EXCLUDE constraint is trivially satisfied, and
-- distinct day/time combinations per teacher so `sessions_no_teacher_overlap`
-- is too. Dates are relative to `now()` so the data always reads as "this
-- week" regardless of when the seed is actually applied. Sessions in the
-- past are `completed` (and get attendance below); future ones stay
-- `scheduled`.
-- ----------------------------------------------------------------------------
insert into public.sessions (id, school_id, course_id, teacher_id, start_at, end_at, status, room)
values
  -- French A1 Morning (teacher Julien Moreau, Room A1)
  ('60000000-0000-0000-0000-000000001001', '10000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000001001', '20000000-0000-0000-0000-000000000002', date_trunc('day', now()) - interval '4 days' + interval '9 hours', date_trunc('day', now()) - interval '4 days' + interval '10.5 hours', 'completed', 'Room A1'),
  ('60000000-0000-0000-0000-000000001002', '10000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000001001', '20000000-0000-0000-0000-000000000002', date_trunc('day', now()) - interval '2 days' + interval '9 hours', date_trunc('day', now()) - interval '2 days' + interval '10.5 hours', 'completed', 'Room A1'),
  ('60000000-0000-0000-0000-000000001003', '10000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000001001', '20000000-0000-0000-0000-000000000002', date_trunc('day', now()) + interval '9 hours', date_trunc('day', now()) + interval '10.5 hours', 'completed', 'Room A1'),
  -- Spanish A2 Evening (teacher Julien Moreau, Room A3)
  ('60000000-0000-0000-0000-000000001004', '10000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000001003', '20000000-0000-0000-0000-000000000002', date_trunc('day', now()) - interval '4 days' + interval '14 hours', date_trunc('day', now()) - interval '4 days' + interval '15.5 hours', 'completed', 'Room A3'),
  ('60000000-0000-0000-0000-000000001005', '10000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000001003', '20000000-0000-0000-0000-000000000002', date_trunc('day', now()) - interval '1 days' + interval '14 hours', date_trunc('day', now()) - interval '1 days' + interval '15.5 hours', 'completed', 'Room A3'),
  -- French B2 Conversation (teacher Elena Rossi, Room A2)
  ('60000000-0000-0000-0000-000000001006', '10000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000001002', '20000000-0000-0000-0000-000000000003', date_trunc('day', now()) - interval '3 days' + interval '10 hours', date_trunc('day', now()) - interval '3 days' + interval '11.5 hours', 'completed', 'Room A2'),
  ('60000000-0000-0000-0000-000000001007', '10000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000001002', '20000000-0000-0000-0000-000000000003', date_trunc('day', now()) - interval '1 days' + interval '10 hours', date_trunc('day', now()) - interval '1 days' + interval '11.5 hours', 'completed', 'Room A2'),
  ('60000000-0000-0000-0000-000000001008', '10000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000001002', '20000000-0000-0000-0000-000000000003', date_trunc('day', now()) + interval '7 days' + interval '10 hours', date_trunc('day', now()) + interval '7 days' + interval '11.5 hours', 'scheduled', 'Room A2'),
  -- English C1 Business (teacher Elena Rossi, Room A4)
  ('60000000-0000-0000-0000-000000001009', '10000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000001004', '20000000-0000-0000-0000-000000000003', date_trunc('day', now()) - interval '2 days' + interval '15 hours', date_trunc('day', now()) - interval '2 days' + interval '16.5 hours', 'completed', 'Room A4'),
  ('60000000-0000-0000-0000-000000001010', '10000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000001004', '20000000-0000-0000-0000-000000000003', date_trunc('day', now()) + interval '3 days' + interval '15 hours', date_trunc('day', now()) + interval '3 days' + interval '16.5 hours', 'scheduled', 'Room A4');

insert into public.sessions (id, school_id, course_id, teacher_id, start_at, end_at, status, room)
values
  -- Swedish A1 Beginners (teacher Erik Karlsson, Room N1)
  ('60000000-0000-0000-0000-000000002001', '10000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000002001', '20000000-0000-0000-0000-000000000012', date_trunc('day', now()) - interval '3 days' + interval '9 hours', date_trunc('day', now()) - interval '3 days' + interval '10.5 hours', 'completed', 'Room N1'),
  ('60000000-0000-0000-0000-000000002002', '10000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000002001', '20000000-0000-0000-0000-000000000012', date_trunc('day', now()) - interval '1 days' + interval '9 hours', date_trunc('day', now()) - interval '1 days' + interval '10.5 hours', 'completed', 'Room N1'),
  ('60000000-0000-0000-0000-000000002003', '10000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000002001', '20000000-0000-0000-0000-000000000012', date_trunc('day', now()) + interval '4 days' + interval '9 hours', date_trunc('day', now()) + interval '4 days' + interval '10.5 hours', 'scheduled', 'Room N1'),
  -- Danish A2 Elementary (teacher Birgitte Solberg, Room N3)
  ('60000000-0000-0000-0000-000000002004', '10000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000002003', '20000000-0000-0000-0000-000000000013', date_trunc('day', now()) - interval '4 days' + interval '15 hours', date_trunc('day', now()) - interval '4 days' + interval '16.5 hours', 'completed', 'Room N3'),
  ('60000000-0000-0000-0000-000000002005', '10000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000002003', '20000000-0000-0000-0000-000000000013', date_trunc('day', now()) + interval '2 days' + interval '15 hours', date_trunc('day', now()) + interval '2 days' + interval '16.5 hours', 'scheduled', 'Room N3'),
  -- Norwegian B1 Intermediate (teacher Erik Karlsson, Room N2)
  ('60000000-0000-0000-0000-000000002006', '10000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000002002', '20000000-0000-0000-0000-000000000012', date_trunc('day', now()) - interval '2 days' + interval '11 hours', date_trunc('day', now()) - interval '2 days' + interval '12.5 hours', 'completed', 'Room N2'),
  ('60000000-0000-0000-0000-000000002007', '10000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000002002', '20000000-0000-0000-0000-000000000012', date_trunc('day', now()) + interval '5 days' + interval '11 hours', date_trunc('day', now()) + interval '5 days' + interval '12.5 hours', 'scheduled', 'Room N2');

-- ----------------------------------------------------------------------------
-- Attendance — for a sample of completed sessions, marked by the teaching
-- staff (`marked_by`), with varied statuses.
-- ----------------------------------------------------------------------------
insert into public.attendance (school_id, session_id, student_id, status, marked_by)
values
  -- French A1 Morning, first completed session
  ('10000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000001001', '30000000-0000-0000-0000-000000001001', 'present', '20000000-0000-0000-0000-000000000002'),
  ('10000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000001001', '30000000-0000-0000-0000-000000001002', 'present', '20000000-0000-0000-0000-000000000002'),
  ('10000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000001001', '30000000-0000-0000-0000-000000001003', 'late', '20000000-0000-0000-0000-000000000002'),
  ('10000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000001001', '30000000-0000-0000-0000-000000001004', 'absent', '20000000-0000-0000-0000-000000000002'),
  -- French A1 Morning, second completed session
  ('10000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000001002', '30000000-0000-0000-0000-000000001001', 'present', '20000000-0000-0000-0000-000000000002'),
  ('10000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000001002', '30000000-0000-0000-0000-000000001002', 'excused', '20000000-0000-0000-0000-000000000002'),
  ('10000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000001002', '30000000-0000-0000-0000-000000001003', 'present', '20000000-0000-0000-0000-000000000002'),
  ('10000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000001002', '30000000-0000-0000-0000-000000001004', 'present', '20000000-0000-0000-0000-000000000002'),
  -- French B2 Conversation, first completed session
  ('10000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000001006', '30000000-0000-0000-0000-000000001005', 'present', '20000000-0000-0000-0000-000000000003'),
  ('10000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000001006', '30000000-0000-0000-0000-000000001006', 'excused', '20000000-0000-0000-0000-000000000003'),
  ('10000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000001006', '30000000-0000-0000-0000-000000001007', 'present', '20000000-0000-0000-0000-000000000003');

insert into public.attendance (school_id, session_id, student_id, status, marked_by)
values
  -- Swedish A1 Beginners, first completed session
  ('10000000-0000-0000-0000-000000000002', '60000000-0000-0000-0000-000000002001', '30000000-0000-0000-0000-000000002001', 'present', '20000000-0000-0000-0000-000000000012'),
  ('10000000-0000-0000-0000-000000000002', '60000000-0000-0000-0000-000000002001', '30000000-0000-0000-0000-000000002002', 'present', '20000000-0000-0000-0000-000000000012'),
  ('10000000-0000-0000-0000-000000000002', '60000000-0000-0000-0000-000000002001', '30000000-0000-0000-0000-000000002003', 'present', '20000000-0000-0000-0000-000000000012'),
  ('10000000-0000-0000-0000-000000000002', '60000000-0000-0000-0000-000000002001', '30000000-0000-0000-0000-000000002004', 'late', '20000000-0000-0000-0000-000000000012'),
  -- Norwegian B1 Intermediate, first completed session
  ('10000000-0000-0000-0000-000000000002', '60000000-0000-0000-0000-000000002006', '30000000-0000-0000-0000-000000002005', 'present', '20000000-0000-0000-0000-000000000012'),
  ('10000000-0000-0000-0000-000000000002', '60000000-0000-0000-0000-000000002006', '30000000-0000-0000-0000-000000002006', 'absent', '20000000-0000-0000-0000-000000000012'),
  ('10000000-0000-0000-0000-000000000002', '60000000-0000-0000-0000-000000002006', '30000000-0000-0000-0000-000000002007', 'present', '20000000-0000-0000-0000-000000000012');
