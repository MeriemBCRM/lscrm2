-- Shared pgTAP test helpers. Not wrapped in begin/rollback — this file
-- defines a permanent `tests` schema of fixture/impersonation helpers used
-- by every other file in this directory, mirroring the pattern documented
-- by Supabase for pgTAP RLS testing
-- (https://supabase.com/docs/guides/database/extensions/pgtap).
--
-- Run order matters: the Supabase CLI's `supabase test db` executes every
-- file in this directory in alphabetical order, so this file is named to
-- sort first.

create extension if not exists pgtap with schema extensions;

create schema if not exists tests;

-- Inserts a row into `auth.users` with `raw_user_meta_data` set so
-- `handle_new_user()` (see migrations) creates the matching `public.profiles`
-- row atomically, exactly as it would for a real invite — this exercises the
-- real provisioning path rather than hand-inserting into `profiles`.
create or replace function tests.create_test_user(
  p_id uuid,
  p_email text,
  p_role public.user_role,
  p_school_id uuid default null,
  p_full_name text default 'Test User'
) returns void
language sql
security definer
set search_path = public, auth
as $$
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  )
  values (
    '00000000-0000-0000-0000-000000000000',
    p_id,
    'authenticated',
    'authenticated',
    p_email,
    extensions.crypt('Password123!', extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', p_full_name, 'role', p_role::text, 'school_id', p_school_id),
    now(),
    now(),
    '', '', '', ''
  );
$$;

-- Impersonate a given user for the rest of the current transaction, the way
-- PostgREST does per-request: switch to the `authenticated` role and set the
-- JWT `sub` claim that `auth.uid()` reads.
create or replace function tests.authenticate_as(p_id uuid) returns void
language plpgsql
as $$
begin
  perform set_config('request.jwt.claim.sub', p_id::text, true);
  perform set_config('role', 'authenticated', true);
  execute 'set local role authenticated';
end;
$$;

-- Drop back to an unauthenticated (anon) context.
create or replace function tests.authenticate_as_anon() returns void
language plpgsql
as $$
begin
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('role', 'anon', true);
  execute 'set local role anon';
end;
$$;

-- Drop back to the superuser context migrations/fixtures run as (bypasses RLS).
create or replace function tests.clear_authentication() returns void
language plpgsql
as $$
begin
  perform set_config('request.jwt.claim.sub', '', true);
  execute 'reset role';
end;
$$;
