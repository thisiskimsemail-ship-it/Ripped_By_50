-- Each person can tell Coach Chet their dog's name, so he can mention the
-- dog now and then (mostly on walks). Optional. A nickname can follow a
-- comma: "Nutmeg, Nutty".
alter table public.profiles add column dog_name text check (dog_name is null or char_length(dog_name) <= 40);
