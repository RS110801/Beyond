-- =====================================================================
--  BEYOND – הקמת מסד הנתונים ב-Supabase (שלב 3, חלק א')
--
--  איך מריצים: Supabase → SQL Editor → New query → מדביקים את כל הקובץ → Run.
--  מותר להריץ שוב: הקובץ מוחק ובונה מחדש את הטבלאות של האתר.
--  (המשתמשים הרשומים עצמם לא נמחקים, ומקבלים פרופיל ריק מחדש.)
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 0. ניקוי, כדי שאפשר יהיה להריץ שוב
-- ---------------------------------------------------------------------
drop trigger if exists on_auth_user_created on auth.users;
drop view if exists public.experience_stats;
drop table if exists
  public.feedback,
  public.verifications,
  public.participants,
  public.place_reviews,
  public.experiences,
  public.places,
  public.profile_stories,
  public.profile_private,
  public.profiles
  cascade;
drop function if exists
  public.handle_new_user(),
  public.my_profile_id(),
  public.is_verified(),
  public.can_read_story(uuid),
  public.is_host_of(text),
  public.can_join(text, boolean),
  public.protect_profile(),
  public.protect_experience(),
  public.sync_verification(),
  public.clean_verification(),
  public.redeem_invite_code(text),
  public.host_allergies(text),
  public.host_needs(text),
  public.host_feedback(text),
  public.delete_my_account()
  cascade;

-- ---------------------------------------------------------------------
-- 1. פרופילים
--    הפרופיל מחולק לשלוש טבלאות, לפי מי מותר לראות מה:
--    profiles         – מה שכל הקהילה רואה (שם, אזור, תחביבים...)
--    profile_private  – רק המשתמש/ת עצמו/ה (מה עוזר לי, העדפות, אלרגיות, פלוס אחד)
--    profile_stories  – "הסיפור שלי", לפי מי שנבחר לראות אותו
-- ---------------------------------------------------------------------
create table public.profiles (
  id                uuid primary key default gen_random_uuid(),
  -- המשתמש/ת המחובר/ת. ריק אצל אנשים לדוגמה (is_sample)
  user_id           uuid unique references auth.users (id) on delete cascade,
  is_sample         boolean not null default false,
  sample_key        text unique,
  name              text not null check (char_length(name) between 1 and 60),
  -- "איך לפנות אלייך": f = את, m = אתה, x = לא משנה לי
  address           text not null default 'x' check (address in ('f', 'm', 'x')),
  -- נגזר מ"איך לפנות": כדי לכתוב "נועה אוהבת" / "עידו השתתף"
  gender            text check (gender in ('m', 'f')),
  region            text not null default 'center'
                    check (region in ('north', 'golan', 'haifa', 'center', 'jerusalem', 'south', 'eilat')),
  photo_url         text,
  bio               text check (char_length(bio) <= 400),
  interests         text[] not null default '{}'
                    check (interests <@ array['nature', 'photo', 'sport', 'music', 'food', 'dogs', 'games',
                                              'sea', 'coffee', 'stars', 'art', 'volunteering']::text[]),
  mood              text not null default 'live' check (mood in ('live', 'understand', 'talk')),
  -- "בדרך כלל בא לי" – בחירה מרובה (mood נשאר = הראשון ברשימה)
  moods             text[] not null default '{}' constraint profiles_moods_check check (moods <@ array['live', 'understand', 'talk']::text[]),
  -- מי רואה את "הסיפור שלי": אף אחד / מי שעבר משהו דומה / כולם
  story_visibility  text not null default 'none' check (story_visibility in ('none', 'similar', 'everyone')),
  -- אימות כפצוע/ה בצה"ל. משתנה רק דרך טבלת verifications
  verification      text not null default 'none' check (verification in ('none', 'pending', 'verified')),
  hosted_count      int not null default 0,
  joined_count      int not null default 0,
  created_at        timestamptz not null default now()
);

create table public.profile_private (
  profile_id          uuid primary key references public.profiles (id) on delete cascade,
  -- "מה עוזר לי"
  needs               text[] not null default '{}'
                      check (needs <@ array['wheelchair', 'parking', 'toilet', 'seating', 'shade', 'short_walk',
                                            'quiet', 'no_loud', 'no_sudden', 'not_crowded', 'service_dog',
                                            'leave_anytime', 'captions', 'transport']::text[]),
  -- "העדפות"
  pref_shabbat        boolean not null default false,
  pref_kosher         boolean not null default false,
  pref_vegetarian     boolean not null default false,
  pref_groups         text[] not null default '{}'
                      check (pref_groups <@ array['women', 'men', 'families', 'mixed', 'any']::text[]),
  -- אלרגיות: רק המארח של חוויה שהצטרפו אליה רואה (דרך host_allergies)
  allergies           text[] not null default '{}',
  share_allergy_name  boolean not null default false,
  -- הפלוס אחד הקבוע
  plus_one_name       text check (char_length(plus_one_name) <= 60),
  plus_one_relation   text check (char_length(plus_one_relation) <= 60),
  updated_at          timestamptz not null default now()
);

create table public.profile_stories (
  profile_id  uuid primary key references public.profiles (id) on delete cascade,
  story       text not null default '' check (char_length(story) <= 300)
);

-- ---------------------------------------------------------------------
-- 2. מקומות וביקורות נגישות
-- ---------------------------------------------------------------------
create table public.places (
  id        text primary key default gen_random_uuid()::text,
  name      text not null,
  city      text not null,
  region    text not null
            check (region in ('north', 'golan', 'haifa', 'center', 'jerusalem', 'south', 'eilat')),
  address   text not null default '',
  image     text,
  about     text not null default '',
  -- לכל צורך: yes / partial / no
  features  jsonb not null default '{}'::jsonb,
  tips      text not null default ''
);

create table public.place_reviews (
  id           uuid primary key default gen_random_uuid(),
  place_id     text not null references public.places (id) on delete cascade,
  profile_id   uuid references public.profiles (id) on delete set null,
  author_name  text not null check (char_length(author_name) between 1 and 60),
  rating       int not null check (rating between 1 and 5),
  text         text not null default '' check (char_length(text) <= 600),
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 3. חוויות, משתתפים ומשוב
-- ---------------------------------------------------------------------
create table public.experiences (
  id            text primary key default gen_random_uuid()::text,
  host_id       uuid not null references public.profiles (id) on delete cascade,
  title         text not null check (char_length(title) between 3 and 80),
  tagline       text not null default '',
  category      text not null check (category in ('nature', 'photo', 'music', 'sport', 'food', 'talk')),
  moods         text[] not null default '{}' check (moods <@ array['live', 'understand', 'talk']::text[]),
  place_id      text not null references public.places (id),
  date          date not null,
  start_time    time not null,
  end_time      time,
  capacity      int not null check (capacity between 4 and 12),
  plus_one      boolean not null default true,
  image         text,
  image_alt     text not null default '',
  gallery       jsonb not null default '[]'::jsonb,
  description   text not null default '',
  included      text[] not null default '{}',
  bring         text[] not null default '{}',
  meeting_point text not null default '',
  offers        text[] not null default '{}'
                check (offers <@ array['leave_anytime', 'captions', 'transport']::text[]),
  -- "מה מצפה לך": לוח זמנים, רעש, עומס, פינה שקטה
  expect        jsonb,
  -- null = אין אוכל בחוויה
  food          text[] check (food is null or food <@ array['kosher', 'vegetarian', 'gluten_free', 'nut_free',
                                                            'sesame_free', 'lactose_free']::text[]),
  group_type    text not null default 'mixed' check (group_type in ('women', 'men', 'families', 'mixed')),
  shabbat       boolean not null default false,
  near_transit  boolean not null default false,
  -- חוויה חדשה מחכה לבדיקה של הצוות לפני שהיא מופיעה לכולם
  status        text not null default 'pending' check (status in ('pending', 'published', 'cancelled')),
  -- משתתפים "לדוגמה" שלא רשומים בטבלת participants (רק בחוויות לדוגמה)
  seed_joined   int not null default 0 check (seed_joined >= 0),
  created_at    timestamptz not null default now()
);

create table public.participants (
  experience_id      text not null references public.experiences (id) on delete cascade,
  profile_id         uuid not null references public.profiles (id) on delete cascade,
  plus_one           boolean not null default false,
  plus_one_relation  text check (char_length(plus_one_relation) <= 40),
  created_at         timestamptz not null default now(),
  primary key (experience_id, profile_id)
);

-- "איך היה?"
create table public.feedback (
  id               uuid primary key default gen_random_uuid(),
  experience_id    text not null references public.experiences (id) on delete cascade,
  profile_id       uuid not null references public.profiles (id) on delete cascade,
  rating           int not null check (rating between 1 and 5),
  -- האם המקום היה נגיש כמו שהובטח
  accessibility_ok boolean,
  comment          text not null default '' check (char_length(comment) <= 1000),
  -- המארח רואה את המשוב בלי שם, ורק אם הסכימו
  share_with_host  boolean not null default true,
  created_at       timestamptz not null default now(),
  unique (experience_id, profile_id)
);

-- ---------------------------------------------------------------------
-- 4. אימות כפצוע/ה בצה"ל
--    המסמך עצמו יישמר ב-Storage, ונמחק אחרי הבדיקה (document_path מתאפס)
-- ---------------------------------------------------------------------
create table public.verifications (
  id             uuid primary key default gen_random_uuid(),
  profile_id     uuid not null references public.profiles (id) on delete cascade,
  method         text not null check (method in ('document', 'code')),
  status         text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  document_path  text,
  invite_code    text,
  created_at     timestamptz not null default now(),
  reviewed_at    timestamptz
);

create index on public.experiences (date) where status = 'published';
create index on public.experiences (host_id);
create index on public.participants (profile_id);
create index on public.place_reviews (place_id);
create index on public.verifications (profile_id);
create index on public.feedback (experience_id);

-- כמה מקומות תפוסים בכל חוויה (כולל פלוס אחד ומשתתפים לדוגמה)
create view public.experience_stats with (security_invoker = on) as
select
  e.id as experience_id,
  e.seed_joined
    + count(p.profile_id)::int
    + count(*) filter (where p.plus_one)::int as taken
from public.experiences e
left join public.participants p on p.experience_id = e.id
group by e.id;

-- ---------------------------------------------------------------------
-- 5. פונקציות עזר לכללי האבטחה
-- ---------------------------------------------------------------------

-- הפרופיל של מי שמחובר/ת עכשיו
create function public.my_profile_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.profiles where user_id = auth.uid()
$$;

-- האם מי שמחובר/ת מאומת/ת
create function public.is_verified() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select verification = 'verified' from public.profiles where user_id = auth.uid()), false)
$$;

-- "הסיפור שלי": כולם / מי שעבר משהו דומה (מי שגם שיתף/ה) / רק אני
create function public.can_read_story(p uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles o
    where o.id = p
      and (
        o.user_id = auth.uid()
        or o.story_visibility = 'everyone'
        or (o.story_visibility = 'similar'
            and exists (select 1 from public.profiles v
                        where v.user_id = auth.uid() and v.story_visibility <> 'none'))
      )
  )
$$;

-- האם מי שמחובר/ת הוא המארח של החוויה
create function public.is_host_of(exp text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.experiences e
    join public.profiles h on h.id = e.host_id
    where e.id = exp and h.user_id = auth.uid()
  )
$$;

-- אפשר להצטרף? החוויה פורסמה, עוד לא עברה, יש מקום, ולא מצטרפים לחוויה שמארחים
create function public.can_join(exp text, with_plus_one boolean) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.experiences e
    join public.experience_stats s on s.experience_id = e.id
    where e.id = exp
      and e.status = 'published'
      and e.date >= current_date
      and s.taken + 1 + (case when with_plus_one then 1 else 0 end) <= e.capacity
      and (not with_plus_one or e.plus_one)
      and e.host_id is distinct from (select id from public.profiles where user_id = auth.uid())
  )
$$;

-- ---------------------------------------------------------------------
-- 6. הגנה על שדות שמשתמשים לא משנים בעצמם
--    (סטטוס אימות, מונים, האם זה פרופיל לדוגמה, סטטוס פרסום של חוויה)
--    שינויים מלוח הבקרה של Supabase לא נחסמים.
-- ---------------------------------------------------------------------
create function public.protect_profile() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (auth.jwt() ->> 'role') in ('anon', 'authenticated')
     and coalesce(current_setting('beyond.trusted', true), '') <> 'on' then
    if tg_op = 'INSERT' then
      new.user_id := auth.uid();
      new.is_sample := false;
      new.sample_key := null;
      new.verification := 'none';
      new.hosted_count := 0;
      new.joined_count := 0;
      new.created_at := now();
    else
      new.user_id := old.user_id;
      new.is_sample := old.is_sample;
      new.sample_key := old.sample_key;
      new.verification := old.verification;
      new.hosted_count := old.hosted_count;
      new.joined_count := old.joined_count;
      new.created_at := old.created_at;
    end if;
  end if;
  -- המגדר נגזר מ"איך לפנות אלייך"
  new.gender := case new.address when 'f' then 'f' when 'm' then 'm' else null end;
  return new;
end;
$$;

create trigger protect_profile
before insert or update on public.profiles
for each row execute function public.protect_profile();

create function public.protect_experience() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (auth.jwt() ->> 'role') in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.status := 'pending';
      new.seed_joined := 0;
      new.created_at := now();
    else
      new.host_id := old.host_id;
      new.seed_joined := old.seed_joined;
      new.created_at := old.created_at;
      -- המארח יכול רק לבטל. פרסום – רק הצוות
      if new.status <> old.status and new.status <> 'cancelled' then
        new.status := old.status;
      end if;
    end if;
  end if;
  return new;
end;
$$;

create trigger protect_experience
before insert or update on public.experiences
for each row execute function public.protect_experience();

-- ---------------------------------------------------------------------
-- 7. אימות: הסטטוס בפרופיל מתעדכן לבד, והמסמך נמחק אחרי הבדיקה
-- ---------------------------------------------------------------------
create function public.clean_verification() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status in ('approved', 'rejected') then
    new.document_path := null;          -- המסמך נמחק אחרי הבדיקה
    new.reviewed_at := coalesce(new.reviewed_at, now());
  end if;
  return new;
end;
$$;

create trigger clean_verification
before insert or update on public.verifications
for each row execute function public.clean_verification();

create function public.sync_verification() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('beyond.trusted', 'on', true);
  if new.status = 'approved' then
    update public.profiles set verification = 'verified' where id = new.profile_id;
  elsif new.status = 'pending' then
    update public.profiles set verification = 'pending'
    where id = new.profile_id and verification <> 'verified';
  elsif new.status = 'rejected' then
    update public.profiles set verification = 'none'
    where id = new.profile_id and verification = 'pending';
  end if;
  perform set_config('beyond.trusted', 'off', true);
  return new;
end;
$$;

create trigger sync_verification
after insert or update of status on public.verifications
for each row execute function public.sync_verification();

-- קוד הזמנה. בגרסת ההדגמה: BEYOND2027 מאמת מיד
create function public.redeem_invite_code(code text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  pid uuid := (select id from public.profiles where user_id = auth.uid());
begin
  if pid is null then
    raise exception 'צריך להתחבר קודם';
  end if;
  if upper(trim(code)) <> 'BEYOND2027' then
    return false;
  end if;
  insert into public.verifications (profile_id, method, status, invite_code)
  values (pid, 'code', 'approved', upper(trim(code)));
  return true;
end;
$$;

-- ---------------------------------------------------------------------
-- 8. מה המארח רואה על המשתתפים – בלי לחשוף יותר מהמותר
-- ---------------------------------------------------------------------

-- אלרגיות בקבוצה. השם מופיע רק אצל מי שבחר/ה לשתף אותו
create function public.host_allergies(exp text)
returns table (name text, allergies text[])
language sql stable security definer set search_path = '' as $$
  select case when pp.share_allergy_name then p.name end, pp.allergies
  from public.participants pa
  join public.profiles p on p.id = pa.profile_id
  join public.profile_private pp on pp.profile_id = p.id
  where pa.experience_id = exp
    and cardinality(pp.allergies) > 0
    and public.is_host_of(exp)
$$;

-- "מה עוזר לי" של המשתתפים: רק כמה אנשים צריכים כל דבר, בלי שמות
create function public.host_needs(exp text)
returns table (need text, people int)
language sql stable security definer set search_path = '' as $$
  select n, count(*)::int
  from public.participants pa
  join public.profile_private pp on pp.profile_id = pa.profile_id
  cross join lateral unnest(pp.needs) as n
  where pa.experience_id = exp and public.is_host_of(exp)
  group by n
$$;

-- "איך היה?": משוב בלי שמות, רק ממי שהסכים/ה לשתף
create function public.host_feedback(exp text)
returns table (rating int, accessibility_ok boolean, comment text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select f.rating, f.accessibility_ok, f.comment, f.created_at
  from public.feedback f
  where f.experience_id = exp and f.share_with_host and public.is_host_of(exp)
  order by f.created_at desc
$$;

-- מחיקת החשבון וכל המידע (הכל נמחק בשרשרת)
create function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid()
$$;

-- ---------------------------------------------------------------------
-- 9. פרופיל נוצר לבד בהרשמה
-- ---------------------------------------------------------------------
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  pid uuid;
begin
  perform set_config('beyond.trusted', 'on', true);
  insert into public.profiles (user_id, name)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1), 'חבר/ה חדש/ה'), 60)
  )
  returning id into pid;
  insert into public.profile_private (profile_id) values (pid);
  insert into public.profile_stories (profile_id) values (pid);
  perform set_config('beyond.trusted', 'off', true);
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 10. כללי אבטחה (RLS): כל אחד רואה ומשנה רק את מה שמותר לו
-- ---------------------------------------------------------------------
alter table public.profiles        enable row level security;
alter table public.profile_private enable row level security;
alter table public.profile_stories enable row level security;
alter table public.places          enable row level security;
alter table public.place_reviews   enable row level security;
alter table public.experiences     enable row level security;
alter table public.participants    enable row level security;
alter table public.feedback        enable row level security;
alter table public.verifications   enable row level security;

-- פרופיל ציבורי: כולם רואים. רק את שלי אפשר לשנות או למחוק
create policy "profiles: everyone reads" on public.profiles
  for select using (true);
create policy "profiles: insert mine" on public.profiles
  for insert to authenticated with check (user_id = auth.uid());
create policy "profiles: update mine" on public.profiles
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "profiles: delete mine" on public.profiles
  for delete to authenticated using (user_id = auth.uid());

-- מה עוזר לי, העדפות, אלרגיות, פלוס אחד: רק אני
create policy "private: only me" on public.profile_private
  for all to authenticated
  using (profile_id = (select public.my_profile_id()))
  with check (profile_id = (select public.my_profile_id()));

-- הסיפור שלי: לפי מי שבחרתי. רק אני משנה
create policy "stories: read by visibility" on public.profile_stories
  for select to authenticated using (public.can_read_story(profile_id));
create policy "stories: insert mine" on public.profile_stories
  for insert to authenticated with check (profile_id = (select public.my_profile_id()));
create policy "stories: update mine" on public.profile_stories
  for update to authenticated
  using (profile_id = (select public.my_profile_id()))
  with check (profile_id = (select public.my_profile_id()));
create policy "stories: delete mine" on public.profile_stories
  for delete to authenticated using (profile_id = (select public.my_profile_id()));

-- מקומות: כולם רואים. מוסיפים רק מלוח הבקרה
create policy "places: everyone reads" on public.places
  for select using (true);

-- ביקורות נגישות: כולם רואים. כותבים, משנים ומוחקים רק את שלי
create policy "reviews: everyone reads" on public.place_reviews
  for select using (true);
create policy "reviews: insert mine" on public.place_reviews
  for insert to authenticated with check (profile_id = (select public.my_profile_id()));
create policy "reviews: update mine" on public.place_reviews
  for update to authenticated
  using (profile_id = (select public.my_profile_id()))
  with check (profile_id = (select public.my_profile_id()));
create policy "reviews: delete mine" on public.place_reviews
  for delete to authenticated using (profile_id = (select public.my_profile_id()));

-- חוויות: כולם רואים חוויות שפורסמו. המארח רואה גם את שלו שמחכות לבדיקה.
-- רק משתמש/ת מאומת/ת יכול/ה לארח.
create policy "experiences: read published or mine" on public.experiences
  for select using (status = 'published' or host_id = (select public.my_profile_id()));
create policy "experiences: verified hosts create" on public.experiences
  for insert to authenticated
  with check (host_id = (select public.my_profile_id()) and public.is_verified());
create policy "experiences: host updates" on public.experiences
  for update to authenticated
  using (host_id = (select public.my_profile_id()))
  with check (host_id = (select public.my_profile_id()));
create policy "experiences: host deletes" on public.experiences
  for delete to authenticated using (host_id = (select public.my_profile_id()));

-- משתתפים: "מי כבר מגיע" גלוי לכולם. מצטרפים רק בשם עצמי, רק אם מאומת/ת ויש מקום
create policy "participants: everyone reads" on public.participants
  for select using (true);
create policy "participants: verified join" on public.participants
  for insert to authenticated
  with check (
    profile_id = (select public.my_profile_id())
    and public.is_verified()
    and public.can_join(experience_id, plus_one)
  );
create policy "participants: leave" on public.participants
  for delete to authenticated using (profile_id = (select public.my_profile_id()));

-- "איך היה?": רק מי שהשתתף/ה כותב/ת. רואים רק את שלי (המארח – דרך host_feedback, בלי שמות)
create policy "feedback: read mine" on public.feedback
  for select to authenticated using (profile_id = (select public.my_profile_id()));
create policy "feedback: participants write" on public.feedback
  for insert to authenticated
  with check (
    profile_id = (select public.my_profile_id())
    and exists (select 1 from public.participants p
                where p.experience_id = feedback.experience_id and p.profile_id = feedback.profile_id)
  );
create policy "feedback: update mine" on public.feedback
  for update to authenticated
  using (profile_id = (select public.my_profile_id()))
  with check (profile_id = (select public.my_profile_id()));
create policy "feedback: delete mine" on public.feedback
  for delete to authenticated using (profile_id = (select public.my_profile_id()));

-- אימות: רואים רק את שלי. מגישים רק מסמך לבדיקה (אישור – רק הצוות, מלוח הבקרה)
create policy "verifications: read mine" on public.verifications
  for select to authenticated using (profile_id = (select public.my_profile_id()));
create policy "verifications: submit document" on public.verifications
  for insert to authenticated
  with check (
    profile_id = (select public.my_profile_id())
    and method = 'document'
    and status = 'pending'
  );

-- הרשאות בסיס (ה-RLS למעלה קובע מה בפועל מותר)
grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.profile_stories, public.places, public.place_reviews,
                public.experiences, public.participants, public.experience_stats to anon, authenticated;
grant insert, update, delete on public.profiles, public.profile_stories, public.place_reviews,
                public.experiences, public.participants, public.feedback to authenticated;
grant select on public.feedback, public.verifications to authenticated;
grant insert on public.verifications to authenticated;
grant select, insert, update, delete on public.profile_private to authenticated;

revoke execute on function public.redeem_invite_code(text), public.host_allergies(text),
  public.host_needs(text), public.host_feedback(text), public.delete_my_account() from public, anon;
grant execute on function public.redeem_invite_code(text), public.host_allergies(text),
  public.host_needs(text), public.host_feedback(text), public.delete_my_account() to authenticated;
revoke execute on function public.handle_new_user(), public.sync_verification() from public, anon, authenticated;

-- משתמשים שנרשמו לפני הרצה חוזרת – מקבלים פרופיל מחדש
insert into public.profiles (user_id, name)
select u.id, left(coalesce(nullif(trim(u.raw_user_meta_data ->> 'name'), ''), split_part(u.email, '@', 1), 'חבר/ה חדש/ה'), 60)
from auth.users u;
insert into public.profile_private (profile_id) select id from public.profiles;
insert into public.profile_stories (profile_id) select id from public.profiles;

-- =====================================================================
-- 11. נתונים לדוגמה: מארחים, משתתפים, מקומות ו-18 חוויות
--     (נוצר אוטומטית מתוך lib/data.ts ו-lib/people.ts)
-- =====================================================================

-- מארחים ומשתתפים לדוגמה (בלי משתמש מחובר)
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'noa', 'נועה ברק', 'f', 'south', null, 'מדריכת טיולים במצפה רמון כבר 9 שנים. מכירה כל שביל שאפשר לעשות עם כיסא גלגלים, ואת כל המקומות הסודיים לשקיעה.', array['nature', 'stars', 'photo', 'coffee']::text[], 'understand', 'none', 'verified', 34, 12, '2025-03-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'uri', 'אורי שמעוני', 'm', 'south', null, 'חובב אסטרונומיה, פנסיונר ואבא לשלושה. מביא טלסקופ גדול, תרמוס קפה ואינסוף סיפורים על כוכבים.', array['stars', 'nature', 'music']::text[], 'understand', 'none', 'verified', 21, 6, '2025-03-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'amit', 'עמית לוי', 'm', 'south', null, 'צלם חובב שמוביל סיורי צילום בכל הארץ. אוהב אור של סוף היום, אנשים אמיתיים ושיחות שמתחילות מתמונה אחת.', array['photo', 'nature', 'coffee', 'volunteering']::text[], 'understand', 'everyone', 'verified', 12, 19, '2025-03-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'shiran', 'שירן אזולאי', 'f', 'jerusalem', null, 'ירושלמית שלא מפספסת אף הופעה. יודעת איפה המושבים הכי טובים, איפה החניה הכי קרובה ואיפה הכי טעים אחרי.', array['music', 'food', 'art']::text[], 'understand', 'similar', 'verified', 18, 9, '2025-03-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'yossi', 'יוסי פרץ', 'm', 'south', null, 'משחק כדורסל בכיסא גלגלים כבר 6 שנים. מבטיח שאחרי אימון אחד לא תרצו לרדת מהמגרש.', array['sport', 'games', 'music']::text[], 'understand', 'everyone', 'verified', 27, 8, '2025-03-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'maya', 'מאיה כהן', 'f', 'center', null, 'גרה ביפו ומכורה לקפה שחור. מאמינה ששיחה טובה (ושקית במבה על השולחן) יכולה לשנות יום שלם.', array['coffee', 'games', 'art', 'dogs']::text[], 'understand', 'similar', 'verified', 9, 14, '2026-02-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'daniel', 'דניאל אלמוג', 'm', 'south', null, 'נולד וגדל בנגב. מדליק מדורה גם ברוח של דצמבר, ותמיד יש לו גיטרה בתא המטען.', array['nature', 'food', 'music', 'stars']::text[], 'understand', 'none', 'verified', 15, 7, '2025-03-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'avigail', 'אביגיל טספאי', 'f', 'center', null, 'רוכבת אופניים ומדריכת טנדם בפארק הירקון. יש לי אופני טנדם ואופני יד, ואני אוהבת לראות אנשים מגלים שהם יכולים.', array['sport', 'nature', 'sea']::text[], 'understand', 'none', 'none', 4, 11, '2026-02-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'lior', 'ליאור בן חיים', 'f', 'north', null, 'מורה ליוגה עדינה ונשימות, גרה בטבריה. כל תרגיל אפשר לעשות גם בישיבה, גם על כיסא, וגם סתם לשכב ולהקשיב.', array['sport', 'nature', 'sea']::text[], 'understand', 'similar', 'verified', 22, 5, '2025-03-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'roi', 'רועי חדד', 'm', 'haifa', null, 'מנגן על גיטרה מגיל 12 וגר בבת גלים. כל שבוע מביא גיטרות, דרבוקה ומפוחית, ומי שבא מנגן או סתם שר.', array['music', 'sea', 'games']::text[], 'understand', 'none', 'verified', 16, 10, '2025-03-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'samah', 'סמאח חורי', 'f', 'haifa', null, 'חיפאית, גרה ליד המושבה הגרמנית. יודעת איפה הקפה הכי טוב בעיר, ואיפה הנוף הכי יפה בלי מדרגות.', array['coffee', 'art', 'nature']::text[], 'understand', 'none', 'verified', 19, 8, '2025-03-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'adi', 'עדי רוזן', 'f', 'north', null, 'צפרית מקיבוץ בעמק החולה. אין דבר שאני אוהבת יותר מלראות מישהו רואה עגור בפעם הראשונה.', array['nature', 'photo', 'volunteering']::text[], 'understand', 'none', 'verified', 7, 4, '2026-02-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'yonatan', 'יונתן שגיא', 'm', 'golan', null, 'מדריך טבע ברמת הגולן. מכיר את כל השבילים הנגישים, ואת המקום המדויק שבו הנשרים עוברים מעל הראש.', array['nature', 'photo', 'sport']::text[], 'understand', 'everyone', 'verified', 11, 6, '2025-03-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'gali', 'גלי מזרחי', 'f', 'golan', null, 'בת מושב בגולן, מחלקת את הזמן בין הכרם לבין המטבח. מארחת סביב שולחן ארוך כמו שסבתא שלה לימדה.', array['food', 'nature', 'music']::text[], 'understand', 'none', 'verified', 14, 3, '2025-03-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'guy', 'גיא אברהם', 'm', 'center', null, 'גולש בכיסא גלגלים ומציל לשעבר. בשבילי הים הוא המקום הכי חופשי בעולם, ואני רוצה שכולם ירגישו את זה.', array['sea', 'sport', 'volunteering']::text[], 'understand', 'everyone', 'verified', 23, 9, '2025-03-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'keren', 'קרן לוי', 'f', 'eilat', null, 'ביולוגית ימית מאילת. אם יש דג באדום שלא שמעתם עליו, אני כנראה אספר לכם עליו.', array['sea', 'nature', 'photo']::text[], 'understand', 'none', 'verified', 6, 2, '2026-02-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'neta', 'נטע שרעבי', 'f', 'center', null, 'מאלפת כלבים ובעלים של לואי, לברדור וכלב שירות. מארחת מפגש שבועי בגינת הכלבים, עם קפה ועם הרבה ליטופים.', array['dogs', 'nature', 'coffee', 'volunteering']::text[], 'understand', 'similar', 'verified', 13, 7, '2025-03-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'alon', 'אלון ביטון', 'm', 'north', null, 'אבא לשלושה מקיבוץ בגליל. מוביל טיולי משפחות בקצב של הילד הכי קטן, עם הפסקות סנדוויץ'' ועצירות לכל כלנית.', array['nature', 'food', 'photo']::text[], 'understand', 'everyone', 'verified', 8, 15, '2025-03-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'm1', 'תמר', 'f', 'center', null, null, array['photo', 'coffee', 'art']::text[], 'understand', 'similar', 'verified', 0, 8, '2025-03-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'm2', 'אבי', 'm', 'south', null, null, array['sport', 'stars', 'nature']::text[], 'understand', 'everyone', 'verified', 2, 15, '2025-03-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'm3', 'שני', 'f', 'jerusalem', null, null, array['music', 'art', 'coffee']::text[], 'understand', 'none', 'verified', 0, 3, '2026-02-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'm4', 'יואב', 'm', 'north', null, null, array['nature', 'dogs', 'food']::text[], 'understand', 'similar', 'none', 0, 2, '2026-02-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'm5', 'מירב', 'f', 'haifa', null, null, array['sea', 'photo', 'nature']::text[], 'understand', 'none', 'verified', 1, 11, '2025-03-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'm6', 'עידו', 'm', 'center', null, null, array['games', 'music', 'sport']::text[], 'understand', 'everyone', 'verified', 0, 6, '2025-03-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'm7', 'רחל', 'f', 'golan', null, null, array['nature', 'food', 'volunteering']::text[], 'understand', 'none', 'verified', 0, 9, '2025-03-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'm8', 'סהר', 'm', 'eilat', null, null, array['sea', 'sport', 'dogs']::text[], 'understand', 'similar', 'verified', 0, 4, '2026-02-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'm9', 'נוי', 'f', 'south', null, null, array['stars', 'photo', 'coffee']::text[], 'understand', 'none', 'verified', 0, 7, '2025-03-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'm10', 'דוד', 'm', 'jerusalem', null, null, array['music', 'games', 'food']::text[], 'understand', 'everyone', 'verified', 0, 12, '2025-03-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'm11', 'ליאת', 'f', 'center', null, null, array['dogs', 'coffee', 'art', 'nature']::text[], 'understand', 'similar', 'verified', 0, 5, '2026-02-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'm12', 'אמיר', 'm', 'north', null, null, array['nature', 'sport', 'photo']::text[], 'understand', 'none', 'none', 0, 1, '2026-02-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'm13', 'אורטל', 'f', 'haifa', null, null, array['music', 'sea', 'coffee']::text[], 'understand', 'none', 'verified', 0, 6, '2025-03-01');
insert into public.profiles (is_sample, sample_key, name, address, region, photo_url, bio, interests, mood, story_visibility, verification, hosted_count, joined_count, created_at) values (true, 'm14', 'ניצן', 'm', 'south', null, null, array['food', 'games', 'stars', 'dogs']::text[], 'understand', 'everyone', 'verified', 0, 10, '2025-03-01');

insert into public.profile_private (profile_id) select id from public.profiles where is_sample;
insert into public.profile_stories (profile_id) select id from public.profiles where is_sample;
update public.profile_stories set story = 'נפצעתי במילואים ב-2024, רסיסים ביד ימין ובכתף. בשיקום מישהו הביא לי מצלמה, ולמדתי לצלם כמעט ביד אחת. רעש חזק עדיין מקפיץ אותי, אז אני מצלם בשקט, בטבע. הגעתי ל-BEYOND כמשתתף, והיום אני מארח.' where profile_id = (select id from public.profiles where sample_key = 'amit');
update public.profile_stories set story = 'פוסט־טראומה אחרי המילואים. קהל צפוף ורעש פתאומי מציפים אותי. הופעות עם מושב בצד, חניה קרובה ויציאה שקטה החזירו לי את המוזיקה, ועכשיו אני מנסה לחזור גם לבשל לחברים.' where profile_id = (select id from public.profiles where sample_key = 'shiran');
update public.profile_stories set story = 'נפצעתי בברך ב-2014 ועברתי שלושה ניתוחים. ריצה כבר לא בשבילי, ואחרי אימון הברך כואבת. אבל כדורסל בכיסא גלגלים החזיר לי את הקבוצה, ואת הצחוק.' where profile_id = (select id from public.profiles where sample_key = 'yossi');
update public.profile_stories set story = 'אני מתמודדת עם פוסט־טראומה: סיוטים בלילה ועייפות ביום. מקומות סגורים ומלאי אנשים קשים לי. שיחה טובה בבית קפה שקט, משחק קופסה או ציור עוזרים לי לחזור לעצמי.' where profile_id = (select id from public.profiles where sample_key = 'maya');
update public.profile_stories set story = 'נפצעתי בגב התחתון בשירות, ושנה שלמה כמעט לא זזתי. כאב כרוני ועמידה ארוכה עדיין קשים לי. היוגה והשחייה בים מחזירות אותי לגוף לאט, ובטבע אני נושמת.' where profile_id = (select id from public.profiles where sample_key = 'lior');
update public.profile_stories set story = 'שירתתי בגולן ונפצעתי שם ברגל שמאל, עם פגיעה בעצב. הליכה ארוכה מעייפת אותי ואני צריך הפסקות. היום אני חוזר לאותם שבילים בקצב שלי, עם מצלמה, כדי להראות אותם לאחרים.' where profile_id = (select id from public.profiles where sample_key = 'yonatan');
update public.profile_stories set story = 'נפצעתי בתאונה מבצעית ב-2019, פגיעת ראש. כאבי ראש, ריכוז קצר ואור חזק קשים לי. שנה אחרי כבר חזרתי לים על גלשן מותאם, והיום אני מתנדב ומלמד אחרים לגלוש.' where profile_id = (select id from public.profiles where sample_key = 'guy');
update public.profile_stories set story = 'נפגעתי בעיניים, ונשאר לי מעט מאוד ראייה. לואי, כלב השירות שלי, הוא הסיבה שאני יוצאת מהבית. מדרגות ומקומות חדשים מלחיצים אותי, אז אני אוהבת שבילי טבע שטוחים ובית קפה מוכר.' where profile_id = (select id from public.profiles where sample_key = 'neta');
update public.profile_stories set story = 'איבדתי רגל מתחת לברך ב-2023. עם הפרוטזה כל עלייה ושביל אבנים הם אתגר, ואחרי יום ארוך הרגל כואבת. הדבר הראשון שרציתי היה לטייל שוב עם הילדים שלי, ולצלם אותם בדרך.' where profile_id = (select id from public.profiles where sample_key = 'alon');
update public.profile_private set allergies = array['גלוטן / צליאק']::text[], share_allergy_name = true where profile_id = (select id from public.profiles where sample_key = 'm1');
update public.profile_stories set story = 'פוסט־טראומה אחרי ה-7 באוקטובר. רעשים פתאומיים ומקומות הומים מקפיצים אותי, ובחודשים הראשונים לא יצאתי מהבית. המצלמה עוזרת לי: כשאני מסתכלת דרכה, העולם נהיה שקט יותר.' where profile_id = (select id from public.profiles where sample_key = 'm1');
update public.profile_stories set story = 'פגיעה בעמוד השדרה בפעילות מבצעית ב-2022, ומאז אני בכיסא. שבילים ושירותים לא נגישים מורידים לי את החשק לצאת. ספורט זה החמצן שלי, ובלילות אני בורח לכוכבים במדבר.' where profile_id = (select id from public.profiles where sample_key = 'm2');
update public.profile_private set allergies = array['אגוזים ובוטנים']::text[], share_allergy_name = false where profile_id = (select id from public.profiles where sample_key = 'm4');
update public.profile_stories set story = 'פוסט־טראומה וחרדה מאז השירות. יש לי כלב טיפולי בשם בונו, והוא הולך איתי לכל מקום. איתו אני מצליח להיות גם במקומות עם הרבה אנשים.' where profile_id = (select id from public.profiles where sample_key = 'm4');
update public.profile_private set allergies = array['ביצים']::text[], share_allergy_name = true where profile_id = (select id from public.profiles where sample_key = 'm6');
update public.profile_stories set story = 'קטיעה ברגל ימין, מעל הברך. ריצה כבר לא, ומרחקים ארוכים מעייפים. אבל הידיים והראש עובדים מצוין: אני אוהב לראות את הפרצוף של אנשים כשאני מנצח אותם בפינג־פונג, ולנגן בגיטרה בערבים.' where profile_id = (select id from public.profiles where sample_key = 'm6');
update public.profile_private set allergies = array['לקטוז / חלב']::text[], share_allergy_name = true where profile_id = (select id from public.profiles where sample_key = 'm8');
update public.profile_stories set story = 'נפגעתי בשמיעה מפיצוץ בעזה, ויש לי צפצוף קבוע באוזניים. במקומות רועשים אני לא שומע כלום ומתעייף מהר. שמח כשיש כתוביות או שמדברים מולי. בים, עם הגלים, הרעש בראש נרגע.' where profile_id = (select id from public.profiles where sample_key = 'm8');
update public.profile_private set allergies = array['אגוזים ובוטנים', 'דגים']::text[], share_allergy_name = false where profile_id = (select id from public.profiles where sample_key = 'm10');
update public.profile_stories set story = 'שירתתי 20 שנה, ובסוף הגוף והנפש אמרו די. פוסט־טראומה, שינה קצרה וחוסר סבלנות. היום אני לומד לשבת בשקט, וזה הכי קשה. מוזיקה ישנה ושש־בש מחזירים לי שלווה.' where profile_id = (select id from public.profiles where sample_key = 'm10');
update public.profile_private set allergies = array['תותים']::text[], share_allergy_name = false where profile_id = (select id from public.profiles where sample_key = 'm11');
update public.profile_stories set story = 'פוסט־טראומה מאז המילואים. רחוב עמוס מכניס אותי לדריכות. עם כלב לידי ובית קפה שקט אני מרגישה הכי בטוחה, ובימים טובים אני יוצאת לצייר בטבע.' where profile_id = (select id from public.profiles where sample_key = 'm11');
update public.profile_private set allergies = array['שומשום']::text[], share_allergy_name = false where profile_id = (select id from public.profiles where sample_key = 'm14');
update public.profile_stories set story = 'נפצעתי ברגל במילואים, ואני עדיין צולע כשאני עייף. מקומות צפופים מלחיצים אותי, כי קשה לי לזוז מהר. אני חוזר לטייל לאט בערבים, לשבת מול הכוכבים ולבשל ארוחות גדולות לחברים.' where profile_id = (select id from public.profiles where sample_key = 'm14');

-- מקומות
insert into public.places (id, name, city, region, address, image, about, features, tips) values ('ramon-promenade', 'טיילת שפת המכתש', 'מצפה רמון', 'south', 'ליד מרכז המבקרים, מצפה רמון', 'https://images.unsplash.com/photo-1624946905412-8e325fb66e6d', 'טיילת סלולה ורחבה ממש על שפת מכתש רמון, עם מעקה בטיחות ותצפיות לכל הכיוונים.', '{"wheelchair":"yes","parking":"yes","toilet":"yes","seating":"yes","shade":"partial","short_walk":"yes","quiet":"yes","no_loud":"yes","no_sudden":"yes","not_crowded":"yes","service_dog":"yes"}'::jsonb, 'בשקיעה נהיה קר מהר, גם בקיץ. כדאי להביא שכבה נוספת.');
insert into public.places (id, name, city, region, address, image, about, features, tips) values ('ramon-stars', 'תצפית הכוכבים בשולי העיר', 'מצפה רמון', 'south', '5 דקות נסיעה ממרכז מצפה רמון, חניה מסומנת', 'https://images.unsplash.com/photo-1662960126803-02048050f381', 'משטח מרוצף ושטוח בלי תאורה, אחד המקומות החשוכים בישראל. מושלם לתצפית.', '{"wheelchair":"yes","parking":"yes","toilet":"no","seating":"yes","shade":"no","short_walk":"yes","quiet":"yes","no_loud":"yes","no_sudden":"yes","not_crowded":"yes","service_dog":"yes"}'::jsonb, 'אין שירותים במקום. הכי קרובים בתחנת הדלק בכניסה לעיר (נגישים).');
insert into public.places (id, name, city, region, address, image, about, features, tips) values ('beit-halochem', 'אולם הספורט, בית הלוחם', 'באר שבע', 'south', 'באר שבע', '/images/wheelchair-basketball.jpg', 'אולם ספורט מקורה ומותאם לגמרי, עם כיסאות ספורט להשאלה ומלתחות נגישות.', '{"wheelchair":"yes","parking":"yes","toilet":"yes","seating":"yes","shade":"yes","short_walk":"yes","quiet":"partial","no_loud":"partial","no_sudden":"no","not_crowded":"partial","service_dog":"yes"}'::jsonb, 'יש כיסאות ספורט להשאלה. כדור שנוחת על הפרקט יכול להפתיע, אז שווה לשבת בצד הרחוק מהסלים בהתחלה.');
insert into public.places (id, name, city, region, address, image, about, features, tips) values ('havarim-camp', 'חניון הלילה נחל חווארים', 'ליד מדרשת בן־גוריון', 'south', 'חניון חווארים, כביש 40, ליד שדה בוקר', '/images/desert-campfire.jpg', 'חניון לילה מסודר במדבר, עם משטח מהודק, פינות מדורה ושמיים חשוכים לגמרי.', '{"wheelchair":"partial","parking":"yes","toilet":"partial","seating":"partial","shade":"no","short_walk":"partial","quiet":"yes","no_loud":"yes","no_sudden":"yes","not_crowded":"yes","service_dog":"yes"}'::jsonb, 'המשטח מהודק אבל לא סלול. פינת המדורה במרחק 80 מטר מהחניה. שירותים כימיים, אחד מהם רחב.');
insert into public.places (id, name, city, region, address, image, about, features, tips) values ('eilat-observatory', 'המצפה התת־ימי', 'אילת', 'eilat', 'חוף האלמוגים, דרך מצרים, אילת', 'https://images.unsplash.com/photo-1620651225164-1d501d121c71', 'מצפה בתוך הים האדום, עם חלונות שמסתכלים ישר על שונית האלמוגים. יש מעלית עד למטה.', '{"wheelchair":"yes","parking":"yes","toilet":"yes","seating":"yes","shade":"yes","short_walk":"yes","quiet":"partial","no_loud":"partial","no_sudden":"no","not_crowded":"partial","service_dog":"yes"}'::jsonb, 'בבוקר מוקדם הכי פחות עמוס. במעלית יש מקום לכיסא גלגלים ומלווה.');
insert into public.places (id, name, city, region, address, image, about, features, tips) values ('jerusalem-walls', 'טיילת החומות, שער יפו', 'ירושלים', 'jerusalem', 'כיכר צה"ל, ליד שער יפו', 'https://images.unsplash.com/photo-1575667456742-4269014e68aa', 'המסלול הנגיש לאורך החומות, מכיכר צה"ל ועד מגדל דוד. אבן ירושלמית באור של סוף היום.', '{"wheelchair":"partial","parking":"yes","toilet":"yes","seating":"partial","shade":"partial","short_walk":"partial","quiet":"partial","no_loud":"no","no_sudden":"no","not_crowded":"partial","service_dog":"yes"}'::jsonb, 'יש קטעים עם אבנים חלקות ושיפוע. המארח בחר רק את הקטעים הנגישים, ויש עגלה חשמלית להשאלה בשער יפו.');
insert into public.places (id, name, city, region, address, image, about, features, tips) values ('jerusalem-theatre', 'תיאטרון ירושלים', 'ירושלים', 'jerusalem', 'רחוב מרכוס 20, ירושלים', 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7', 'מתחם מופעים גדול עם שורות נגישות, מעליות, חניון צמוד ולולאת השראה לכבדי שמיעה.', '{"wheelchair":"yes","parking":"yes","toilet":"yes","seating":"yes","shade":"yes","short_walk":"yes","quiet":"no","no_loud":"no","no_sudden":"no","not_crowded":"no","service_dog":"yes"}'::jsonb, 'ההופעות רועשות. אפשר לקבל אטמי אוזניים בכניסה. מושבים ליד היציאה שמורים לנו.');
insert into public.places (id, name, city, region, address, image, about, features, tips) values ('gordon-beach', 'החוף הנגיש בגורדון', 'תל אביב', 'center', 'חוף גורדון, תל אביב', 'https://images.unsplash.com/photo-1787587162815-53481647f80d', 'חוף עם שביל קשיח עד קו המים, כיסאות חוף עם גלגלי בלון, ומקלחות ושירותים נגישים.', '{"wheelchair":"yes","parking":"yes","toilet":"yes","seating":"yes","shade":"yes","short_walk":"yes","quiet":"partial","no_loud":"no","no_sudden":"no","not_crowded":"partial","service_dog":"yes"}'::jsonb, 'כיסאות החוף בחינם בתיאום מראש. בשישי בצהריים עמוס, בבוקר הרבה יותר רגוע.');
insert into public.places (id, name, city, region, address, image, about, features, tips) values ('yarkon-park', 'פארק הירקון, האגם', 'תל אביב', 'center', 'פארק הירקון, כניסה מרוקח', 'https://images.unsplash.com/photo-1622025663225-86f95e0a294d', 'שבילי אופניים רחבים ושטוחים סביב האגם והנחל, עם הרבה ספסלים, צל ופינות פיקניק.', '{"wheelchair":"yes","parking":"yes","toilet":"yes","seating":"yes","shade":"partial","short_walk":"yes","quiet":"partial","no_loud":"yes","no_sudden":"no","not_crowded":"partial","service_dog":"yes"}'::jsonb, 'בשבת בבוקר יש הרבה משפחות. הכי נעים בין 7:00 ל-9:00.');
insert into public.places (id, name, city, region, address, image, about, features, tips) values ('yarkon-dog-park', 'גינת הכלבים בפארק הירקון', 'תל אביב', 'center', 'פארק הירקון, ליד גני יהושע', '/images/dog-park-meetup.jpg', 'גינת כלבים גדולה ומגודרת בצל אקליפטוסים, עם ברזיית מים לכלבים, כיסאות ושביל סלול מהחניה.', '{"wheelchair":"yes","parking":"yes","toilet":"partial","seating":"yes","shade":"yes","short_walk":"yes","quiet":"partial","no_loud":"yes","no_sudden":"partial","not_crowded":"partial","service_dog":"yes"}'::jsonb, 'כלבים לפעמים נובחים פתאום. בצד הצפוני של הגינה, ליד הספסלים, הכי רגוע.');
insert into public.places (id, name, city, region, address, image, about, features, tips) values ('jaffa-cafe', 'קפה בסמטה, יפו העתיקה', 'יפו', 'center', 'סמטאות יפו העתיקה, ליד כיכר השעון', '/images/jaffa-cafe-bamba.jpg', 'בית קפה קטן בבניין אבן ישן, עם חצר פנימית שקטה, שולחנות עץ גדולים ורוגלך של הבוקר.', '{"wheelchair":"yes","parking":"partial","toilet":"yes","seating":"yes","shade":"yes","short_walk":"partial","quiet":"yes","no_loud":"yes","no_sudden":"yes","not_crowded":"partial","service_dog":"yes"}'::jsonb, 'הכניסה מהרחוב בלי מדרגה. חניה בחניון כיכר השעון, 4 דקות על מדרכה שטוחה.');
insert into public.places (id, name, city, region, address, image, about, features, tips) values ('louis-promenade', 'טיילת לואי', 'חיפה', 'haifa', 'שדרות יפה נוף, חיפה', 'https://images.unsplash.com/photo-1758555835979-a154432f4caa', 'טיילת שטוחה בראש הכרמל, מעל הגנים הבהאיים, עם נוף על כל המפרץ ובתי קפה בקצה.', '{"wheelchair":"yes","parking":"yes","toilet":"yes","seating":"yes","shade":"partial","short_walk":"yes","quiet":"yes","no_loud":"yes","no_sudden":"yes","not_crowded":"yes","service_dog":"yes"}'::jsonb, 'החניה הכי קרובה ברחוב יפה נוף. הקפה בקצה הטיילת נגיש עם שירותים מותאמים.');
insert into public.places (id, name, city, region, address, image, about, features, tips) values ('bat-galim', 'טיילת בת גלים', 'חיפה', 'haifa', 'טיילת בת גלים, חיפה', 'https://images.unsplash.com/photo-1769457776474-1849613ff845', 'טיילת רחבה על הים בשכונת בת גלים, עם ספסלים ופינות ישיבה מול השקיעה.', '{"wheelchair":"yes","parking":"yes","toilet":"partial","seating":"yes","shade":"partial","short_walk":"yes","quiet":"partial","no_loud":"no","no_sudden":"yes","not_crowded":"partial","service_dog":"yes"}'::jsonb, 'רוח מהים בערב, כדאי מעיל. הג''אם אקוסטי ושקט יחסית, בלי רמקולים.');
insert into public.places (id, name, city, region, address, image, about, features, tips) values ('golan-winery', 'כרם משפחתי ליד קצרין', 'קצרין', 'golan', 'אזור התעשייה קצרין, רמת הגולן', 'https://images.unsplash.com/photo-1681218710901-7efab04a82ab', 'יקב משפחתי קטן עם פרגולה, שולחן עץ ארוך ונוף לרכסי הגולן.', '{"wheelchair":"partial","parking":"yes","toilet":"yes","seating":"yes","shade":"yes","short_walk":"yes","quiet":"yes","no_loud":"yes","no_sudden":"yes","not_crowded":"yes","service_dog":"yes"}'::jsonb, 'השולחן נגיש, אבל הסיור בכרם על שביל חצץ. אפשר לוותר עליו ולהישאר בפרגולה.');
insert into public.places (id, name, city, region, address, image, about, features, tips) values ('gamla', 'שמורת גמלא, המסלול הנגיש', 'רמת הגולן', 'golan', 'שמורת גמלא, כביש 808', 'https://images.unsplash.com/photo-1554558424-4a02a6451c4b', 'שביל סלול ונגיש מהחניה אל תצפית הנשרים ואל המפל, בין שדות פריחה.', '{"wheelchair":"yes","parking":"yes","toilet":"yes","seating":"yes","shade":"partial","short_walk":"partial","quiet":"yes","no_loud":"yes","no_sudden":"yes","not_crowded":"yes","service_dog":"yes"}'::jsonb, 'השביל הנגיש באורך 1 ק"מ לכל כיוון. בחורף יכול להיות בוצי בצדדים.');
insert into public.places (id, name, city, region, address, image, about, features, tips) values ('hula', 'אגמון החולה', 'עמק החולה', 'north', 'אגמון החולה, כביש 90', 'https://images.unsplash.com/photo-1608637765750-6b77adacfcac', 'שמורת ציפורים עם שביל מעגלי שטוח, מצפורים מקורים ועגלות חשמליות עם רמפה.', '{"wheelchair":"yes","parking":"yes","toilet":"yes","seating":"yes","shade":"yes","short_walk":"yes","quiet":"yes","no_loud":"yes","no_sudden":"partial","not_crowded":"partial","service_dog":"yes"}'::jsonb, 'בחורף עשרות אלפי עגורים. לפעמים להקה ממריאה בבת אחת, וזה רועש לכמה שניות.');
insert into public.places (id, name, city, region, address, image, about, features, tips) values ('kinneret-beach', 'חוף סירונית', 'טבריה', 'north', 'חוף סירונית, טבריה', 'https://images.unsplash.com/photo-1678134017317-4edd53da833d', 'חוף מוסדר על הכנרת עם מדשאה, שביל נגיש עד המים ונוף לארבל.', '{"wheelchair":"yes","parking":"yes","toilet":"yes","seating":"yes","shade":"yes","short_walk":"yes","quiet":"yes","no_loud":"yes","no_sudden":"yes","not_crowded":"yes","service_dog":"yes"}'::jsonb, 'בזריחה כמעט אין אף אחד. המדשאה עם צל מהעצים עד 9:00.');
insert into public.places (id, name, city, region, address, image, about, features, tips) values ('anemone-trail', 'שביל הכלניות ליד ציפורי', 'ציפורי', 'north', 'חניון השביל, ליד מושב ציפורי', '/images/galilee-family-hike.jpg', 'דרך עפר רחבה ומתונה בין גבעות ירוקות, עם כלניות ורקפות בחורף ופינת פיקניק מוצלת.', '{"wheelchair":"partial","parking":"yes","toilet":"partial","seating":"partial","shade":"partial","short_walk":"partial","quiet":"yes","no_loud":"yes","no_sudden":"yes","not_crowded":"yes","service_dog":"yes"}'::jsonb, 'הדרך מהודקת ומתונה. עגלת ילדים וכיסא ממונע עוברים, כיסא ידני צריך עזרה בירידה הקצרה.');

-- ביקורות נגישות על המקומות
insert into public.place_reviews (place_id, author_name, rating, text, created_at) values ('ramon-promenade', 'רותם', 5, 'עשיתי את כל הטיילת בכיסא ממונע בלי בעיה. השירותים הנגישים במרכז המבקרים נקיים.', '2026-11-28');
insert into public.place_reviews (place_id, author_name, rating, text, created_at) values ('ramon-promenade', 'גל', 4, 'הכל נגיש, רק בקטע האחרון יש שיפוע קצת תלול. שווה כל רגע.', '2026-11-02');
insert into public.place_reviews (place_id, author_name, rating, text, created_at) values ('ramon-stars', 'אלון', 4, 'חניה ממש צמודה למשטח. חבל שאין שירותים, אבל המארח עשה עצירה בדרך.', '2026-12-01');
insert into public.place_reviews (place_id, author_name, rating, text, created_at) values ('ramon-stars', 'שני', 5, 'שקט מושלם. פעם ראשונה שראיתי את שביל החלב.', '2026-10-19');
insert into public.place_reviews (place_id, author_name, rating, text, created_at) values ('beit-halochem', 'ניר', 5, 'הכי נגיש שיש. הכל מותאם, עד הברזייה.', '2026-12-05');
insert into public.place_reviews (place_id, author_name, rating, text, created_at) values ('havarim-camp', 'שחר', 4, 'עם כיסא ממונע עברתי בלי בעיה. עם כיסא ידני צריך קצת עזרה בחול.', '2026-11-08');
insert into public.place_reviews (place_id, author_name, rating, text, created_at) values ('havarim-camp', 'יעל', 5, 'השקט הכי שקט שהייתי בו. ושמיים מטורפים.', '2026-09-27');
insert into public.place_reviews (place_id, author_name, rating, text, created_at) values ('eilat-observatory', 'מיכל', 5, 'מעלית רחבה, חלונות בגובה של כיסא. הבן שלי לא רצה לצאת.', '2026-11-20');
insert into public.place_reviews (place_id, author_name, rating, text, created_at) values ('jerusalem-walls', 'עדי', 3, 'חלק מהקטעים קשים לכיסא ידני, אבל עם כיסא ממונע עברתי הכל. הוגן לסמן ''חלקית''.', '2026-11-21');
insert into public.place_reviews (place_id, author_name, rating, text, created_at) values ('jerusalem-theatre', 'מורן', 5, 'השורה הנגישה באמת עם נוף טוב לבמה, לא בצד.', '2026-11-30');
insert into public.place_reviews (place_id, author_name, rating, text, created_at) values ('jerusalem-theatre', 'איתי', 4, 'נגיש לגמרי. רועש, אז אם זה קשה לכם, קחו אטמים.', '2026-10-12');
insert into public.place_reviews (place_id, author_name, rating, text, created_at) values ('gordon-beach', 'דנה', 5, 'נכנסתי למים בפעם הראשונה מאז הפציעה. המצילים עזרו בלי שביקשתי.', '2026-10-03');
insert into public.place_reviews (place_id, author_name, rating, text, created_at) values ('yarkon-park', 'ליה', 5, 'שבילים רחבים, אפשר לנסוע עם אופני יד בלי להיתקע.', '2026-11-25');
insert into public.place_reviews (place_id, author_name, rating, text, created_at) values ('yarkon-dog-park', 'עומר', 4, 'שביל סלול עד השער. בפנים דשא ואדמה, קל לנסוע בכיסא כשיבש.', '2026-11-29');
insert into public.place_reviews (place_id, author_name, rating, text, created_at) values ('jaffa-cafe', 'הדס', 4, 'חצר שקטה, מוזיקה נמוכה, אפשר לדבר. השירותים מותאמים.', '2026-11-15');
insert into public.place_reviews (place_id, author_name, rating, text, created_at) values ('louis-promenade', 'ראמי', 5, 'הנוף הכי יפה בחיפה, בלי מדרגה אחת.', '2026-11-12');
insert into public.place_reviews (place_id, author_name, rating, text, created_at) values ('bat-galim', 'נוי', 4, 'שטוח ונוח, שירותים נגישים רק בקצה הדרומי.', '2026-10-28');
insert into public.place_reviews (place_id, author_name, rating, text, created_at) values ('golan-winery', 'אסף', 4, 'המשפחה עזרה בכל דבר. החצץ בכרם קשה לכיסא, הפרגולה מושלמת.', '2026-10-30');
insert into public.place_reviews (place_id, author_name, rating, text, created_at) values ('gamla', 'רון', 5, 'ראיתי נשר מטר מעליי. שביל מעולה גם לכיסא ידני.', '2026-11-18');
insert into public.place_reviews (place_id, author_name, rating, text, created_at) values ('hula', 'תמר', 5, 'העגלה החשמלית עם רמפה. פשוט עלינו ונסענו.', '2026-12-02');
insert into public.place_reviews (place_id, author_name, rating, text, created_at) values ('kinneret-beach', 'שירה', 5, 'שקט מוחלט בבוקר, הדשא ממש ליד המים.', '2026-11-09');
insert into public.place_reviews (place_id, author_name, rating, text, created_at) values ('anemone-trail', 'ענבל', 4, 'הלכנו עם הילדים ועם סבא עם הליכון. השביל רחב ונוח, יש קטע אחד תלול.', '2026-12-06');

-- 18 חוויות לדוגמה
insert into public.experiences (id, host_id, title, tagline, category, moods, place_id, date, start_time, end_time, capacity, plus_one, image, image_alt, gallery, description, included, bring, meeting_point, offers, expect, food, group_type, shabbat, near_transit, status, seed_joined) values ('sunset-ramon', (select id from public.profiles where sample_key = 'noa'), 'שקיעה על שפת המכתש, עם תה במדורה', 'הליכה רגועה בטיילת, ואז יושבים ביחד ורואים את המכתש נצבע בכתום.', 'nature', array['live', 'understand']::text[], 'ramon-promenade', '2027-01-15', '15:30', '18:00', 10, true, '/images/ramon-friends-sunset.jpg', 'חברים מחובקים על שפת מכתש רמון בשקיעה, אחד בכיסא גלגלים ואחת עם פרוטזה', '[{"src":"https://images.unsplash.com/photo-1624946905412-8e325fb66e6d","alt":"מכתש רמון בשקיעה"},{"src":"https://images.unsplash.com/photo-1652813720491-c85135e2a665","alt":"צוקי המכתש"}]'::jsonb, 'נפגשים ליד מרכז המבקרים, הולכים לאט לאורך הטיילת (כ-1.2 ק"מ, הכל סלול ושטוח) ועוצרים בתצפיות. כשהשמש מתחילה לרדת, נועה מדליקה גזייה ומכינה תה מרווה. אין לחץ, אין קצב. מי שרוצה מדבר, מי שרוצה רק מסתכל.', array['תה מרווה ועוגיות תמרים', 'שמיכות לשבת עליהן', 'עצירות ישיבה כל כמה מאות מטרים']::text[], array['שכבה חמה', 'בקבוק מים']::text[], 'רחבת הכניסה למרכז המבקרים, מצפה רמון', array['leave_anytime']::text[], '{"schedule":[{"time":"15:30","text":"נפגשים בכניסה למרכז המבקרים, סבב שמות קצר"},{"time":"15:45","text":"הליכה איטית בטיילת עם 3 עצירות תצפית"},{"time":"16:40","text":"מתיישבים בתצפית הגדולה, תה ועוגיות"},{"time":"16:55","text":"השקיעה. בשקט, כל אחד בקצב שלו"},{"time":"17:30","text":"חוזרים לאט לחניה"}],"noise":"low","noiseNote":"שקט של מדבר. רק רוח ושיחות.","crowd":"low","crowdNote":"קבוצה של 10. הטיילת רחבה ופתוחה.","quietCorner":"הספסלים בקצה הצפוני של הטיילת, 50 מטר מהקבוצה."}'::jsonb, array['kosher', 'vegetarian', 'nut_free']::text[], 'mixed', true, false, 'published', 0);
insert into public.experiences (id, host_id, title, tagline, category, moods, place_id, date, start_time, end_time, capacity, plus_one, image, image_alt, gallery, description, included, bring, meeting_point, offers, expect, food, group_type, shabbat, near_transit, status, seed_joined) values ('stars-ramon', (select id from public.profiles where sample_key = 'uri'), 'לילה של כוכבים במצפה רמון', 'טלסקופ גדול, שמיים חשוכים ותרמוס קפה. שביל החלב כמו שלא ראיתם.', 'nature', array['understand', 'talk']::text[], 'ramon-stars', '2027-01-16', '19:30', '21:30', 8, true, 'https://images.unsplash.com/photo-1662960126803-02048050f381', 'שובל כוכבים מעל צוקי המכתש בלילה', '[{"src":"https://images.unsplash.com/photo-1652813738417-8a9437dfa98c","alt":"קניון במכתש רמון"},{"src":"https://images.unsplash.com/photo-1662960158185-d7bfeb96db7e","alt":"הר ארדון תחת שמי כוכבים"}]'::jsonb, 'אורי מביא טלסקופ שאפשר להתאים לגובה של כיסא גלגלים, ומכסים ושמיכות לכולם. מסתכלים על שבתאי, על צבר הפליאדות ועל שביל החלב, ומקשיבים לסיפורים שהיוונים, הבדואים והנווטים סיפרו על הכוכבים.', array['טלסקופ מתכוונן לגובה', 'קפה ושוקו חם', 'כיסאות ושמיכות']::text[], array['מעיל חם', 'כובע']::text[], 'חניון התצפית, 5 דקות ממרכז מצפה רמון', array['leave_anytime', 'transport']::text[], '{"schedule":[{"time":"19:15","text":"הסעה יוצאת ממרכז המבקרים (למי שנרשם)"},{"time":"19:30","text":"מתיישבים, העיניים מתרגלות לחושך (10 דקות)"},{"time":"19:45","text":"סיור בשמיים עם פנס לייזר"},{"time":"20:15","text":"תורות בטלסקופ, קפה חם"},{"time":"21:15","text":"סיפור אחרון וחזרה"}],"noise":"low","noiseNote":"שקט מוחלט, מדברים בחצי קול.","crowd":"low","crowdNote":"8 אנשים על משטח גדול.","quietCorner":"אפשר לשבת ברכב החם או על כיסא מעט בצד. אורי משאיר פנס אדום ליד כל אחד."}'::jsonb, null, 'mixed', true, false, 'published', 0);
insert into public.experiences (id, host_id, title, tagline, category, moods, place_id, date, start_time, end_time, capacity, plus_one, image, image_alt, gallery, description, included, bring, meeting_point, offers, expect, food, group_type, shabbat, near_transit, status, seed_joined) values ('wheelchair-basketball', (select id from public.profiles where sample_key = 'yossi'), 'כדורסל בכיסא גלגלים: אימון ראשון', 'לא משנה אם אתם בכיסא או לא. כולם יושבים, כולם משחקים.', 'sport', array['live', 'understand']::text[], 'beit-halochem', '2027-01-24', '18:00', '19:30', 12, true, '/images/wheelchair-basketball.jpg', 'שחקנים ושחקניות בכיסאות גלגלים זורקים לסל באולם ספורט', '[]'::jsonb, 'יוסי והחבר''ה מהקבוצה מלמדים איך מתמרנים בכיסא ספורט, איך מוסרים ואיך זורקים לסל מישיבה. בחצי השני משחקים משחק קצר וצוחקים הרבה. אפשר להביא חבר או בן משפחה, גם הם יושבים בכיסא.', array['כיסאות ספורט להשאלה', 'חימום ותרגילי כדור', 'משחק קצר וכיפי בסוף']::text[], array['בגדים נוחים', 'בקבוק מים']::text[], 'הכניסה לאולם הספורט', array['leave_anytime']::text[], '{"schedule":[{"time":"18:00","text":"מתאימים לכל אחד כיסא ספורט"},{"time":"18:15","text":"חימום ותרגילי תמרון"},{"time":"18:40","text":"מסירות וזריקות לסל"},{"time":"19:00","text":"משחק קצר, בלי ניקוד רציני"}],"noise":"medium","noiseNote":"כדורים על הפרקט וצעקות שמחה. אין שריקות חזקות.","crowd":"medium","crowdNote":"12 אנשים על מגרש מלא. אף אחד לא נדחק.","quietCorner":"יציע קטן ליד היציאה, אפשר לשבת שם מתי שרוצים."}'::jsonb, null, 'men', false, true, 'published', 0);
insert into public.experiences (id, host_id, title, tagline, category, moods, place_id, date, start_time, end_time, capacity, plus_one, image, image_alt, gallery, description, included, bring, meeting_point, offers, expect, food, group_type, shabbat, near_transit, status, seed_joined) values ('eilat-observatory', (select id from public.profiles where sample_key = 'keren'), 'בוקר מתחת לים באילת', 'דגים צבעוניים, אלמוגים, ושקט כחול. בלי להירטב.', 'nature', array['live', 'talk']::text[], 'eilat-observatory', '2027-01-31', '09:00', '11:30', 10, true, 'https://images.unsplash.com/photo-1620651225164-1d501d121c71', 'המצפה התת־ימי בתוך מפרץ אילת', '[{"src":"https://images.unsplash.com/photo-1588784695369-d5412c1bdd18","alt":"מפרץ אילת מלמעלה"},{"src":"https://images.unsplash.com/photo-1599842924676-1998d0ef349a","alt":"הרי אילת מעל המפרץ"}]'::jsonb, 'קרן, ביולוגית ימית, לוקחת אותנו למטה, לחלונות שמול השונית. היא מספרת מי זה מי בין הדגים, ואחר כך יושבים לקפה בטיילת עם נוף להרי אדום.', array['כניסה למצפה (מחיר קבוצתי)', 'הדרכה של ביולוגית ימית', 'קפה בטיילת']::text[], array['כובע', 'משקפי שמש']::text[], 'קופות המצפה התת־ימי, חוף האלמוגים', array['leave_anytime', 'captions']::text[], '{"schedule":[{"time":"09:00","text":"נפגשים בקופות לפני שהקבוצות הגדולות מגיעות"},{"time":"09:15","text":"יורדים במעלית לחלונות התת־ימיים"},{"time":"10:00","text":"סיור קצר באקווריום הכרישים"},{"time":"10:45","text":"קפה בטיילת"}],"noise":"low","noiseNote":"שקט, כמו במוזיאון. מוזיקה רכה ברקע.","crowd":"medium","crowdNote":"בבוקר כמעט ריק. אחרי 10:30 מגיעות קבוצות.","quietCorner":"החלון הצפוני בקומה התחתונה, תמיד הכי ריק."}'::jsonb, null, 'families', false, true, 'published', 0);
insert into public.experiences (id, host_id, title, tagline, category, moods, place_id, date, start_time, end_time, capacity, plus_one, image, image_alt, gallery, description, included, bring, meeting_point, offers, expect, food, group_type, shabbat, near_transit, status, seed_joined) values ('jerusalem-photo-walk', (select id from public.profiles where sample_key = 'amit'), 'צילום בשעת הזהב על חומות ירושלים', 'סדנת צילום קטנה בטלפון, באבן ירושלמית ובאור הכי יפה של היום.', 'photo', array['live']::text[], 'jerusalem-walls', '2027-01-19', '15:30', '17:15', 8, true, 'https://images.unsplash.com/photo-1575667456742-4269014e68aa', 'חומות העיר העתיקה באור זהב', '[{"src":"https://images.unsplash.com/photo-1767873806373-8004ffdc35ca","alt":"חומות ירושלים ומגדל דוד"}]'::jsonb, 'לא צריך לדעת כלום על צילום. עמית מלמד שלושה טריקים פשוטים לאור, צל ומסגור, ואז כל אחד יוצא לצלם בקצב שלו. בסוף יושבים, מראים תמונה אחת שאוהבים ומספרים למה.', array['3 טריקים פשוטים לצילום בטלפון', 'מסלול נגיש שנבדק מראש', 'סבב תמונות בסוף']::text[], array['טלפון טעון', 'כובע']::text[], 'כיכר צה"ל, ליד שער יפו', array['leave_anytime']::text[], '{"schedule":[{"time":"15:30","text":"נפגשים בכיכר צה\"ל, 3 טריקים בצילום"},{"time":"15:50","text":"מצלמים לאורך החומה, עם עצירות"},{"time":"16:30","text":"שעת הזהב: כל אחד מצלם בקצב שלו"},{"time":"16:50","text":"יושבים בספסלים, כל אחד מראה תמונה אחת"}],"noise":"medium","noiseNote":"רחוב עירוני: רכבת קלה ותיירים. בלי רעשים פתאומיים.","crowd":"medium","crowdNote":"ליד שער יפו יש תנועה. אחרי 100 מטר נרגע.","quietCorner":"גן קטן מאחורי מגדל דוד, עם ספסלים בצל."}'::jsonb, null, 'mixed', false, true, 'published', 0);
insert into public.experiences (id, host_id, title, tagline, category, moods, place_id, date, start_time, end_time, capacity, plus_one, image, image_alt, gallery, description, included, bring, meeting_point, offers, expect, food, group_type, shabbat, near_transit, status, seed_joined) values ('concert-jerusalem', (select id from public.profiles where sample_key = 'shiran'), 'הופעה בתיאטרון ירושלים, ביחד בשורה הנגישה', 'ערב מוזיקה ישראלית חיה, עם קבוצה קטנה ומקומות שמורים.', 'music', array['live']::text[], 'jerusalem-theatre', '2027-01-21', '20:00', '22:30', 6, true, 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7', 'קהל מול במה מוארת בהופעה', '[{"src":"https://images.unsplash.com/photo-1540039155733-5bb30b53aa14","alt":"אורות במה בהופעה"}]'::jsonb, 'שירן שמרה לנו מקומות בשורה הנגישה, עם מושבים לבני משפחה וחברים לידנו. נפגשים חצי שעה לפני בלובי, נכנסים לפני העומס, ואחרי ההופעה מי שרוצה ממשיך לקפה ליד.', array['מקומות שמורים בשורה הנגישה', 'כניסה מוקדמת לפני העומס', 'אטמי אוזניים למי שצריך']::text[], array['כרטיס (יישלח אליכם)', 'מצב רוח טוב']::text[], 'הלובי של התיאטרון, ליד הקופות', array['leave_anytime', 'captions']::text[], '{"schedule":[{"time":"19:30","text":"נפגשים בלובי, מקבלים כרטיסים ואטמים"},{"time":"19:40","text":"נכנסים לאולם לפני כולם"},{"time":"20:00","text":"ההופעה (כשעה וחצי, בלי הפסקה)"},{"time":"21:45","text":"מי שרוצה ממשיך לקפה ליד"}],"noise":"high","noiseNote":"מוזיקה חזקה ומחיאות כפיים. יש תאורת במה מהבהבת בכמה שירים.","crowd":"high","crowdNote":"אולם מלא, אבל השורה שלנו מרווחת וקרובה ליציאה.","quietCorner":"הלובי העליון שקט לאורך כל ההופעה. אפשר לצאת ולחזור."}'::jsonb, null, 'mixed', false, true, 'published', 0);
insert into public.experiences (id, host_id, title, tagline, category, moods, place_id, date, start_time, end_time, capacity, plus_one, image, image_alt, gallery, description, included, bring, meeting_point, offers, expect, food, group_type, shabbat, near_transit, status, seed_joined) values ('beach-telaviv', (select id from public.profiles where sample_key = 'guy'), 'בוקר בים: נכנסים למים ביחד', 'כיסאות חוף עם גלגלי בלון, מצילים שמכירים אותנו, וקפה על החול.', 'sport', array['live', 'understand']::text[], 'gordon-beach', '2027-02-05', '08:30', '11:00', 10, true, 'https://images.unsplash.com/photo-1787587162815-53481647f80d', 'כיסאות חוף נגישים עם גלגלים גדולים, מתחת לסוכך קש', '[{"src":"https://images.unsplash.com/photo-1500990702037-7620ccb6a60a","alt":"חוף תל אביב וקו הבניינים"},{"src":"https://images.unsplash.com/photo-1528984063924-226bc3e4be1a","alt":"טיילת תל אביב עם דקלים"}]'::jsonb, 'גיא מחכה עם כיסאות חוף מיוחדים שנוסעים על החול ונכנסים למים. מי שרוצה נכנס לטבול, מי שרוצה יושב על קו המים עם הרגליים בים. אחר כך קפה ובורקס מתחת לסוכך.', array['כיסאות חוף עם גלגלי בלון', 'ליווי של מציל במים', 'קפה ובורקס']::text[], array['בגד ים', 'מגבת', 'בגדים להחלפה']::text[], 'הכניסה לחוף גורדון, ליד המקלחות הנגישות', array['leave_anytime']::text[], '{"schedule":[{"time":"08:30","text":"נפגשים בכניסה לחוף, מתאימים כיסאות"},{"time":"08:50","text":"יורדים לקו המים בשביל הקשיח"},{"time":"09:00","text":"מים: טובלים, צפים או סתם יושבים"},{"time":"10:15","text":"קפה ובורקס מתחת לסוכך"}],"noise":"medium","noiseNote":"גלים, שחפים, ולפעמים מגפון של המציל.","crowd":"medium","crowdNote":"בבוקר חורפי החוף כמעט ריק.","quietCorner":"הסוכך שלנו, עם כיסאות ומים קרים."}'::jsonb, array['kosher', 'vegetarian']::text[], 'mixed', false, true, 'published', 0);
insert into public.experiences (id, host_id, title, tagline, category, moods, place_id, date, start_time, end_time, capacity, plus_one, image, image_alt, gallery, description, included, bring, meeting_point, offers, expect, food, group_type, shabbat, near_transit, status, seed_joined) values ('handcycle-yarkon', (select id from public.profiles where sample_key = 'avigail'), 'רכיבה בטנדם ובאופני יד בפארק הירקון', 'בוקר של רוח בפנים ושבילים שטוחים. יש אופניים לכל אחד.', 'sport', array['live']::text[], 'yarkon-park', '2027-01-29', '08:00', '10:00', 8, true, 'https://images.unsplash.com/photo-1604334746199-debd6ea55e51', 'נחל הירקון בין עצי אקליפטוס', '[{"src":"https://images.unsplash.com/photo-1622025663225-86f95e0a294d","alt":"האגם בפארק הירקון"}]'::jsonb, 'אביגיל מביאה אופני טנדם (שניים על אופניים אחד), אופני יד ואופניים רגילים. רוכבים סיבוב של 6 ק"מ סביב האגם בקצב נינוח, עוצרים לקפה באמצע, וחוזרים עם חיוך.', array['אופני טנדם, אופני יד ואופניים רגילים', 'קסדות', 'עצירת קפה באמצע']::text[], array['נעליים סגורות', 'משקפי שמש']::text[], 'החניון ליד האגם, פארק הירקון', array['leave_anytime']::text[], '{"schedule":[{"time":"08:00","text":"מתאימים אופניים וקסדות"},{"time":"08:20","text":"סיבוב ניסיון קצר סביב החניון"},{"time":"08:30","text":"רכיבה לאורך הנחל, 3 ק\"מ"},{"time":"09:10","text":"קפה בקיוסק, וחזרה באותו שביל"}],"noise":"low","noiseNote":"ציפורים ופעמונים של אופניים.","crowd":"medium","crowdNote":"בבוקר יש רצים ורוכבים, אבל השביל רחב.","quietCorner":"הקיוסק באמצע הדרך, עם ספסלים בצל. אפשר לחכות שם לקבוצה."}'::jsonb, null, 'women', false, true, 'published', 0);
insert into public.experiences (id, host_id, title, tagline, category, moods, place_id, date, start_time, end_time, capacity, plus_one, image, image_alt, gallery, description, included, bring, meeting_point, offers, expect, food, group_type, shabbat, near_transit, status, seed_joined) values ('haifa-morning', (select id from public.profiles where sample_key = 'samah'), 'קפה ונוף בטיילת לואי', 'הליכה שטוחה מעל הגנים הבהאיים, ואז קפה עם כל המפרץ מתחת.', 'talk', array['talk', 'understand']::text[], 'louis-promenade', '2027-01-30', '10:00', '11:45', 8, true, 'https://images.unsplash.com/photo-1758555835979-a154432f4caa', 'הגנים הבהאיים בחיפה מעל העיר והנמל', '[{"src":"https://images.unsplash.com/photo-1769457776474-1849613ff845","alt":"נוף לים מחיפה בשקיעה"}]'::jsonb, 'סמאח פותחת עם כמה שאלות קלות ("מה הדבר הכי טוב שאכלתם השבוע?") ומשם זה זורם. הולכים 600 מטר שטוחים לאורך הטיילת ומתיישבים בקפה בקצה. הקפה הראשון עלינו.', array['קפה ראשון', 'שולחן שמור עם נוף', 'שאלות פתיחה קלילות']::text[], array['רק את עצמכם']::text[], 'תחילת טיילת לואי, שדרות יפה נוף', array['leave_anytime']::text[], '{"schedule":[{"time":"10:00","text":"נפגשים בתחילת הטיילת"},{"time":"10:10","text":"הליכה איטית עם עצירות נוף"},{"time":"10:30","text":"מתיישבים לקפה ושיחה"}],"noise":"low","noiseNote":"שקט, רק ציפורים ומעט תנועה ברחוב.","crowd":"low","crowdNote":"בבוקר יום חול כמעט ריק.","quietCorner":"ספסל אבן בסוף הטיילת, מול הים."}'::jsonb, null, 'mixed', true, true, 'published', 0);
insert into public.experiences (id, host_id, title, tagline, category, moods, place_id, date, start_time, end_time, capacity, plus_one, image, image_alt, gallery, description, included, bring, meeting_point, offers, expect, food, group_type, shabbat, near_transit, status, seed_joined) values ('jam-bat-galim', (select id from public.profiles where sample_key = 'roi'), 'ג''אם אקוסטי בשקיעה בבת גלים', 'גיטרות, דרבוקה ושירים שכולם מכירים, מול הים של חיפה.', 'music', array['talk', 'live']::text[], 'bat-galim', '2027-02-06', '16:00', '18:00', 12, true, 'https://images.unsplash.com/photo-1769457776474-1849613ff845', 'חומת אבן ודקלים מעל הים בשקיעה', '[{"src":"https://images.unsplash.com/photo-1758555835979-a154432f4caa","alt":"הגנים הבהאיים מעל חיפה"}]'::jsonb, 'רועי מביא גיטרות, דרבוקה ושירון. לא צריך לדעת לנגן או לשיר טוב. שרים שירים שכולם מכירים, מנגנים עם מה שיש, ורואים את השמש שוקעת בים.', array['כלי נגינה להשאלה', 'שירון מודפס בגופן גדול', 'תה וביסקוויטים']::text[], array['מעיל (רוח מהים)', 'כלי נגינה, אם יש']::text[], 'הספסלים מול חוף בת גלים', array['leave_anytime', 'captions']::text[], '{"schedule":[{"time":"16:00","text":"מתיישבים במעגל על הספסלים"},{"time":"16:15","text":"שירים קלים לחימום"},{"time":"16:45","text":"בקשות: כל אחד בוחר שיר"},{"time":"17:00","text":"שקיעה, שיר אחרון ביחד"}],"noise":"medium","noiseNote":"מוזיקה אקוסטית, בלי מגברים. דרבוקה בשקט.","crowd":"low","crowdNote":"מעגל פתוח על טיילת רחבה.","quietCorner":"ספסל 40 מטר דרומה, עדיין שומעים בעדינות."}'::jsonb, array['kosher', 'vegetarian', 'nut_free', 'sesame_free']::text[], 'mixed', true, true, 'published', 0);
insert into public.experiences (id, host_id, title, tagline, category, moods, place_id, date, start_time, end_time, capacity, plus_one, image, image_alt, gallery, description, included, bring, meeting_point, offers, expect, food, group_type, shabbat, near_transit, status, seed_joined) values ('golan-wine', (select id from public.profiles where sample_key = 'gali'), 'ערב יין ושיחות בכרם בגולן', 'שולחן עץ ארוך, יין מקומי, גבינות, ונוף שעוצר את השיחה. לפעמים.', 'food', array['talk']::text[], 'golan-winery', '2027-02-04', '17:00', '20:00', 10, true, 'https://images.unsplash.com/photo-1681218710901-7efab04a82ab', 'גבעות הגולן בשעת ערב', '[{"src":"https://images.unsplash.com/photo-1554558424-4a02a6451c4b","alt":"שדה פריחה ברמת הגולן"}]'::jsonb, 'יושבים בפרגולה מול רכסי הגולן, טועמים שלושה יינות של המשפחה עם גבינות ולחם מקומי. גלי דואגת שאף אחד לא יישאר בצד, ושהשיחה תמיד תמצא את הדרך. מי שלא שותה יין מקבל מיץ ענבים מהכרם.', array['טעימה של 3 יינות (או מיץ ענבים)', 'פלטת גבינות ולחם', 'נוף לגולן בשקיעה']::text[], array['נהג תורן או מלווה']::text[], 'החניה של היקב, קצרין', array['leave_anytime', 'transport']::text[], '{"schedule":[{"time":"16:30","text":"הסעה יוצאת מקצרין (למי שנרשם)"},{"time":"17:00","text":"מתיישבים בפרגולה, יין ראשון"},{"time":"17:30","text":"גבינות, לחם ויין שני"},{"time":"18:30","text":"יין שלישי ושיחה חופשית"}],"noise":"low","noiseNote":"רק שיחות ורוח בגפנים.","crowd":"low","crowdNote":"שולחן אחד ארוך, עם מקום לכיסא גלגלים בקצה.","quietCorner":"ספסל בקצה הכרם, מול הנוף."}'::jsonb, array['vegetarian']::text[], 'mixed', false, false, 'published', 0);
insert into public.experiences (id, host_id, title, tagline, category, moods, place_id, date, start_time, end_time, capacity, plus_one, image, image_alt, gallery, description, included, bring, meeting_point, offers, expect, food, group_type, shabbat, near_transit, status, seed_joined) values ('gamla-vultures', (select id from public.profiles where sample_key = 'yonatan'), 'הנשרים של גמלא, בשביל הנגיש', 'קילומטר סלול בין פרחים, ואז נשרים שעוברים מעל הראש.', 'nature', array['live', 'understand']::text[], 'gamla', '2027-02-13', '09:30', '12:00', 10, true, 'https://images.unsplash.com/photo-1554558424-4a02a6451c4b', 'שדה פריחה ירוק וצהוב ברמת הגולן', '[{"src":"https://images.unsplash.com/photo-1464979834326-b695d5e187e6","alt":"נחל ואבנים בין צמחייה"},{"src":"https://images.unsplash.com/photo-1681218710901-7efab04a82ab","alt":"גבעות הגולן"}]'::jsonb, 'יונתן מוביל בשביל הסלול אל תצפית הנשרים. בדרך עוצרים להריח את הפריחה, ובתצפית יש משקפות לכולם. מי שרוצה ממשיך עוד 300 מטר לתצפית על המפל.', array['משקפות לכולם', 'מדריך טבע', 'קפה ותמרים בתצפית']::text[], array['כובע', 'מעיל קל']::text[], 'מרכז המבקרים של שמורת גמלא', array['leave_anytime']::text[], '{"schedule":[{"time":"09:30","text":"נפגשים במרכז המבקרים"},{"time":"09:45","text":"הליכה בשביל הסלול (1 ק\"מ, 30 דקות)"},{"time":"10:20","text":"תצפית הנשרים, משקפות וקפה"},{"time":"11:15","text":"חזרה בקצב שלכם"}],"noise":"low","noiseNote":"שקט של שמורה. רוח וציפורים.","crowd":"low","crowdNote":"בחורף מעט מבקרים.","quietCorner":"הספסל המקורה באמצע השביל."}'::jsonb, array['kosher', 'vegetarian', 'gluten_free', 'nut_free', 'sesame_free', 'lactose_free']::text[], 'mixed', true, false, 'published', 0);
insert into public.experiences (id, host_id, title, tagline, category, moods, place_id, date, start_time, end_time, capacity, plus_one, image, image_alt, gallery, description, included, bring, meeting_point, offers, expect, food, group_type, shabbat, near_transit, status, seed_joined) values ('hula-cranes', (select id from public.profiles where sample_key = 'adi'), 'עגורים באגמון החולה', 'עשרות אלפי עגורים, עגלה חשמלית עם רמפה, ותרמוס קפה.', 'nature', array['understand', 'talk']::text[], 'hula', '2027-01-17', '07:30', '10:00', 10, true, 'https://images.unsplash.com/photo-1608637765750-6b77adacfcac', 'קרני שמש מבעד לעננים מעל העמק', '[{"src":"https://images.unsplash.com/photo-1697747245806-6aa4b6565a54","alt":"עץ בודד על גבעה בגליל"}]'::jsonb, 'עדי לוקחת אותנו בעגלה חשמלית עם רמפה לכיסא גלגלים, לאורך השביל המעגלי של האגמון. עוצרים במצפורים המקורים, ומחכים לרגע שבו להקת עגורים ממריאה ביחד.', array['נסיעה בעגלה חשמלית נגישה', 'משקפות', 'קפה ועוגה']::text[], array['בגדים חמים', 'מצלמה או טלפון']::text[], 'מרכז המבקרים של אגמון החולה', array['leave_anytime', 'captions']::text[], '{"schedule":[{"time":"07:30","text":"נפגשים במרכז המבקרים, עולים לעגלה"},{"time":"07:45","text":"נסיעה איטית בשביל, עם עצירות"},{"time":"08:30","text":"המצפור הגדול: משקפות וקפה"},{"time":"09:30","text":"חזרה למרכז המבקרים"}],"noise":"medium","noiseNote":"קולות עגורים. כשלהקה ממריאה, זה חזק לכמה שניות. עדי תזהיר לפני.","crowd":"low","crowdNote":"עגלה של 10 ומצפורים מרווחים.","quietCorner":"המצפור הקטן, 100 מטר מהגדול."}'::jsonb, array['kosher', 'vegetarian', 'gluten_free']::text[], 'mixed', false, false, 'published', 0);
insert into public.experiences (id, host_id, title, tagline, category, moods, place_id, date, start_time, end_time, capacity, plus_one, image, image_alt, gallery, description, included, bring, meeting_point, offers, expect, food, group_type, shabbat, near_transit, status, seed_joined) values ('yoga-kinneret', (select id from public.profiles where sample_key = 'lior'), 'יוגה עדינה בזריחה על הכנרת', 'נשימות, תנועה רכה ושקט מוחלט. אפשר הכל גם בישיבה.', 'sport', array['understand', 'talk']::text[], 'kinneret-beach', '2027-02-14', '06:30', '08:00', 10, true, 'https://images.unsplash.com/photo-1678134017317-4edd53da833d', 'הכנרת והארבל ביום בהיר', '[{"src":"https://images.unsplash.com/photo-1696271929832-6a91a90b5884","alt":"כלב שירות עם וסט ירוק"},{"src":"https://images.unsplash.com/photo-1544367567-0f2fcb009e0b","alt":"תרגול יוגה מול השקיעה"}]'::jsonb, 'ליאור מנחה תרגול של שעה שמתאים לכל גוף: על מזרן, על כיסא או בכיסא גלגלים. אין תנוחות מסובכות, רק נשימה, מתיחות רכות והשמש שעולה מעל הגולן. כלבי שירות וכלבים טיפוליים מוזמנים לשכב לידנו.', array['תרגול מותאם לכל גוף', 'מזרנים, כיסאות וכריות', 'תה חם בסוף']::text[], array['שמיכה', 'בגדים חמים ונוחים']::text[], 'המדשאה בחוף סירונית, טבריה', array['leave_anytime']::text[], '{"schedule":[{"time":"06:30","text":"מתמקמים על הדשא, כל אחד איפה שנוח לו"},{"time":"06:40","text":"נשימות ותנועה רכה"},{"time":"07:30","text":"שכיבה והקשבה לזריחה"},{"time":"07:45","text":"תה חם ביחד"}],"noise":"low","noiseNote":"שקט. רק מים וציפורים. ליאור מדברת בקול רך.","crowd":"low","crowdNote":"כמעט אין אף אחד בחוף בשעה הזאת.","quietCorner":"כל הדשא הוא פינה שקטה. אפשר גם לשבת על הספסל ליד המים."}'::jsonb, null, 'women', false, false, 'published', 0);
insert into public.experiences (id, host_id, title, tagline, category, moods, place_id, date, start_time, end_time, capacity, plus_one, image, image_alt, gallery, description, included, bring, meeting_point, offers, expect, food, group_type, shabbat, near_transit, status, seed_joined) values ('jaffa-cafe', (select id from public.profiles where sample_key = 'maya'), 'בוקר של קפה, רוגלך ובמבה ביפו', 'שולחן עץ אחד, 6 אנשים, קפה טוב ושאלות שפותחות את הלב.', 'talk', array['talk', 'understand']::text[], 'jaffa-cafe', '2027-01-22', '10:00', '11:30', 6, true, '/images/jaffa-cafe-bamba.jpg', 'שולחן עץ בבית קפה עם קפה, תה, רוגלך ושקית במבה', '[{"src":"https://images.unsplash.com/photo-1656527922321-137882db0cec","alt":"סמטת אבן ביפו העתיקה"},{"src":"https://images.unsplash.com/photo-1588867371535-5c8405e99749","alt":"יפו העתיקה בשקיעה"}]'::jsonb, 'מאיה פותחת עם כמה שאלות קלות ("מה הדבר הכי טוב שאכלתם השבוע?") ומשם זה זורם. אין נושא, אין תוכנית. רק קבוצה קטנה בחצר שקטה, קפה, רוגלך חם ושקית במבה באמצע השולחן.', array['קפה ראשון ורוגלך', 'שולחן שמור בחצר השקטה', 'שאלות פתיחה קלילות']::text[], array['רק את עצמכם']::text[], 'כיכר השעון ביפו, ליד מגדל השעון', array['leave_anytime']::text[], '{"schedule":[{"time":"10:00","text":"נפגשים בכיכר השעון, הולכים 4 דקות לקפה"},{"time":"10:10","text":"מזמינים, מתיישבים בחצר"},{"time":"10:20","text":"שאלת פתיחה אחת, ומשם השיחה זורמת"},{"time":"11:15","text":"מי שרוצה ממשיך לטיילת"}],"noise":"low","noiseNote":"מוזיקה נמוכה וציפורים בחצר. אפשר לדבר בלי להרים קול.","crowd":"low","crowdNote":"שולחן אחד שלנו, ועוד 3 שולחנות בחצר.","quietCorner":"ספסל אבן בפינת החצר, ליד העציצים."}'::jsonb, array['kosher', 'vegetarian']::text[], 'mixed', false, true, 'published', 0);
insert into public.experiences (id, host_id, title, tagline, category, moods, place_id, date, start_time, end_time, capacity, plus_one, image, image_alt, gallery, description, included, bring, meeting_point, offers, expect, food, group_type, shabbat, near_transit, status, seed_joined) values ('dog-meetup', (select id from public.profiles where sample_key = 'neta'), 'מפגש כלבים ובעלים בפארק הירקון', 'כלבים משחקים, בעלים מדברים. כלבי שירות וכלבים טיפוליים מוזמנים במיוחד.', 'talk', array['understand', 'talk']::text[], 'yarkon-dog-park', '2027-01-23', '08:30', '10:00', 12, true, '/images/dog-park-meetup.jpg', 'אנשים וכלבים בגינת כלבים, אחד מהם בכיסא גלגלים ואחת עם פרוטזה', '[{"src":"/images/labrador-yarkon-park.jpg","alt":"בחור משחק בכדור עם לברדור בפארק הירקון"},{"src":"https://images.unsplash.com/photo-1622025663225-86f95e0a294d","alt":"האגם בפארק הירקון"}]'::jsonb, 'נטע ולואי (לברדור וכלב שירות) מחכים בגינת הכלבים. הכלבים משחקים, ואנחנו יושבים על הכיסאות עם קפה. אין צורך להביא כלב: מי שאין לו מקבל לליטוף את לואי ואת החברים שלו. בסוף נטע נותנת טיפ קטן אחד באילוף.', array['קפה ועוגיות (גם לכלבים)', 'כיסאות בצל', 'טיפ אילוף קצר']::text[], array['רצועה ושקיות לכלב', 'מים לכלב']::text[], 'שער גינת הכלבים, ליד גני יהושע', array['leave_anytime']::text[], '{"schedule":[{"time":"08:30","text":"נפגשים בשער, הכלבים נכנסים לשחק"},{"time":"08:45","text":"קפה על הכיסאות, הכרות דרך הכלבים"},{"time":"09:30","text":"טיפ אילוף קצר מנטע"},{"time":"09:45","text":"סיבוב קצר באגם, למי שרוצה"}],"noise":"medium","noiseNote":"נביחות מדי פעם, בעיקר כשכלב חדש נכנס.","crowd":"medium","crowdNote":"הגינה גדולה ומרווחת. בבוקר רק הקבוצה שלנו ועוד כמה שכנים.","quietCorner":"הספסלים בצד הצפוני, מחוץ לגדר, עדיין רואים את הכלבים."}'::jsonb, array['kosher', 'vegetarian', 'gluten_free', 'nut_free']::text[], 'families', true, true, 'published', 0);
insert into public.experiences (id, host_id, title, tagline, category, moods, place_id, date, start_time, end_time, capacity, plus_one, image, image_alt, gallery, description, included, bring, meeting_point, offers, expect, food, group_type, shabbat, near_transit, status, seed_joined) values ('galilee-family-hike', (select id from public.profiles where sample_key = 'alon'), 'טיול משפחות בין הכלניות בגליל', 'דרך עפר רחבה, גבעות ירוקות, פיקניק ועצירה לכל כלנית. בקצב של הילד הכי קטן.', 'nature', array['live', 'understand']::text[], 'anemone-trail', '2027-02-19', '09:30', '12:30', 12, true, '/images/galilee-family-hike.jpg', 'משפחות מטיילות בשביל עפר בגליל, אבא עם פרוטזה הולך יד ביד עם הבת שלו', '[{"src":"https://images.unsplash.com/photo-1697747245806-6aa4b6565a54","alt":"עץ בודד על גבעה בגליל"},{"src":"https://images.unsplash.com/photo-1464979834326-b695d5e187e6","alt":"נחל ואבנים בין צמחייה"}]'::jsonb, 'אלון מוביל טיול של 3 ק"מ על דרך עפר רחבה ומתונה, עם ילדים, סבים, עגלות וכלבים. עוצרים לחפש כלניות, לשחק ב"מי רואה ראשון", ולפיקניק גדול מתחת לאלון. זה הטיול המושלם לפלוס אחד: בן או בת זוג, ילדים, אחיינים.', array['פיקניק: פיתות, חומוס, ירקות ופירות', 'דף משימות לילדים', 'מקלות הליכה להשאלה']::text[], array['נעליים נוחות', 'כובע ומים', 'שמיכת פיקניק']::text[], 'חניון השביל, ליד מושב ציפורי', array['leave_anytime']::text[], '{"schedule":[{"time":"09:30","text":"נפגשים בחניון, כל משפחה מציגה את עצמה במשפט"},{"time":"09:45","text":"הליכה של 1.5 ק\"מ עם עצירות"},{"time":"10:45","text":"פיקניק גדול בצל, משחקים לילדים"},{"time":"11:45","text":"חוזרים באותה דרך, בקצב שלכם"}],"noise":"low","noiseNote":"צחוקים של ילדים וציפורים. בלי רעשים פתאומיים.","crowd":"low","crowdNote":"כמה משפחות בשביל רחב. כל אחת הולכת בקצב שלה.","quietCorner":"ספסל עץ בפינת הפיקניק, קצת מעל השביל."}'::jsonb, array['kosher', 'vegetarian', 'nut_free', 'lactose_free']::text[], 'families', false, false, 'published', 0);
insert into public.experiences (id, host_id, title, tagline, category, moods, place_id, date, start_time, end_time, capacity, plus_one, image, image_alt, gallery, description, included, bring, meeting_point, offers, expect, food, group_type, shabbat, near_transit, status, seed_joined) values ('campfire-desert', (select id from public.profiles where sample_key = 'daniel'), 'מדורה, גיטרה ופיתות במדבר', 'ערב חורף בחניון לילה, אש, פיתות חמות ושמיים מלאים כוכבים.', 'food', array['understand', 'talk']::text[], 'havarim-camp', '2027-01-28', '17:00', '20:30', 10, true, '/images/desert-campfire.jpg', 'חברים יושבים סביב מדורה במדבר בלילה, אחד מנגן בגיטרה', '[{"src":"https://images.unsplash.com/photo-1648583167536-26a079b9029d","alt":"נוף מדבר צין"},{"src":"https://images.unsplash.com/photo-1633088926847-435cdb7e76da","alt":"רכסי הרים בנגב"}]'::jsonb, 'דניאל מדליק מדורה בפינה הכי מוגנת ברוח, ומראה איך מכינים פיתות על סאג''. כל אחד מכין את שלו, ממלאים בלאבנה, זעתר וירקות. אחר כך גיטרה, תה על האש, ושמיים שנראים רק במדבר.', array['פיתות על סאג'' שמכינים לבד', 'מזרנים ושמיכות ליד המדורה', 'תה על האש']::text[], array['מעיל חם', 'פנס קטן']::text[], 'חניון חווארים, כביש 40', array['leave_anytime', 'transport']::text[], '{"schedule":[{"time":"16:30","text":"הסעה יוצאת ממדרשת בן־גוריון (למי שנרשם)"},{"time":"17:00","text":"נפגשים בחניה, 80 מטר לפינת המדורה"},{"time":"17:15","text":"מדליקים אש ואופים פיתות"},{"time":"18:15","text":"אוכלים, תה, גיטרה ושיחות"},{"time":"20:00","text":"מכבים את האש וחוזרים"}],"noise":"low","noiseNote":"פצפוץ של אש וגיטרה שקטה. לפעמים ענף מתפצח, זה כל ההפתעות.","crowd":"low","crowdNote":"10 אנשים בחניון גדול ופתוח.","quietCorner":"מזרן ושמיכה בצד, 30 מטר מהמדורה, מול הכוכבים."}'::jsonb, array['kosher', 'vegetarian', 'nut_free', 'sesame_free', 'lactose_free']::text[], 'men', false, false, 'published', 0);

-- מי כבר מגיע (משתתפים לדוגמה)
insert into public.participants (experience_id, profile_id) values ('sunset-ramon', (select id from public.profiles where sample_key = 'm1'));
insert into public.participants (experience_id, profile_id) values ('sunset-ramon', (select id from public.profiles where sample_key = 'm6'));
insert into public.participants (experience_id, profile_id) values ('sunset-ramon', (select id from public.profiles where sample_key = 'm11'));
insert into public.participants (experience_id, profile_id) values ('sunset-ramon', (select id from public.profiles where sample_key = 'm2'));
insert into public.participants (experience_id, profile_id) values ('sunset-ramon', (select id from public.profiles where sample_key = 'm7'));
insert into public.participants (experience_id, profile_id) values ('sunset-ramon', (select id from public.profiles where sample_key = 'm12'));
insert into public.participants (experience_id, profile_id) values ('stars-ramon', (select id from public.profiles where sample_key = 'm10'));
insert into public.participants (experience_id, profile_id) values ('stars-ramon', (select id from public.profiles where sample_key = 'm1'));
insert into public.participants (experience_id, profile_id) values ('stars-ramon', (select id from public.profiles where sample_key = 'm6'));
insert into public.participants (experience_id, profile_id) values ('stars-ramon', (select id from public.profiles where sample_key = 'm11'));
insert into public.participants (experience_id, profile_id) values ('stars-ramon', (select id from public.profiles where sample_key = 'm2'));
insert into public.participants (experience_id, profile_id) values ('wheelchair-basketball', (select id from public.profiles where sample_key = 'm1'));
insert into public.participants (experience_id, profile_id) values ('wheelchair-basketball', (select id from public.profiles where sample_key = 'm6'));
insert into public.participants (experience_id, profile_id) values ('wheelchair-basketball', (select id from public.profiles where sample_key = 'm11'));
insert into public.participants (experience_id, profile_id) values ('wheelchair-basketball', (select id from public.profiles where sample_key = 'm2'));
insert into public.participants (experience_id, profile_id) values ('wheelchair-basketball', (select id from public.profiles where sample_key = 'm7'));
insert into public.participants (experience_id, profile_id) values ('wheelchair-basketball', (select id from public.profiles where sample_key = 'm12'));
insert into public.participants (experience_id, profile_id) values ('wheelchair-basketball', (select id from public.profiles where sample_key = 'm3'));
insert into public.participants (experience_id, profile_id) values ('wheelchair-basketball', (select id from public.profiles where sample_key = 'm8'));
insert into public.participants (experience_id, profile_id) values ('wheelchair-basketball', (select id from public.profiles where sample_key = 'm13'));
insert into public.participants (experience_id, profile_id) values ('eilat-observatory', (select id from public.profiles where sample_key = 'm11'));
insert into public.participants (experience_id, profile_id) values ('eilat-observatory', (select id from public.profiles where sample_key = 'm2'));
insert into public.participants (experience_id, profile_id) values ('eilat-observatory', (select id from public.profiles where sample_key = 'm7'));
insert into public.participants (experience_id, profile_id) values ('eilat-observatory', (select id from public.profiles where sample_key = 'm12'));
insert into public.participants (experience_id, profile_id) values ('jerusalem-photo-walk', (select id from public.profiles where sample_key = 'm14'));
insert into public.participants (experience_id, profile_id) values ('jerusalem-photo-walk', (select id from public.profiles where sample_key = 'm5'));
insert into public.participants (experience_id, profile_id) values ('jerusalem-photo-walk', (select id from public.profiles where sample_key = 'm10'));
insert into public.participants (experience_id, profile_id) values ('jerusalem-photo-walk', (select id from public.profiles where sample_key = 'm1'));
insert into public.participants (experience_id, profile_id) values ('concert-jerusalem', (select id from public.profiles where sample_key = 'm14'));
insert into public.participants (experience_id, profile_id) values ('concert-jerusalem', (select id from public.profiles where sample_key = 'm5'));
insert into public.participants (experience_id, profile_id) values ('concert-jerusalem', (select id from public.profiles where sample_key = 'm10'));
insert into public.participants (experience_id, profile_id) values ('concert-jerusalem', (select id from public.profiles where sample_key = 'm1'));
insert into public.participants (experience_id, profile_id) values ('beach-telaviv', (select id from public.profiles where sample_key = 'm6'));
insert into public.participants (experience_id, profile_id) values ('beach-telaviv', (select id from public.profiles where sample_key = 'm11'));
insert into public.participants (experience_id, profile_id) values ('beach-telaviv', (select id from public.profiles where sample_key = 'm2'));
insert into public.participants (experience_id, profile_id) values ('beach-telaviv', (select id from public.profiles where sample_key = 'm7'));
insert into public.participants (experience_id, profile_id) values ('beach-telaviv', (select id from public.profiles where sample_key = 'm12'));
insert into public.participants (experience_id, profile_id) values ('beach-telaviv', (select id from public.profiles where sample_key = 'm3'));
insert into public.participants (experience_id, profile_id) values ('handcycle-yarkon', (select id from public.profiles where sample_key = 'm7'));
insert into public.participants (experience_id, profile_id) values ('handcycle-yarkon', (select id from public.profiles where sample_key = 'm12'));
insert into public.participants (experience_id, profile_id) values ('handcycle-yarkon', (select id from public.profiles where sample_key = 'm3'));
insert into public.participants (experience_id, profile_id) values ('haifa-morning', (select id from public.profiles where sample_key = 'm11'));
insert into public.participants (experience_id, profile_id) values ('haifa-morning', (select id from public.profiles where sample_key = 'm2'));
insert into public.participants (experience_id, profile_id) values ('haifa-morning', (select id from public.profiles where sample_key = 'm7'));
insert into public.participants (experience_id, profile_id) values ('jam-bat-galim', (select id from public.profiles where sample_key = 'm4'));
insert into public.participants (experience_id, profile_id) values ('jam-bat-galim', (select id from public.profiles where sample_key = 'm9'));
insert into public.participants (experience_id, profile_id) values ('jam-bat-galim', (select id from public.profiles where sample_key = 'm14'));
insert into public.participants (experience_id, profile_id) values ('jam-bat-galim', (select id from public.profiles where sample_key = 'm5'));
insert into public.participants (experience_id, profile_id) values ('jam-bat-galim', (select id from public.profiles where sample_key = 'm10'));
insert into public.participants (experience_id, profile_id) values ('jam-bat-galim', (select id from public.profiles where sample_key = 'm1'));
insert into public.participants (experience_id, profile_id) values ('jam-bat-galim', (select id from public.profiles where sample_key = 'm6'));
insert into public.participants (experience_id, profile_id) values ('golan-wine', (select id from public.profiles where sample_key = 'm2'));
insert into public.participants (experience_id, profile_id) values ('golan-wine', (select id from public.profiles where sample_key = 'm7'));
insert into public.participants (experience_id, profile_id) values ('golan-wine', (select id from public.profiles where sample_key = 'm12'));
insert into public.participants (experience_id, profile_id) values ('golan-wine', (select id from public.profiles where sample_key = 'm3'));
insert into public.participants (experience_id, profile_id) values ('golan-wine', (select id from public.profiles where sample_key = 'm8'));
insert into public.participants (experience_id, profile_id) values ('golan-wine', (select id from public.profiles where sample_key = 'm13'));
insert into public.participants (experience_id, profile_id) values ('gamla-vultures', (select id from public.profiles where sample_key = 'm10'));
insert into public.participants (experience_id, profile_id) values ('gamla-vultures', (select id from public.profiles where sample_key = 'm1'));
insert into public.participants (experience_id, profile_id) values ('gamla-vultures', (select id from public.profiles where sample_key = 'm6'));
insert into public.participants (experience_id, profile_id) values ('gamla-vultures', (select id from public.profiles where sample_key = 'm11'));
insert into public.participants (experience_id, profile_id) values ('gamla-vultures', (select id from public.profiles where sample_key = 'm2'));
insert into public.participants (experience_id, profile_id) values ('hula-cranes', (select id from public.profiles where sample_key = 'm2'));
insert into public.participants (experience_id, profile_id) values ('hula-cranes', (select id from public.profiles where sample_key = 'm7'));
insert into public.participants (experience_id, profile_id) values ('hula-cranes', (select id from public.profiles where sample_key = 'm12'));
insert into public.participants (experience_id, profile_id) values ('hula-cranes', (select id from public.profiles where sample_key = 'm3'));
insert into public.participants (experience_id, profile_id) values ('hula-cranes', (select id from public.profiles where sample_key = 'm8'));
insert into public.participants (experience_id, profile_id) values ('hula-cranes', (select id from public.profiles where sample_key = 'm13'));
insert into public.participants (experience_id, profile_id) values ('yoga-kinneret', (select id from public.profiles where sample_key = 'm12'));
insert into public.participants (experience_id, profile_id) values ('yoga-kinneret', (select id from public.profiles where sample_key = 'm3'));
insert into public.participants (experience_id, profile_id) values ('yoga-kinneret', (select id from public.profiles where sample_key = 'm8'));
insert into public.participants (experience_id, profile_id) values ('yoga-kinneret', (select id from public.profiles where sample_key = 'm13'));
insert into public.participants (experience_id, profile_id) values ('jaffa-cafe', (select id from public.profiles where sample_key = 'm11'));
insert into public.participants (experience_id, profile_id) values ('jaffa-cafe', (select id from public.profiles where sample_key = 'm2'));
insert into public.participants (experience_id, profile_id) values ('jaffa-cafe', (select id from public.profiles where sample_key = 'm7'));
insert into public.participants (experience_id, profile_id) values ('dog-meetup', (select id from public.profiles where sample_key = 'm8'));
insert into public.participants (experience_id, profile_id) values ('dog-meetup', (select id from public.profiles where sample_key = 'm13'));
insert into public.participants (experience_id, profile_id) values ('dog-meetup', (select id from public.profiles where sample_key = 'm4'));
insert into public.participants (experience_id, profile_id) values ('dog-meetup', (select id from public.profiles where sample_key = 'm9'));
insert into public.participants (experience_id, profile_id) values ('dog-meetup', (select id from public.profiles where sample_key = 'm14'));
insert into public.participants (experience_id, profile_id) values ('dog-meetup', (select id from public.profiles where sample_key = 'm5'));
insert into public.participants (experience_id, profile_id) values ('dog-meetup', (select id from public.profiles where sample_key = 'm10'));
insert into public.participants (experience_id, profile_id) values ('dog-meetup', (select id from public.profiles where sample_key = 'm1'));
insert into public.participants (experience_id, profile_id) values ('galilee-family-hike', (select id from public.profiles where sample_key = 'm11'));
insert into public.participants (experience_id, profile_id) values ('galilee-family-hike', (select id from public.profiles where sample_key = 'm2'));
insert into public.participants (experience_id, profile_id) values ('galilee-family-hike', (select id from public.profiles where sample_key = 'm7'));
insert into public.participants (experience_id, profile_id) values ('galilee-family-hike', (select id from public.profiles where sample_key = 'm12'));
insert into public.participants (experience_id, profile_id) values ('galilee-family-hike', (select id from public.profiles where sample_key = 'm3'));
insert into public.participants (experience_id, profile_id) values ('galilee-family-hike', (select id from public.profiles where sample_key = 'm8'));
insert into public.participants (experience_id, profile_id) values ('galilee-family-hike', (select id from public.profiles where sample_key = 'm13'));
insert into public.participants (experience_id, profile_id) values ('galilee-family-hike', (select id from public.profiles where sample_key = 'm4'));
insert into public.participants (experience_id, profile_id) values ('campfire-desert', (select id from public.profiles where sample_key = 'm6'));
insert into public.participants (experience_id, profile_id) values ('campfire-desert', (select id from public.profiles where sample_key = 'm11'));
insert into public.participants (experience_id, profile_id) values ('campfire-desert', (select id from public.profiles where sample_key = 'm2'));
insert into public.participants (experience_id, profile_id) values ('campfire-desert', (select id from public.profiles where sample_key = 'm7'));
insert into public.participants (experience_id, profile_id) values ('campfire-desert', (select id from public.profiles where sample_key = 'm12'));
insert into public.participants (experience_id, profile_id) values ('campfire-desert', (select id from public.profiles where sample_key = 'm3'));
insert into public.participants (experience_id, profile_id) values ('campfire-desert', (select id from public.profiles where sample_key = 'm8'));

commit;
