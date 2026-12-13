-- Table access for signed-in people.
-- Newer Supabase projects no longer give the app's roles access to new tables
-- automatically. Without these grants every read and save is refused, even
-- where a privacy rule would allow it.
-- Each grant matches the privacy rules (policies) on that table, so the rules
-- still decide which rows a person can touch. Signed-out visitors get nothing.
-- preset_photos gets no grant: it is read only through my_preset_photo().

grant select, update on public.profiles to authenticated;
grant select, update on public.groups to authenticated;
grant select, delete on public.group_members to authenticated;
grant select, insert, update on public.seasons to authenticated;
grant select, insert, update on public.weekly_targets to authenticated;
