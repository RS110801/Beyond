-- =====================================================================
--  BEYOND – דף הניהול ואישור הגעה (שלב 3, חלק ב')
--
--  איך מריצים: Supabase → SQL Editor → New query → מדביקים את כל הקובץ → Run.
--  מותר להריץ שוב.
--  שימו לב: אם מריצים שוב את setup.sql, צריך להריץ אחריו גם את הקובץ הזה.
-- =====================================================================

-- 1. מי שהצטרף/ה לחוויה רואה אותה גם אם היא בוטלה (כדי לדעת שהיא בוטלה)
drop policy if exists "experiences: read published or mine" on public.experiences;
create policy "experiences: read published or mine" on public.experiences
  for select using (
    status = 'published'
    or host_id = (select public.my_profile_id())
    or exists (
      select 1 from public.participants p
      where p.experience_id = experiences.id
        and p.profile_id = (select public.my_profile_id())
    )
  );

-- 2. אישור הגעה: מתי המשתתף/ת אישר/ה שמגיע/ה (ריק = עוד לא אישר/ה)
alter table public.participants add column if not exists confirmed_at timestamptz;

-- משתתף/ת יכול/ה לעדכן רק את אישור ההגעה של עצמו/ה – לא שום שדה אחר
drop policy if exists "participants: confirm mine" on public.participants;
create policy "participants: confirm mine" on public.participants
  for update to authenticated
  using (profile_id = (select public.my_profile_id()))
  with check (profile_id = (select public.my_profile_id()));

revoke update on public.participants from authenticated;
grant update (confirmed_at) on public.participants to authenticated;
