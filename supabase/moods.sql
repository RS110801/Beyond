-- BEYOND: "בדרך כלל בא לי" – בחירה מרובה.
-- מוסיף לפרופיל עמודה moods (רשימה), וממלא אותה מהבחירה הקודמת (mood).
-- להריץ פעם אחת ב-SQL Editor. אפשר להריץ שוב בלי בעיה.

alter table public.profiles add column if not exists moods text[] not null default '{}';
alter table public.profiles drop constraint if exists profiles_moods_check;
alter table public.profiles add constraint profiles_moods_check
  check (moods <@ array['live', 'understand', 'talk']::text[]);

update public.profiles set moods = array[mood] where cardinality(moods) = 0 and mood is not null;
