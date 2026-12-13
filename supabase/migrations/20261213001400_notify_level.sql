-- How much each person wants to hear about. 'all' is everything.
-- 'important' drops "a friend logged" and reactions. 'reminders' keeps only
-- Coach Chet's own messages to you (reminders, the quest, the recap).
alter table public.profiles add column notify_level text not null default 'all' check (notify_level in ('all', 'important', 'reminders'));
