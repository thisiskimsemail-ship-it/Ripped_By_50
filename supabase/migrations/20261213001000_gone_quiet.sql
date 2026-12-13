-- "Gone quiet for two days" messages. The reminder job needs to know when
-- each group's season runs, so it never counts days before the season starts.
grant select on public.seasons to service_role;
