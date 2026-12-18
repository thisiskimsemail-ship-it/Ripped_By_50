-- The group's rooster (Kim, 19 Dec 2026): a ninth reaction for posts,
-- comments and chat messages. Shown as Kim's rooster picture in the app.
alter table public.reactions drop constraint if exists reactions_kind_check;
alter table public.reactions add constraint reactions_kind_check
	check (kind in ('fire', 'strong', 'clap', 'hands', 'laugh', 'heart', 'star', 'unicorn', 'rooster'));
