-- =====================================================================
--  BEYOND – הגבלה יומית חדשה ל-AI: "מישהו שמבין" עד 15 פעמים ביום (במקום 5)
--  איך מריצים: Supabase → SQL Editor → New query → מדביקים → Run. מותר להריץ שוב.
-- =====================================================================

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
    when 'match' then 15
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
