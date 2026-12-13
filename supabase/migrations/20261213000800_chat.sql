-- Group chat. One running conversation per group.
-- Only members of the group can read or post. You can delete your own
-- messages. chat_reads remembers when each person last opened the chat, for
-- the unread dot and so a burst of messages only buzzes a phone once.

create table public.messages (
	id uuid primary key,
	group_id uuid not null references public.groups (id) on delete cascade,
	user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
	body text check (body is null or char_length(body) between 1 and 1000),
	photo_path text,
	created_at timestamptz not null default now(),
	check (body is not null or photo_path is not null)
);
create index messages_group on public.messages (group_id, created_at desc);

create table public.chat_reads (
	user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
	group_id uuid not null references public.groups (id) on delete cascade,
	last_read_at timestamptz not null default now(),
	primary key (user_id, group_id)
);

alter table public.messages enable row level security;
alter table public.chat_reads enable row level security;

create policy "members read their group's chat" on public.messages
	for select to authenticated using (public.is_group_member(group_id));
create policy "members post to their group's chat" on public.messages
	for insert to authenticated
	with check (user_id = auth.uid() and public.is_group_member(group_id));
create policy "delete own messages" on public.messages
	for delete to authenticated using (user_id = auth.uid());

create policy "see own read marker" on public.chat_reads
	for select to authenticated using (user_id = auth.uid());
create policy "set own read marker" on public.chat_reads
	for insert to authenticated
	with check (user_id = auth.uid() and public.is_group_member(group_id));
create policy "move own read marker" on public.chat_reads
	for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, delete on public.messages to authenticated;
grant select, insert, update on public.chat_reads to authenticated;

-- What the sending function needs.
grant select on public.messages, public.chat_reads to service_role;

-- Live updates for new and deleted messages.
do $$
begin
	if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
		and not exists (select 1 from pg_publication_tables
			where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages') then
		alter publication supabase_realtime add table public.messages;
	end if;
end $$;
