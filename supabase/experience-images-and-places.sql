-- =====================================================================
--  BEYOND – תמונות לחוויות + הצעת מקומות חדשים (שלב 3, חלק ב')
--
--  איך מריצים: Supabase → SQL Editor → New query → מדביקים את כל הקובץ → Run.
--  מותר להריץ שוב.
--  שימו לב: אם מריצים שוב את setup.sql (שבונה הכל מחדש), צריך להריץ אחריו
--  גם את הקובץ הזה ואת verification-documents.sql.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. תיקייה ציבורית לתמונות של חוויות
--    כולם יכולים לראות את התמונות (הן מופיעות באתר).
--    רק תמונות (JPG, PNG, WEBP), עד 5MB.
--    כל משתמש/ת מעלה רק לתיקייה של עצמו/ה, ואי אפשר למחוק או להחליף תמונות של אחרים.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'experience-images',
  'experience-images',
  true,
  5242880, -- 5MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "experience images: upload own" on storage.objects;
create policy "experience images: upload own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'experience-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- ---------------------------------------------------------------------
-- 2. הצעת מקום חדש
--    מארח/ת מאומת/ת יכול/ה להציע מקום. הוא נשמר במצב pending (מחכה לבדיקה),
--    והחוויה יכולה להשתמש בו מיד. הצוות בודק ומשנה ל-verified (או rejected).
-- ---------------------------------------------------------------------
alter table public.places add column if not exists status text not null default 'verified';
alter table public.places drop constraint if exists places_status_check;
alter table public.places add constraint places_status_check
  check (status in ('verified', 'pending', 'rejected'));
alter table public.places add column if not exists suggested_by uuid
  references public.profiles (id) on delete set null;
alter table public.places add column if not exists created_at timestamptz not null default now();

drop policy if exists "places: verified users suggest" on public.places;
create policy "places: verified users suggest" on public.places
  for insert to authenticated
  with check (
    status = 'pending'
    and suggested_by = (select public.my_profile_id())
    and public.is_verified()
  );

grant insert on public.places to authenticated;
