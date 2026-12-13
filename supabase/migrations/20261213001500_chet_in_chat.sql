-- Coach Chet in the group chat. His messages have no person behind them:
-- user_id is empty and `coach` is true. Only the server can post as him.
-- Members can't: their own posts must carry their own id (the insert policy),
-- and a row can't be both a person's and the coach's (the check below).
alter table public.messages alter column user_id drop not null;
alter table public.messages add column coach boolean not null default false;
alter table public.messages add constraint messages_coach_or_person check (coach = (user_id is null));
grant insert on public.messages to service_role;
