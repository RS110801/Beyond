-- BEYOND: פלוס אחד לא תופס מקום של משתתף, וקבוצות של עד 6 משתתפים בחוויות לדוגמה.
-- להריץ פעם אחת ב-SQL Editor. אפשר להריץ שוב בלי בעיה.

-- ---------------------------------------------------------------------
-- 1. ספירת המקומות: רק משתתפים (כולל משתתפים "לדוגמה"), בלי פלוס אחד
-- ---------------------------------------------------------------------
create or replace view public.experience_stats with (security_invoker = on) as
select
  e.id as experience_id,
  e.seed_joined + count(p.profile_id)::int as taken
from public.experiences e
left join public.participants p on p.experience_id = e.id
group by e.id;

-- אפשר להצטרף? צריך מקום אחד בלבד – גם כשמגיעים עם פלוס אחד
create or replace function public.can_join(exp text, with_plus_one boolean) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.experiences e
    join public.experience_stats s on s.experience_id = e.id
    where e.id = exp
      and e.status = 'published'
      and e.date >= current_date
      and s.taken + 1 <= e.capacity
      and (not with_plus_one or e.plus_one)
      and e.host_id is distinct from (select id from public.profiles where user_id = auth.uid())
  )
$$;

-- רשימת המתנה: כשמתפנה מקום, הראשון בתור נכנס – גם אם הוא מגיע עם פלוס אחד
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
    if taken + 1 > cap then
      exit; -- אין מקום – מחכים
    end if;
    insert into public.participants (experience_id, profile_id, plus_one, plus_one_relation, promoted_at)
    values (exp_id, w.profile_id, w.plus_one, w.plus_one_relation, now())
    on conflict do nothing;
    delete from public.waitlist where experience_id = exp_id and profile_id = w.profile_id;
  end loop;
  return null;
end;
$$;

-- ---------------------------------------------------------------------
-- 2. חוויות לדוגמה: עד 6 משתתפים
--    רק בחוויות לדוגמה שיש בהן יותר מ-6 מקומות. חוויות עם 6 ומטה נשארות כמו שהן.
--    capacity יורד ל-6, ו-seed_joined (המשתתפים "לדוגמה") יורד כך שהסך הכולל לא יעבור 6.
--    משתתפים רשומים (שורות בטבלת participants) לא נמחקים.
--    חוויה שיש בה יותר מ-6 משתתפים רשומים לא משתנה בכלל.
-- ---------------------------------------------------------------------
update public.experiences e
set capacity = 6,
    seed_joined = least(e.seed_joined, 6 - r.people)
from (
  select x.id, count(p.profile_id)::int as people
  from public.experiences x
  left join public.participants p on p.experience_id = x.id
  group by x.id
) r
where r.id = e.id
  and e.capacity > 6
  and r.people <= 6
  and e.host_id in (select id from public.profiles where is_sample);

-- בדיקה: כל החוויות לדוגמה אחרי השינוי (מופיע למטה, בלשונית Results).
-- אצל מי שעדיין יש יותר מ-6 מקומות – יש בה יותר מ-6 משתתפים רשומים, ולכן לא שונתה.
select e.title, e.date, e.capacity as places, s.taken as participants
from public.experiences e
join public.experience_stats s on s.experience_id = e.id
where e.host_id in (select id from public.profiles where is_sample)
order by e.capacity desc, e.date;
