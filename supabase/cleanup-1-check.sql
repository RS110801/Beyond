-- BEYOND: ניקוי נתוני בדיקות – שלב 1: רק מציג, לא מוחק כלום.
-- מראה את כל מה שנוצר בבדיקות (על ידי משתמשים אמיתיים, לא האנשים לדוגמה).
-- את התוצאה רואים למטה, בלשונית Results.

select 'חוויה שיצרת' as what, e.title as name, e.date::text as detail, p.name as who
from public.experiences e join public.profiles p on p.id = e.host_id
where not p.is_sample
union all
select 'הרשמה לחוויה', e.title, e.date::text, p.name
from public.participants x
join public.experiences e on e.id = x.experience_id
join public.profiles p on p.id = x.profile_id
where not p.is_sample
union all
select 'רשימת המתנה', e.title, e.date::text, p.name
from public.waitlist w
join public.experiences e on e.id = w.experience_id
join public.profiles p on p.id = w.profile_id
where not p.is_sample
union all
select 'משוב "איך היה?"', e.title, f.rating::text || ' כוכבים', p.name
from public.feedback f
join public.experiences e on e.id = f.experience_id
join public.profiles p on p.id = f.profile_id
where not p.is_sample
union all
select 'הצעת חוויה משותפת', e.title, m.status, p.name
from public.meet_proposals m
join public.experiences e on e.id = m.experience_id
join public.profiles p on p.id = m.from_profile
union all
select 'מקום שהוצע', pl.name, pl.status, p.name
from public.places pl join public.profiles p on p.id = pl.suggested_by
where not p.is_sample
order by 1, 2;
