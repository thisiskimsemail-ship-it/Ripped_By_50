-- The feed: fit checks, reactions and comments.
-- Everything is visible only to people who share a group with the person
-- whose post it is. You can only add or remove your own.
-- A post is a session ('activity'), a check-in ('checkin') or a fit check
-- ('fit'). owner_id is the person whose post it is.

create table public.fit_checks (
	id uuid primary key,
	user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
	photo_path text not null,
	caption text check (caption is null or char_length(caption) <= 280),
	created_at timestamptz not null default now()
);
create index fit_checks_user on public.fit_checks (user_id, created_at desc);

create table public.reactions (
	target_kind text not null check (target_kind in ('activity', 'checkin', 'fit')),
	target_id text not null check (char_length(target_id) <= 80),
	owner_id uuid not null references public.profiles (id) on delete cascade,
	user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
	kind text not null check (kind in ('fire', 'strong', 'clap', 'laugh')),
	created_at timestamptz not null default now(),
	primary key (target_kind, target_id, user_id, kind)
);

create table public.comments (
	id uuid primary key default gen_random_uuid(),
	target_kind text not null check (target_kind in ('activity', 'checkin', 'fit')),
	target_id text not null check (char_length(target_id) <= 80),
	owner_id uuid not null references public.profiles (id) on delete cascade,
	user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
	body text not null check (char_length(body) between 1 and 500),
	created_at timestamptz not null default now()
);
create index comments_target on public.comments (target_kind, target_id, created_at);

alter table public.fit_checks enable row level security;
alter table public.reactions enable row level security;
alter table public.comments enable row level security;

create policy "see own and groupmates' fit checks" on public.fit_checks
	for select to authenticated using (public.shares_group_with(user_id));
create policy "post own fit checks" on public.fit_checks
	for insert to authenticated with check (user_id = auth.uid());
create policy "delete own fit checks" on public.fit_checks
	for delete to authenticated using (user_id = auth.uid());

create policy "see reactions on group posts" on public.reactions
	for select to authenticated using (public.shares_group_with(owner_id));
create policy "react to group posts" on public.reactions
	for insert to authenticated
	with check (user_id = auth.uid() and public.shares_group_with(owner_id));
create policy "remove own reactions" on public.reactions
	for delete to authenticated using (user_id = auth.uid());

create policy "see comments on group posts" on public.comments
	for select to authenticated using (public.shares_group_with(owner_id));
create policy "comment on group posts" on public.comments
	for insert to authenticated
	with check (user_id = auth.uid() and public.shares_group_with(owner_id));
create policy "delete own comments" on public.comments
	for delete to authenticated using (user_id = auth.uid());

grant select, insert, delete on public.fit_checks to authenticated;
grant select, insert, delete on public.reactions to authenticated;
grant select, insert, delete on public.comments to authenticated;

-- Live updates: tell signed-in phones when these tables change. The privacy
-- rules above still decide who hears about which rows.
do $$
declare t text;
begin
	if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
		foreach t in array array['activities', 'check_ins', 'rest_days', 'fit_checks', 'reactions', 'comments'] loop
			if not exists (select 1 from pg_publication_tables
				where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
				execute format('alter publication supabase_realtime add table public.%I', t);
			end if;
		end loop;
	end if;
end $$;

-- When a post is deleted, its reactions and comments go with it.
create or replace function public.clean_up_post()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	delete from public.reactions where target_kind = tg_argv[0] and target_id = old.id::text;
	delete from public.comments where target_kind = tg_argv[0] and target_id = old.id::text;
	return old;
end $$;
revoke execute on function public.clean_up_post() from public, anon, authenticated;

drop trigger if exists clean_up_activity on public.activities;
create trigger clean_up_activity after delete on public.activities
	for each row execute function public.clean_up_post('activity');
drop trigger if exists clean_up_fit on public.fit_checks;
create trigger clean_up_fit after delete on public.fit_checks
	for each row execute function public.clean_up_post('fit');
