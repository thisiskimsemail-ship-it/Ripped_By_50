-- Stage 1, step 3: people, groups, invites, seasons and weekly targets.
--
-- Privacy model (CLAUDE.md "Rules that must not be broken"):
-- every table has row-level security on, and the rules only let you see rows
-- belonging to you or to people who share a group with you. There are no
-- public profiles and no way to browse other groups.

-- ---------------------------------------------------------------------------
-- Profiles: one per signed-in person
-- ---------------------------------------------------------------------------

create type public.roast_level as enum ('off', 'mild', 'spicy');

create table public.profiles (
	id uuid primary key references auth.users (id) on delete cascade,
	display_name text not null default '' check (char_length(display_name) <= 40),
	photo_path text,
	time_zone text not null default 'Australia/Melbourne',
	roast_level public.roast_level not null default 'mild',
	passes_per_week smallint not null default 1 check (passes_per_week between 0 and 2),
	quiet_start time not null default '21:00',
	quiet_end time not null default '07:00',
	muted boolean not null default false,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

-- Make a profile automatically when someone signs in for the first time.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	insert into public.profiles (id) values (new.id);
	return new;
end;
$$;

create trigger on_auth_user_created
	after insert on auth.users
	for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Groups and members
-- ---------------------------------------------------------------------------

create table public.groups (
	id uuid primary key default gen_random_uuid(),
	name text not null check (char_length(name) between 1 and 40),
	-- 8 characters, no look-alikes (0/O, 1/I/L), easy to read out or type.
	invite_code text not null unique default translate(
		upper(substr(encode(extensions.gen_random_bytes(12), 'base64'), 1, 8)), '+/=0O1IL', 'XYZWQKMN'
	),
	created_by uuid not null references public.profiles (id),
	-- Optional banner photo, in the private group-media bucket.
	banner_path text,
	created_at timestamptz not null default now()
);

create table public.group_members (
	group_id uuid not null references public.groups (id) on delete cascade,
	user_id uuid not null references public.profiles (id) on delete cascade,
	role text not null default 'member' check (role in ('owner', 'member')),
	joined_at timestamptz not null default now(),
	primary key (group_id, user_id)
);

create index group_members_user_idx on public.group_members (user_id);

-- Helpers used by the privacy rules. "security definer" lets them read the
-- membership table without tripping over its own rules.
create function public.is_group_member(gid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select exists (
		select 1 from public.group_members
		where group_id = gid and user_id = auth.uid()
	);
$$;

create function public.shares_group_with(other uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select other = auth.uid() or exists (
		select 1
		from public.group_members mine
		join public.group_members theirs on theirs.group_id = mine.group_id
		where mine.user_id = auth.uid() and theirs.user_id = other
	);
$$;

-- ---------------------------------------------------------------------------
-- Seasons and weekly targets
-- ---------------------------------------------------------------------------

create table public.seasons (
	id uuid primary key default gen_random_uuid(),
	group_id uuid not null references public.groups (id) on delete cascade,
	name text not null check (char_length(name) between 1 and 40),
	start_date date not null,
	end_date date not null,
	team_goal_days integer not null default 150 check (team_goal_days > 0),
	created_at timestamptz not null default now(),
	check (end_date > start_date)
);

create index seasons_group_idx on public.seasons (group_id, start_date);

-- One row per person per week they set or changed targets. The targets in
-- force for a week are the latest row whose week_start is on or before it,
-- so a change made mid-week applies from the following Monday.
create table public.weekly_targets (
	user_id uuid not null references public.profiles (id) on delete cascade,
	week_start date not null check (extract(isodow from week_start) = 1),
	active_days smallint not null default 5 check (active_days between 0 and 7),
	long_sessions smallint not null default 2 check (long_sessions between 0 and 14),
	whole_food_days smallint not null default 4 check (whole_food_days between 0 and 7),
	updated_at timestamptz not null default now(),
	primary key (user_id, week_start)
);

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.seasons enable row level security;
alter table public.weekly_targets enable row level security;

-- Profiles: you, and people in your groups.
create policy "see own and groupmates' profiles" on public.profiles
	for select to authenticated using (public.shares_group_with(id));
create policy "edit own profile" on public.profiles
	for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Groups: only members can see a group. Creating and joining go through the
-- functions below so the invite code can't be used to browse.
create policy "members see their groups" on public.groups
	for select to authenticated using (public.is_group_member(id));
create policy "owners rename their groups" on public.groups
	for update to authenticated
	using (exists (select 1 from public.group_members m
		where m.group_id = groups.id and m.user_id = auth.uid() and m.role = 'owner'));

create policy "members see who's in their groups" on public.group_members
	for select to authenticated using (public.is_group_member(group_id));
create policy "leave a group" on public.group_members
	for delete to authenticated using (user_id = auth.uid());

-- Seasons: any member can see and set them (it's a group of friends).
create policy "members see seasons" on public.seasons
	for select to authenticated using (public.is_group_member(group_id));
create policy "members add seasons" on public.seasons
	for insert to authenticated with check (public.is_group_member(group_id));
create policy "members edit seasons" on public.seasons
	for update to authenticated using (public.is_group_member(group_id));

-- Targets: visible to groupmates, set only by yourself.
create policy "see own and groupmates' targets" on public.weekly_targets
	for select to authenticated using (public.shares_group_with(user_id));
create policy "set own targets" on public.weekly_targets
	for insert to authenticated with check (user_id = auth.uid());
create policy "change own targets" on public.weekly_targets
	for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Creating and joining groups
-- ---------------------------------------------------------------------------

create function public.create_group(group_name text)
returns public.groups
language plpgsql
security definer
set search_path = ''
as $$
declare
	g public.groups;
begin
	if auth.uid() is null then raise exception 'Not signed in'; end if;
	insert into public.groups (name, created_by) values (trim(group_name), auth.uid()) returning * into g;
	insert into public.group_members (group_id, user_id, role) values (g.id, auth.uid(), 'owner');
	return g;
end;
$$;

-- What the join screen shows before you accept: the group's name and who's in it.
create function public.preview_invite(code text)
returns table (group_name text, member_names text[])
language sql
stable
security definer
set search_path = ''
as $$
	select g.name, array_agg(p.display_name order by m.joined_at)
	from public.groups g
	join public.group_members m on m.group_id = g.id
	join public.profiles p on p.id = m.user_id
	where g.invite_code = upper(trim(code)) and auth.uid() is not null
	group by g.id, g.name;
$$;

create function public.join_group(code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
	gid uuid;
begin
	if auth.uid() is null then raise exception 'Not signed in'; end if;
	select id into gid from public.groups where invite_code = upper(trim(code));
	if gid is null then raise exception 'Invite code not found'; end if;
	insert into public.group_members (group_id, user_id) values (gid, auth.uid())
		on conflict do nothing;
	return gid;
end;
$$;

-- A fresh code stops an old link working (owners only).
create function public.reset_invite_code(gid uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
	code text;
begin
	if not exists (select 1 from public.group_members
		where group_id = gid and user_id = auth.uid() and role = 'owner') then
		raise exception 'Only the group owner can reset the invite';
	end if;
	update public.groups
		set invite_code = translate(upper(substr(encode(extensions.gen_random_bytes(12), 'base64'), 1, 8)), '+/=0O1IL', 'XYZWQKMN')
		where id = gid
		returning invite_code into code;
	return code;
end;
$$;

revoke execute on function public.create_group(text) from anon, public;
revoke execute on function public.preview_invite(text) from anon, public;
revoke execute on function public.join_group(text) from anon, public;
revoke execute on function public.reset_invite_code(uuid) from anon, public;
grant execute on function public.create_group(text) to authenticated;
grant execute on function public.preview_invite(text) to authenticated;
grant execute on function public.join_group(text) to authenticated;
grant execute on function public.reset_invite_code(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Profile photos: private bucket, files stored under <user id>/...
-- Only you and your groupmates can read them; only you can write yours.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

create policy "groupmates see avatars" on storage.objects
	for select to authenticated
	using (bucket_id = 'avatars' and public.shares_group_with(((storage.foldername(name))[1])::uuid));
create policy "upload own avatar" on storage.objects
	for insert to authenticated
	with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "replace own avatar" on storage.objects
	for update to authenticated
	using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete own avatar" on storage.objects
	for delete to authenticated
	using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------------
-- Group photos (the banner, and later feed photos): private bucket, files
-- stored under <group id>/... Only members of that group can see or add them.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('group-media', 'group-media', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

create policy "members see group media" on storage.objects
	for select to authenticated
	using (bucket_id = 'group-media' and public.is_group_member(((storage.foldername(name))[1])::uuid));
create policy "members add group media" on storage.objects
	for insert to authenticated
	with check (bucket_id = 'group-media' and public.is_group_member(((storage.foldername(name))[1])::uuid));
create policy "members replace group media" on storage.objects
	for update to authenticated
	using (bucket_id = 'group-media' and public.is_group_member(((storage.foldername(name))[1])::uuid));
