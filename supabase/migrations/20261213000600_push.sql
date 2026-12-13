-- Notifications.
-- push_subscriptions: one row per phone or browser that has notifications on.
-- Only its owner can see or change it. The sending function (which runs on
-- Supabase with the service role) reads it to deliver a push.
-- notifications_sent: a list of what has been sent, so nothing is sent twice.
-- Nobody but the sending function can touch it.

create table public.push_subscriptions (
	endpoint text primary key check (endpoint like 'https://%'),
	user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
	p256dh text not null,
	auth text not null,
	created_at timestamptz not null default now()
);
create index push_subscriptions_user on public.push_subscriptions (user_id);

create table public.notifications_sent (
	key text primary key,
	sent_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;
alter table public.notifications_sent enable row level security;

create policy "see own phones" on public.push_subscriptions
	for select to authenticated using (user_id = auth.uid());
create policy "register own phone" on public.push_subscriptions
	for insert to authenticated with check (user_id = auth.uid());
create policy "update own phone" on public.push_subscriptions
	for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "remove own phone" on public.push_subscriptions
	for delete to authenticated using (user_id = auth.uid());

grant select, insert, update, delete on public.push_subscriptions to authenticated;

-- What the sending function needs. It checks who is allowed to hear about
-- what itself (see supabase/functions/notify).
grant select on public.profiles, public.group_members, public.activities,
	public.reactions, public.comments to service_role;
grant select, delete on public.push_subscriptions to service_role;
grant select, insert on public.notifications_sent to service_role;
