-- Evening reminders from the coach.
-- Each person can turn them off or change the two times (their own time zone).
alter table public.profiles
	add column nudges_on boolean not null default true,
	add column nudge_first time not null default '18:00',
	add column nudge_second time not null default '20:00';

-- The sending function needs to see rest days too.
grant select on public.rest_days to service_role;

-- The scheduled job proves itself to the `remind` function with this key.
-- It is made here, inside the database, and never leaves it: nobody signed
-- in to the app can read it.
create table public.cron_keys (
	name text primary key,
	secret text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
);
alter table public.cron_keys enable row level security;
revoke all on public.cron_keys from anon, authenticated;
grant select on public.cron_keys to service_role;
insert into public.cron_keys (name) values ('remind') on conflict do nothing;

-- Every 15 minutes, ask the `remind` function to check who is due.
-- (Skipped where the scheduler isn't available, e.g. the test database.)
do $$
begin
	if exists (select 1 from pg_available_extensions where name = 'pg_cron')
		and exists (select 1 from pg_available_extensions where name = 'pg_net') then
		create extension if not exists pg_cron with schema pg_catalog;
		create extension if not exists pg_net with schema extensions;
		perform cron.unschedule(jobid) from cron.job where jobname = 'remind-nudges';
		perform cron.schedule(
			'remind-nudges',
			'*/15 * * * *',
			$job$
			select net.http_post(
				url := 'https://lwpghlojlcuyykjjrnsk.supabase.co/functions/v1/remind',
				headers := '{"Content-Type": "application/json"}'::jsonb,
				body := jsonb_build_object('key', (select secret from public.cron_keys where name = 'remind'))
			);
			$job$
		);
	end if;
end $$;
