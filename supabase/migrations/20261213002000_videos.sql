-- Short videos on sessions, fit checks and chat (Kim's decision, 14 Dec 2026).
-- Kept inside Supabase's free tier: clips up to 30 seconds and 50 MB, stored
-- privately for 60 days, then deleted by the reminder job. The still frame
-- (made on the phone) lives in photo_path as before, so a post keeps its
-- picture after the video goes.

alter table public.activities add column if not exists video_path text;
alter table public.fit_checks add column if not exists video_path text;
alter table public.messages add column if not exists video_path text;

-- Private, in <user id>/..., seen by groupmates. Same rules as log photos.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videos', 'videos', false, 52428800, array['video/mp4', 'video/quicktime', 'video/webm', 'video/x-m4v'])
on conflict (id) do nothing;

create policy "groupmates see videos" on storage.objects
	for select to authenticated
	using (bucket_id = 'videos' and public.shares_group_with(((storage.foldername(name))[1])::uuid));
create policy "upload own videos" on storage.objects
	for insert to authenticated
	with check (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete own videos" on storage.objects
	for delete to authenticated
	using (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);

-- How much storage the whole app is using, in bytes. A number only, nothing
-- about anyone. The phone checks it before a video upload: past 80% of the
-- free 1 GB, videos pause and photos carry on.
create or replace function public.storage_used_bytes()
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
	select coalesce(sum((metadata->>'size')::bigint), 0)::bigint from storage.objects;
$$;
revoke all on function public.storage_used_bytes() from public, anon;
grant execute on function public.storage_used_bytes() to authenticated;

-- Videos older than a number of days, for the reminder job to delete.
create or replace function public.old_videos(days int)
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
	select name from storage.objects
	where bucket_id = 'videos' and created_at < now() - make_interval(days => days)
	limit 200;
$$;
revoke all on function public.old_videos(int) from public, anon, authenticated;
grant execute on function public.old_videos(int) to service_role;
