-- Emoji likes on comments (Kim, 19 Dec 2026: "the emojis are meant for liking
-- other comments"). A like on a comment is a reaction whose target is the
-- comment's id. owner_id is the owner of the post the comment sits under, so
-- the existing privacy rules (groupmates of that person only) apply unchanged.
alter table public.reactions drop constraint if exists reactions_target_kind_check;
alter table public.reactions add constraint reactions_target_kind_check
	check (target_kind in ('activity', 'checkin', 'fit', 'comment'));

-- All eight emoji are reactions now, on posts and comments (Kim, 19 Dec 2026).
alter table public.reactions drop constraint if exists reactions_kind_check;
alter table public.reactions add constraint reactions_kind_check
	check (kind in ('fire', 'strong', 'clap', 'hands', 'laugh', 'heart', 'star', 'unicorn'));
