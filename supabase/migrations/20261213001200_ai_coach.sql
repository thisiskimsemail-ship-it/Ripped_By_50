-- AI Coach Chet. Each person switches it on for themselves (off by default).
-- With it off, nothing about that person is sent to the AI service.
alter table public.profiles add column ai_coach boolean not null default false;

-- The lines the AI wrote, one per person per day per kind of day, so a line
-- is written once and then reused on every phone. It also enforces the daily
-- cap. `line` is null when what came back failed the checks: the slot is
-- still used up, so a bad answer is never retried over and over.
create table public.coach_lines (
	user_id uuid not null references auth.users (id) on delete cascade,
	date date not null,
	slot text not null,
	line text,
	created_at timestamptz not null default now(),
	primary key (user_id, date, slot)
);
alter table public.coach_lines enable row level security;

-- You can read your own lines. Only the server function writes them.
create policy "read own coach lines" on public.coach_lines for select to authenticated using (user_id = auth.uid());
revoke all on public.coach_lines from anon, authenticated;
grant select on public.coach_lines to authenticated;
grant select, insert, delete on public.coach_lines to service_role;
grant select on public.weekly_targets to service_role;
