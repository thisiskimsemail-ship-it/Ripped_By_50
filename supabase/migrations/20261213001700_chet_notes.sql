-- "From Chet": a private list of what Coach Chet has told each person, so a
-- message isn't lost when a notification is swiped away, held back by quiet
-- hours, or never arrives. Only the server writes them. A person can read
-- their own and mark them read, nothing else. Nobody sees anyone else's.
create table public.chet_notes (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null references public.profiles (id) on delete cascade,
	title text not null check (char_length(title) between 1 and 120),
	body text not null check (char_length(body) between 1 and 500),
	-- Where tapping it goes: a path inside the app.
	url text not null default '/' check (url like '/%' and char_length(url) <= 300),
	created_at timestamptz not null default now(),
	read_at timestamptz
);
create index chet_notes_user on public.chet_notes (user_id, created_at desc);

alter table public.chet_notes enable row level security;
create policy "see own notes from Chet" on public.chet_notes
	for select to authenticated using (user_id = auth.uid());
create policy "mark own notes read" on public.chet_notes
	for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

revoke all on public.chet_notes from anon, authenticated;
grant select on public.chet_notes to authenticated;
grant update (read_at) on public.chet_notes to authenticated;
grant select, insert, delete on public.chet_notes to service_role;
