-- MurderLine persistence schema. Apply only after choosing the intended Supabase project.
create extension if not exists pgcrypto;

create table if not exists public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  case_id text not null default 'case-001',
  status text not null default 'in_progress' check (status in ('in_progress', 'solved', 'failed')),
  turn_count integer not null default 0 check (turn_count >= 0),
  discovered_evidence text[] not null default array['broken_watch']::text[],
  accused_suspect text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.interrogation_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.game_sessions(id) on delete cascade,
  suspect_id text not null check (suspect_id in ('elena', 'marcus', 'martha')),
  speaker text not null check (speaker in ('detective', 'suspect')),
  content text not null check (char_length(content) <= 2000),
  created_at timestamptz not null default now()
);

alter table public.game_sessions enable row level security;
alter table public.interrogation_messages enable row level security;

-- No public policies are created. Use server-side service credentials only until
-- an authenticated ownership model is implemented.
revoke all on public.game_sessions from anon, authenticated;
revoke all on public.interrogation_messages from anon, authenticated;
