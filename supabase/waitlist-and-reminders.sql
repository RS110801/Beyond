-- =====================================================================
--  BEYOND – "אין לי אלרגיות", רשימת המתנה, תזכורת ואישור הגעה (שלב 3, חלק ב')
--
--  איך מריצים: Supabase → SQL Editor → New query → מדביקים את כל הקובץ → Run.
--  מותר להריץ שוב.
--  שימו לב: אם מריצים שוב את setup.sql, צריך להריץ אחריו גם את
--  host-manage.sql ואת הקובץ הזה.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1. "אין לי אלרגיות" – בחירה מפורשת (שונה מ"עוד לא מילאתי")
-- ---------------------------------------------------------------------
alter table public.profile_private add column if not exists no_allergies boolean not null default false;

-- ---------------------------------------------------------------------
-- 2. אישור הגעה והודעה על מקום שהתפנה
--    confirmed_at – מתי המשתתף/ת אישר/ה שמגיע/ה (ריק = עוד לא)
--    promoted_at  – נכנס/ה מרשימת ההמתנה (ריק = כבר ראה/תה את ההודעה)
-- ---------------------------------------------------------------------
alter table public.participants add column if not exists confirmed_at timestamptz;
alter table public.participants add column if not exists promoted_at timestamptz;

drop policy if exists "participants: confirm mine" on public.participants;
create policy "participants: confirm mine" on public.participants
  for update to authenticated
  using (profile_id = (select public.my_profile_id()))
  with check (profile_id = (select public.my_profile_id()));

-- משתתף/ת יכול/ה לעדכן רק את שני השדות האלה, ולא שום דבר אחר
revoke update on public.participants from authenticated;
grant update (confirmed_at, promoted_at) on public.participants to authenticated;

-- ---------------------------------------------------------------------
-- 3. רשימת המתנה
-- ---------------------------------------------------------------------
create table if not exists public.waitlist (
  experience_id      text not null references public.experiences (id) on delete cascade,
  profile_id         uuid not null references public.profiles (id) on delete cascade,
  plus_one           boolean not null default false,
  plus_one_relation  text check (char_length(plus_one_relation) <= 40),
  created_at         timestamptz not null default now(),
  primary key (experience_id, profile_id)
);
create index if not exists waitlist_order on public.waitlist (experience_id, created_at);

alter table public.waitlist enable row level security;

-- רואים רק את עצמי ברשימה. נכנסים רק בשם עצמי, רק אם מאומת/ת, לחוויה שפורסמה ועוד לא עברה,
-- ושאני לא כבר משתתף/ת בה או המארח/ת שלה
drop policy if exists "waitlist: read mine" on public.waitlist;
create policy "waitlist: read mine" on public.waitlist
  for select to authenticated using (profile_id = (select public.my_profile_id()));

drop policy if exists "waitlist: join" on public.waitlist;
create policy "waitlist: join" on public.waitlist
  for insert to authenticated
  with check (
    profile_id = (select public.my_profile_id())
    and public.is_verified()
    and exists (
      select 1 from public.experiences e
      where e.id = experience_id
        and e.status = 'published'
        and e.date >= current_date
        and e.host_id <> (select public.my_profile_id())
        and (not waitlist.plus_one or e.plus_one)
    )
    and not exists (
      select 1 from public.participants p
      where p.experience_id = waitlist.experience_id and p.profile_id = waitlist.profile_id
    )
  );

drop policy if exists "waitlist: leave" on public.waitlist;
create policy "waitlist: leave" on public.waitlist
  for delete to authenticated using (profile_id = (select public.my_profile_id()));

grant select, insert, delete on public.waitlist to authenticated;

-- כמה מחכים ברשימה, ומה המקום שלי בתור (לכל מי שמחובר/ת)
create or replace function public.waitlist_info(exp text)
returns table (waiting int, my_position int)
language sql stable security definer set search_path = '' as $$
  with q as (
    select profile_id, row_number() over (order by created_at) as pos
    from public.waitlist where experience_id = exp
  )
  select
    (select count(*)::int from q),
    (select pos::int from q where profile_id = (select id from public.profiles where user_id = auth.uid()))
$$;
revoke execute on function public.waitlist_info(text) from public, anon;
grant execute on function public.waitlist_info(text) to authenticated;

-- כשמישהו מבטל/ת: הראשונים ברשימה נכנסים אוטומטית, כל עוד יש מקום
create or replace function public.promote_from_waitlist() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  exp_id text := old.experience_id;
  cap int;
  st text;
  d date;
  taken int;
  w record;
begin
  select capacity, status, date into cap, st, d from public.experiences where id = exp_id;
  if cap is null or st <> 'published' or d < current_date then
    return null;
  end if;
  for w in
    select * from public.waitlist where experience_id = exp_id order by created_at
  loop
    select s.taken into taken from public.experience_stats s where s.experience_id = exp_id;
    if taken + 1 + (case when w.plus_one then 1 else 0 end) > cap then
      exit; -- אין מספיק מקום בשביל הראשון בתור – מחכים (לא מדלגים עליו)
    end if;
    insert into public.participants (experience_id, profile_id, plus_one, plus_one_relation, promoted_at)
    values (exp_id, w.profile_id, w.plus_one, w.plus_one_relation, now())
    on conflict do nothing;
    delete from public.waitlist where experience_id = exp_id and profile_id = w.profile_id;
  end loop;
  return null;
end;
$$;

drop trigger if exists promote_from_waitlist on public.participants;
create trigger promote_from_waitlist
after delete on public.participants
for each row execute function public.promote_from_waitlist();

-- מי שמצטרף/ת כרגיל יוצא/ת מרשימת ההמתנה של אותה חוויה
create or replace function public.leave_waitlist_on_join() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.waitlist where experience_id = new.experience_id and profile_id = new.profile_id;
  return new;
end;
$$;

drop trigger if exists leave_waitlist_on_join on public.participants;
create trigger leave_waitlist_on_join
after insert on public.participants
for each row execute function public.leave_waitlist_on_join();

revoke execute on function public.promote_from_waitlist(), public.leave_waitlist_on_join()
  from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. דף הניהול: כמה מחכים ברשימה, ומי אישר/ה הגעה
-- ---------------------------------------------------------------------
create or replace function public.host_attendance(exp text)
returns table (profile_id uuid, confirmed_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.profile_id, p.confirmed_at
  from public.participants p
  where p.experience_id = exp and public.is_host_of(exp)
$$;
revoke execute on function public.host_attendance(text) from public, anon;
grant execute on function public.host_attendance(text) to authenticated;

commit;
