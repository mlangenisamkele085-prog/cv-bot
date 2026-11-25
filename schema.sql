-- CV Bot database table. Run once in Supabase: SQL Editor -> New query -> paste -> Run.
create table if not exists public.sessions (
  user_id    text primary key,          -- e.g. wa:27721234567
  token      text not null unique,      -- secret part of the CV download / payment link
  data       jsonb not null,            -- progress, answers and the finished CV
  updated_at timestamptz not null default now()
);

-- Lock the table down: only the bot's server key (service role) can read or write it.
alter table public.sessions enable row level security;

-- Let the server key use the table (new projects don't grant this automatically).
grant all on table public.sessions to service_role;
