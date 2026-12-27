-- BEYOND: בתיאור של "בדיקה: קפה ושקיעה בטיילת בת גלים" – "שמונה משתתפים" ← "שישה משתתפים".
-- משנה רק את המילה "שמונה" כשהיא באה לפני "משתתפים", ורק בחוויה הזאת. שאר התיאור נשאר בדיוק כמו שהוא.

update public.experiences
set description = replace(description, 'שמונה משתתפים', 'שישה משתתפים')
where title = 'בדיקה: קפה ושקיעה בטיילת בת גלים'
  and description like '%שמונה משתתפים%';

-- בדיקה: התיאור אחרי השינוי (מופיע למטה, בלשונית Results)
select title, description
from public.experiences
where title = 'בדיקה: קפה ושקיעה בטיילת בת גלים';
