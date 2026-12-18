-- Emoji likes on chat messages too (Kim, 19 Dec 2026). target_id is the
-- message's id; owner_id is the message's writer (or the person liking it,
-- for one of Chet's messages), so only the group can see or give them.
alter table public.reactions drop constraint if exists reactions_target_kind_check;
alter table public.reactions add constraint reactions_target_kind_check
	check (target_kind in ('activity', 'checkin', 'fit', 'comment', 'message'));
