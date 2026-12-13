-- Apple Health import.
-- Each person can make one private key for their Apple Shortcut. The key is
-- shown once, when it's made. Only a scrambled copy (a hash) is stored, so
-- the key can't be read back out of the database. Making a new key replaces
-- the old one, which stops working straight away.

create table public.health_links (
	user_id uuid primary key references public.profiles (id) on delete cascade,
	token_hash text not null unique,
	created_at timestamptz not null default now(),
	last_used_at timestamptz
);

alter table public.health_links enable row level security;

create policy "see own health link" on public.health_links
	for select to authenticated using (user_id = auth.uid());
create policy "turn off own health link" on public.health_links
	for delete to authenticated using (user_id = auth.uid());

-- People can see when their link was made and last used, never the hash.
grant select (user_id, created_at, last_used_at) on public.health_links to authenticated;
grant delete on public.health_links to authenticated;

-- Make (or replace) the caller's key. Returns the key itself, once.
create or replace function public.create_health_link()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
	token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
	if auth.uid() is null then
		raise exception 'Not signed in';
	end if;
	insert into public.health_links (user_id, token_hash)
	values (auth.uid(), encode(sha256(token::bytea), 'hex'))
	on conflict (user_id) do update
		set token_hash = excluded.token_hash, created_at = now(), last_used_at = null;
	return token;
end $$;
revoke execute on function public.create_health_link() from public, anon;
grant execute on function public.create_health_link() to authenticated;

-- What the receiving function needs (it runs with the service role).
grant select, update on public.health_links to service_role;
grant insert on public.activities to service_role;
