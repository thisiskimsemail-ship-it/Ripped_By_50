-- Preset photos.
-- The owner can load photos before people first sign in:
--   'avatar' - a person's profile photo, shown on their first Welcome screen
--   'banner' - the group banner, added when that person creates their group
-- The app finds them by sign-in email and saves its own copy in the normal
-- place (avatars/<uid>/ or group-media/<group>/). Each person can see only
-- their own presets.

create table public.preset_photos (
	email text not null check (email = lower(email)),
	kind text not null check (kind in ('avatar', 'banner')),
	path text not null unique,
	created_at timestamptz not null default now(),
	primary key (email, kind)
);

-- Privacy rules on, with no policies: nobody reads this table directly.
-- The function below hands each person only their own rows.
alter table public.preset_photos enable row level security;

create or replace function public.my_preset_photo(photo_kind text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
	select p.path
	from public.preset_photos p
	where p.email = lower(auth.jwt() ->> 'email')
	  and p.kind = photo_kind;
$$;

create or replace function public.is_my_preset(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select exists (
		select 1 from public.preset_photos p
		where p.email = lower(auth.jwt() ->> 'email')
		  and p.path = object_name
	);
$$;

revoke execute on function public.my_preset_photo(text) from public, anon;
revoke execute on function public.is_my_preset(text) from public, anon;
grant execute on function public.my_preset_photo(text) to authenticated;
grant execute on function public.is_my_preset(text) to authenticated;

-- A private bucket. Signed-in people can read only files listed for their own
-- email. Uploads happen in the Supabase dashboard, not from the app.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('presets', 'presets', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "people see their own preset photos" on storage.objects
	for select to authenticated
	using (bucket_id = 'presets' and public.is_my_preset(name));
