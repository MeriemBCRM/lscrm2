-- Custom Access Token Hook. See CONTRACTS.md §5.5.
--
-- *****************************************************************
-- MANUAL STEP REQUIRED — this migration creates and grants the
-- function, but it CANNOT be *registered* as the project's Custom
-- Access Token Hook from a migration file; that requires the Supabase
-- Dashboard or Management API against a live project, neither of
-- which is available in this workspace (see CONTRACTS.md §0).
--
-- After this migration is applied to a real project, an operator must:
--   Supabase Dashboard -> Authentication -> Hooks -> Custom Access
--   Token -> select `public.custom_access_token_hook`.
--
-- Until that manual step is done, the app still works correctly:
-- `src/lib/auth/session.ts` prefers the `app_metadata` JWT claim this
-- hook would set, but falls back to a `profiles` table lookup when the
-- claim is absent. See also README.md.
-- *****************************************************************

create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
stable
as $$
declare
  claims jsonb;
  user_role text;
  user_school uuid;
begin
  select role::text, school_id into user_role, user_school
  from public.profiles
  where id = (event ->> 'user_id')::uuid;

  claims := event -> 'claims';
  if user_role is not null then
    claims := jsonb_set(claims, '{app_metadata,role}', to_jsonb(user_role));
    claims := jsonb_set(claims, '{app_metadata,school_id}', to_jsonb(user_school));
  end if;

  return jsonb_set(event, '{claims}', claims);
end;
$$;

grant execute on function public.custom_access_token_hook to supabase_auth_admin;
revoke execute on function public.custom_access_token_hook from authenticated, anon, public;
grant all on table public.profiles to supabase_auth_admin;
