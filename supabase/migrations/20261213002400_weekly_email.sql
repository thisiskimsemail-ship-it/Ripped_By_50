-- Coach Chet's weekly email (Kim, 19 Dec 2026). On for everyone; each person
-- can turn theirs off on the Me page.
alter table public.profiles add column if not exists weekly_email boolean not null default true;
