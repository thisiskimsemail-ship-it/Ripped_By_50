-- Logging: sessions, daily check-ins and rest days, plus their photos.
-- Everyone in your group can see your logs. Only you can add or change yours,
-- and only for today or the two days before (in your own time zone).
-- Row ids are made on the phone, so a log saved offline and sent twice is
-- still only one log.

-- Today, in the signed-in person's own time zone.
create or replace function public.my_today()
returns date
language sql
stable
security definer
set search_path = ''
as $$
	select (now() at time zone coalesce(
		(select p.time_zone from public.profiles p where p.id = auth.uid()),
		'Australia/Melbourne'))::date;
$$;
revoke execute on function public.my_today() from public, anon;
grant execute on function public.my_today() to authenticated;

-- True when a date is inside the logging window: today or the 2 days before.
create or replace function public.in_log_window(d date)
returns boolean
language sql
stable
set search_path = ''
as $$
	select d between public.my_today() - 2 and public.my_today();
$$;
revoke execute on function public.in_log_window(date) from public, anon;
grant execute on function public.in_log_window(date) to authenticated;

create table public.activities (
	id uuid primary key,
	user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
	date date not null,
	type text not null check (type in ('walk', 'run', 'yoga', 'weights', 'swim', 'bike', 'other')),
	minutes integer not null check (minutes between 1 and 600),
	distance_km numeric(6, 2) check (distance_km is null or distance_km between 0 and 500),
	source text not null default 'manual' check (source in ('manual', 'health')),
	health_id text,
	note text check (note is null or char_length(note) <= 280),
	photo_path text,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	unique (user_id, health_id)
);
create index activities_user_date on public.activities (user_id, date);

create table public.check_ins (
	user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
	date date not null,
	energy smallint check (energy between 1 and 5),
	whole_foods text check (whole_foods in ('yes', 'partly', 'no')),
	photo_path text,
	updated_at timestamptz not null default now(),
	primary key (user_id, date)
);

create table public.rest_days (
	user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
	date date not null,
	created_at timestamptz not null default now(),
	primary key (user_id, date)
);

alter table public.activities enable row level security;
alter table public.check_ins enable row level security;
alter table public.rest_days enable row level security;

create policy "see own and groupmates' sessions" on public.activities
	for select to authenticated using (public.shares_group_with(user_id));
create policy "log own sessions in the window" on public.activities
	for insert to authenticated
	with check (user_id = auth.uid() and public.in_log_window(date));
create policy "edit own sessions in the window" on public.activities
	for update to authenticated
	using (user_id = auth.uid() and public.in_log_window(date))
	with check (user_id = auth.uid() and public.in_log_window(date));
create policy "delete own sessions in the window" on public.activities
	for delete to authenticated using (user_id = auth.uid() and public.in_log_window(date));

create policy "see own and groupmates' check-ins" on public.check_ins
	for select to authenticated using (public.shares_group_with(user_id));
create policy "check in for yourself in the window" on public.check_ins
	for insert to authenticated
	with check (user_id = auth.uid() and public.in_log_window(date));
create policy "change own check-ins in the window" on public.check_ins
	for update to authenticated
	using (user_id = auth.uid() and public.in_log_window(date))
	with check (user_id = auth.uid() and public.in_log_window(date));

create policy "see own and groupmates' rest days" on public.rest_days
	for select to authenticated using (public.shares_group_with(user_id));
create policy "take own rest days in the window" on public.rest_days
	for insert to authenticated
	with check (user_id = auth.uid() and public.in_log_window(date));
create policy "undo own rest days in the window" on public.rest_days
	for delete to authenticated using (user_id = auth.uid() and public.in_log_window(date));

grant select, insert, update, delete on public.activities to authenticated;
grant select, insert, update on public.check_ins to authenticated;
grant select, insert, delete on public.rest_days to authenticated;

-- Session and meal photos: private, in <user id>/..., seen by groupmates.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('log-photos', 'log-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

create policy "groupmates see log photos" on storage.objects
	for select to authenticated
	using (bucket_id = 'log-photos' and public.shares_group_with(((storage.foldername(name))[1])::uuid));
create policy "upload own log photos" on storage.objects
	for insert to authenticated
	with check (bucket_id = 'log-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "replace own log photos" on storage.objects
	for update to authenticated
	using (bucket_id = 'log-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete own log photos" on storage.objects
	for delete to authenticated
	using (bucket_id = 'log-photos' and (storage.foldername(name))[1] = auth.uid()::text);
