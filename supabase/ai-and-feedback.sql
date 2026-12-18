-- =====================================================================
--  BEYOND – בינה מלאכותית (Gemini) ו"איך היה?" (שלב 3, חלק ב')
--
--  איך מריצים: Supabase → SQL Editor → New query → מדביקים את כל הקובץ → Run.
--  מותר להריץ שוב.
--  שימו לב: אם מריצים שוב את setup.sql, צריך להריץ אחריו גם את
--  host-manage.sql, waitlist-and-reminders.sql, no-limits.sql ואת הקובץ הזה.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1. הגבלה יומית לשימוש ב-AI (כדי לא לחרוג מהמכסה החינמית של Gemini)
-- ---------------------------------------------------------------------
create table if not exists public.ai_usage (
  user_id  uuid not null references auth.users (id) on delete cascade,
  day      date not null,
  kind     text not null,
  count    int not null default 0,
  primary key (user_id, day, kind)
);
-- אין לאף אחד גישה ישירה לטבלה. רק דרך הפונקציה ai_take
alter table public.ai_usage enable row level security;

-- מחזירה: ok / login / verify / limit / error
create or replace function public.ai_take(what text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  uid   uuid := auth.uid();
  today date := (now() at time zone 'Asia/Jerusalem')::date;
  lim   int;
  used  int;
begin
  if uid is null then
    return 'login';
  end if;
  -- כמה פעמים ביום מותר לכל משתמש/ת
  lim := case what
    when 'search' then 20
    when 'match' then 5
    when 'icebreakers' then 10
    when 'write' then 10
    else 0
  end;
  if lim = 0 then
    return 'error';
  end if;
  -- חיפוש: כל מי שמחובר/ת. כל השאר: רק מאומתים
  if what <> 'search' and not public.is_verified() then
    return 'verify';
  end if;
  -- הגבלה כללית לכל האתר ביום, ליתר ביטחון
  if (select coalesce(sum(u.count), 0) from public.ai_usage u where u.day = today) >= 400 then
    return 'limit';
  end if;
  insert into public.ai_usage as u (user_id, day, kind, count)
  values (uid, today, what, 1)
  on conflict (user_id, day, kind) do update set count = u.count + 1
  returning u.count into used;
  if used > lim then
    return 'limit';
  end if;
  return 'ok';
end;
$$;
revoke execute on function public.ai_take(text) from public, anon;
grant execute on function public.ai_take(text) to authenticated;

-- ---------------------------------------------------------------------
-- 2. "מישהו שמבין"
--    הסכמה מפורשת לשלוח את הסיפור ל-AI של Google, ורק למי שהסיפור שלו/ה
--    גלוי ל"מי שעבר משהו דומה" או ל"כולם" – משני הצדדים.
-- ---------------------------------------------------------------------
alter table public.profile_private add column if not exists ai_consent_at timestamptz;

-- הסיפור שלי + סיפורים של אחרים שמתאימים להשוואה.
-- ריק אם אני לא מאומת/ת, בלי סיפור גלוי או בלי הסכמה.
-- אנשים לדוגמה (is_sample) נחשבים כמי שהסכימו – הם לא אנשים אמיתיים.
create or replace function public.match_pool()
returns table (profile_id uuid, name text, gender text, region text, photo_url text, story text, is_me boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  me uuid := (select p.id from public.profiles p where p.user_id = auth.uid());
begin
  if me is null or not public.is_verified() then
    return;
  end if;
  if not exists (
    select 1
    from public.profiles p
    join public.profile_stories s on s.profile_id = p.id
    join public.profile_private v on v.profile_id = p.id
    where p.id = me
      and p.story_visibility in ('similar', 'everyone')
      and s.story <> ''
      and v.ai_consent_at is not null
  ) then
    return;
  end if;
  return query
    select p.id, split_part(p.name, ' ', 1), p.gender, p.region, p.photo_url, s.story, p.id = me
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
revoke execute on function public.match_pool() from public, anon;
grant execute on function public.match_pool() to authenticated;

-- הצעה לחוויה משותפת. בלי צ'אט: הצד השני מאשר או דוחה, והמפגש תמיד בחוויה קבוצתית
create table if not exists public.meet_proposals (
  id             uuid primary key default gen_random_uuid(),
  from_profile   uuid not null references public.profiles (id) on delete cascade,
  to_profile     uuid not null references public.profiles (id) on delete cascade,
  experience_id  text not null references public.experiences (id) on delete cascade,
  reason         text not null default '' check (char_length(reason) <= 300),
  status         text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at     timestamptz not null default now(),
  unique (from_profile, to_profile, experience_id),
  check (from_profile <> to_profile)
);
create index if not exists meet_proposals_to on public.meet_proposals (to_profile);

alter table public.meet_proposals enable row level security;

drop policy if exists "proposals: read mine" on public.meet_proposals;
create policy "proposals: read mine" on public.meet_proposals
  for select to authenticated
  using (from_profile = (select public.my_profile_id()) or to_profile = (select public.my_profile_id()));

drop policy if exists "proposals: send" on public.meet_proposals;
create policy "proposals: send" on public.meet_proposals
  for insert to authenticated
  with check (
    from_profile = (select public.my_profile_id())
    and public.is_verified()
    and status = 'pending'
    and exists (
      select 1 from public.experiences e
      where e.id = meet_proposals.experience_id and e.status = 'published' and e.date >= current_date
    )
    and exists (
      select 1 from public.profiles o
      where o.id = meet_proposals.to_profile and o.story_visibility in ('similar', 'everyone')
    )
  );

-- רק מי שקיבל/ה את ההצעה עונה עליה
drop policy if exists "proposals: answer" on public.meet_proposals;
create policy "proposals: answer" on public.meet_proposals
  for update to authenticated
  using (to_profile = (select public.my_profile_id()))
  with check (to_profile = (select public.my_profile_id()) and status in ('accepted', 'declined'));

-- מי ששלח/ה יכול/ה לבטל את ההצעה
drop policy if exists "proposals: withdraw" on public.meet_proposals;
create policy "proposals: withdraw" on public.meet_proposals
  for delete to authenticated using (from_profile = (select public.my_profile_id()));

revoke all on public.meet_proposals from anon, authenticated;
grant select, insert, delete on public.meet_proposals to authenticated;
grant update (status) on public.meet_proposals to authenticated;

-- ---------------------------------------------------------------------
-- 3. "איך היה?": דירוג 1-5, "הייתי מגיע/ה שוב?", "המקום היה נגיש כמו שהובטח?"
-- ---------------------------------------------------------------------
alter table public.feedback add column if not exists would_return boolean;
alter table public.feedback add column if not exists accessible text;
alter table public.feedback drop constraint if exists feedback_accessible_check;
alter table public.feedback add constraint feedback_accessible_check
  check (accessible is null or accessible in ('yes', 'partial', 'no'));

-- משוב רק אחרי שהחוויה עברה
drop policy if exists "feedback: participants write" on public.feedback;
create policy "feedback: participants write" on public.feedback
  for insert to authenticated
  with check (
    profile_id = (select public.my_profile_id())
    and exists (select 1 from public.participants p
                where p.experience_id = feedback.experience_id and p.profile_id = feedback.profile_id)
    and exists (select 1 from public.experiences e
                where e.id = feedback.experience_id and e.date <= current_date)
  );

-- המארח/ת רואה את המשוב בלי שמות
drop function if exists public.host_feedback(text);
create function public.host_feedback(exp text)
returns table (rating int, would_return boolean, accessible text, comment text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select f.rating, f.would_return, f.accessible, f.comment, f.created_at
  from public.feedback f
  where f.experience_id = exp and f.share_with_host and public.is_host_of(exp)
  order by f.created_at desc
$$;
revoke execute on function public.host_feedback(text) from public, anon;
grant execute on function public.host_feedback(text) to authenticated;

commit;
