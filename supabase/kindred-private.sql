-- =====================================================================
--  BEYOND – "מישהו שמבין": רק השרת שולף סיפורים להשוואה
--
--  עד עכשיו כל משתמש/ת מחובר/ת יכול/ה היה/תה לקרוא ל-match_pool ישירות.
--  מעכשיו הפונקציה פתוחה רק למפתח השרת הסודי (service_role), שנמצא רק ב-Vercel.
--  הדפדפן מקבל רק את 3 התוצאות שה-AI בחר.
--
--  איך מריצים: Supabase → SQL Editor → New query → מדביקים → Run. מותר להריץ שוב.
-- =====================================================================

begin;

drop function if exists public.match_pool();

-- me = הפרופיל של מי שביקש/ה (השרת מוודא מי זה לפי ההתחברות)
-- מחזיר רק את מה שצריך להשוואה: סיפור ומגדר דקדוקי. בלי שמות ובלי אזור.
create or replace function public.match_pool_for(me uuid)
returns table (profile_id uuid, gender text, story text, is_me boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not exists (
    select 1
    from public.profiles p
    join public.profile_stories s on s.profile_id = p.id
    join public.profile_private v on v.profile_id = p.id
    where p.id = me
      and p.verification = 'verified'
      and p.story_visibility in ('similar', 'everyone')
      and s.story <> ''
      and v.ai_consent_at is not null
  ) then
    return;
  end if;
  return query
    select p.id, p.gender, s.story, p.id = me
    from public.profiles p
    join public.profile_stories s on s.profile_id = p.id
    left join public.profile_private v on v.profile_id = p.id
    where p.story_visibility in ('similar', 'everyone')
      and s.story <> ''
      and (
        p.id = me
        or (p.verification = 'verified' and (v.ai_consent_at is not null or p.is_sample))
      )
    order by (p.id = me) desc, random()
    limit 31;
end;
$$;

-- רק השרת. לא anon ולא משתמשים מחוברים
revoke execute on function public.match_pool_for(uuid) from public, anon, authenticated;
grant execute on function public.match_pool_for(uuid) to service_role;

commit;
