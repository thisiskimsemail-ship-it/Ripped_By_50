-- Coach Chet commenting on posts in the Feed. Like his chat messages, his
-- comments have no person behind them: user_id is empty and `coach` is true.
-- Only the server can comment as him. A member's own comment must carry
-- their own id (the insert policy), and a row can't be both (the check).
alter table public.comments alter column user_id drop not null;
alter table public.comments add column coach boolean not null default false;
alter table public.comments add constraint comments_coach_or_person check (coach = (user_id is null));
grant select, insert on public.comments to service_role;
grant select on public.fit_checks, public.activities to service_role;
