-- BEYOND: ניקוי נתוני בדיקות – שלב 2: מוחק. אי אפשר לבטל את זה.
-- להריץ רק אחרי שלב 1, ורק אם כל מה שהופיע שם הוא באמת נתוני בדיקה.
--
-- מה נמחק: כל החוויות שיצרו משתמשים אמיתיים (לא האנשים לדוגמה), ההרשמות, רשימות ההמתנה,
-- המשובים, הצעות החוויה המשותפת, המקומות שהוצעו ועדיין לא בשימוש, וספירת השימוש ב-AI.
-- מה נשאר: החשבונות, הפרופילים, הסיפורים, ההעדפות, האימות, וכל החוויות והאנשים לדוגמה.

begin;

delete from public.meet_proposals;

delete from public.feedback
where profile_id in (select id from public.profiles where not is_sample);

delete from public.waitlist
where profile_id in (select id from public.profiles where not is_sample);

delete from public.participants
where profile_id in (select id from public.profiles where not is_sample);

-- החוויות שנוצרו בבדיקות (ההרשמות, ההמתנה והמשובים שלהן נמחקים איתן)
delete from public.experiences
where host_id in (select id from public.profiles where not is_sample);

-- מקומות שהוצעו בבדיקות, אם אף חוויה לא משתמשת בהם
delete from public.places pl
where pl.suggested_by in (select id from public.profiles where not is_sample)
  and not exists (select 1 from public.experiences e where e.place_id = pl.id);

delete from public.ai_usage;

commit;
