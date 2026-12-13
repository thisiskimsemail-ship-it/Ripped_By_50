-- Tough week switch. While it's on (up to and including this date, in the
-- person's own time zone) Coach Chet goes easy: no roasting, softer
-- reminders, no confetti. It turns itself off after seven days.
alter table public.profiles add column tough_week_until date;
