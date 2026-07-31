# Linguo — Language School CRM

Multi-tenant CRM for language schools (Super Admin, School Admin, Teacher,
Student, Parent). Next.js 16 App Router + Supabase (Postgres, Auth,
Storage), rebuilt from an audited prototype — see `CONTRACTS.md` for the
build spec and the schema this repo implements.

## Stack

- Next.js 16 (App Router, Server Actions, `src/proxy.ts` for route
  protection — Next 16 renamed `middleware.ts` to `proxy.ts`)
- Supabase: Postgres + Auth + Row Level Security as the security boundary
- Tailwind CSS v4, Base UI primitives
- React Hook Form + Zod (schemas shared between form and server action)
- TanStack Table, `date-fns`, `sonner`

## Prerequisites

- Node 22, `pnpm`
- A Supabase project (or the Supabase CLI + local Docker stack)

## Setup

```bash
pnpm install
cp .env.example .env.local   # fill in your Supabase project's values
```

Apply the schema: run every file in `supabase/migrations/` in order
against your project (via the Supabase CLI, `supabase db push`, once a
project is linked — they were authored as CLI-managed migrations, not for
hand-pasting into the SQL editor). Then optionally run `supabase/seed.sql`
for demo data (see the header comment in that file for the seeded login
password).

**One manual step the CLI can't do for you:** register
`public.custom_access_token_hook` as the project's Custom Access Token
Hook — Supabase Dashboard → Authentication → Hooks → Custom Access Token,
select the function. Until this is done, the app still works: session
resolution falls back to a `profiles` table lookup (see
`src/lib/auth/session.ts`), just without the JWT-claim fast path.

```bash
pnpm dev
```

## Scripts

- `pnpm dev` — start the dev server
- `pnpm build` / `pnpm start` — production build/serve
- `pnpm lint` — ESLint (bans `asChild`, raw Tailwind palette classes
  outside `globals.css`)
- `pnpm exec tsc --noEmit` — type check

## Project structure

See `CONTRACTS.md` §2 for the full layout and the backend/frontend file
ownership split, and §5 for the database schema. Short version:

```
src/
  app/            routes: (marketing), (auth), (app)/{super-admin,admin,teacher,student,parent}
  components/     ui primitives, layout shell, shared widgets
  features/*/     one folder per domain concept, never per role —
                   components, schemas, queries, actions, services
  lib/            auth, db (Supabase clients + repositories), errors, config, utils
  types/          database.generated.ts (matches `supabase gen types typescript`)
supabase/
  migrations/     CLI-managed SQL, applied in order
  seed.sql
  tests/          pgTAP RLS tests
```

## Scope of this build

This is the "Core MVP" pass: foundation, authentication/authorization with
role- and ownership-scoped Row Level Security, and seven modules — Schools,
Students, Teachers, Courses, Terms, Enrollments, Sessions (timetable),
Attendance. Homework, exams, messaging, finance/billing, analytics, deeper
parent-portal features, and the AI assistant are intentionally out of
scope and not stubbed with mock data — see `CONTRACTS.md` for the full
rationale and the original audit this rebuild is based on.
