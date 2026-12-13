-- Rowing joins the kinds of session you can log.
alter table public.activities drop constraint if exists activities_type_check;
alter table public.activities add constraint activities_type_check
	check (type in ('walk', 'run', 'yoga', 'weights', 'swim', 'bike', 'row', 'other'));
