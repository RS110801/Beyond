-- =====================================================================
--  BEYOND – "אין לי הגבלות" בהעדפות (בלי שבת/כשר/צמחוני)
--  איך מריצים: Supabase → SQL Editor → New query → מדביקים → Run. מותר להריץ שוב.
-- =====================================================================
alter table public.profile_private add column if not exists no_limits boolean not null default false;
