-- BEYOND: תאריכים חדשים ל-18 החוויות לדוגמה, לקראת ההצגה (5.1.2027) וההגשה (12.1.2027).
-- כל חוויה שומרת על אותו יום בשבוע ואותה שעה (חוץ מהקפה ביפו, שעבר מיום שישי לרביעי),
-- כך ש"לא בשבת" נשאר נכון. seed_joined = משתתפים נוספים "לדוגמה" מעבר לאנשים לדוגמה הרשומים.
-- להריץ פעם אחת ב-SQL Editor. אפשר להריץ שוב בלי בעיה.

update public.experiences set date = '2027-01-06', seed_joined = 0 where id = 'jaffa-cafe';  -- יום רביעי 10:00, 3/6 משתתפים
update public.experiences set date = '2027-01-10', seed_joined = 2 where id = 'hula-cranes';  -- יום ראשון 07:30, 8/10 משתתפים
update public.experiences set date = '2027-01-21', seed_joined = 2 where id = 'concert-jerusalem';  -- יום חמישי 20:00, 6/6 משתתפים
update public.experiences set date = '2027-01-24', seed_joined = 2 where id = 'wheelchair-basketball';  -- יום ראשון 18:00, 11/12 משתתפים
update public.experiences set date = '2027-01-30', seed_joined = 1 where id = 'stars-ramon';  -- יום שבת 19:30, 6/8 משתתפים
update public.experiences set date = '2027-02-05', seed_joined = 1 where id = 'galilee-family-hike';  -- יום שישי 09:30, 9/12 משתתפים
update public.experiences set date = '2027-02-12', seed_joined = 2 where id = 'sunset-ramon';  -- יום שישי 15:30, 8/10 משתתפים
update public.experiences set date = '2027-02-16', seed_joined = 0 where id = 'jerusalem-photo-walk';  -- יום שלישי 15:30, 4/8 משתתפים
update public.experiences set date = '2027-02-18', seed_joined = 1 where id = 'golan-wine';  -- יום חמישי 17:00, 7/10 משתתפים
update public.experiences set date = '2027-02-20', seed_joined = 0 where id = 'dog-meetup';  -- יום שבת 08:30, 8/12 משתתפים
update public.experiences set date = '2027-02-25', seed_joined = 1 where id = 'campfire-desert';  -- יום חמישי 17:00, 8/10 משתתפים
update public.experiences set date = '2027-02-28', seed_joined = 0 where id = 'yoga-kinneret';  -- יום ראשון 06:30, 4/10 משתתפים
update public.experiences set date = '2027-03-05', seed_joined = 1 where id = 'handcycle-yarkon';  -- יום שישי 08:00, 4/8 משתתפים
update public.experiences set date = '2027-03-06', seed_joined = 0 where id = 'gamla-vultures';  -- יום שבת 09:30, 5/10 משתתפים
update public.experiences set date = '2027-03-07', seed_joined = 2 where id = 'eilat-observatory';  -- יום ראשון 09:00, 6/10 משתתפים
update public.experiences set date = '2027-03-13', seed_joined = 0 where id = 'haifa-morning';  -- יום שבת 10:00, 3/8 משתתפים
update public.experiences set date = '2027-03-20', seed_joined = 3 where id = 'jam-bat-galim';  -- יום שבת 16:00, 10/12 משתתפים
update public.experiences set date = '2027-03-26', seed_joined = 0 where id = 'beach-telaviv';  -- יום שישי 08:30, 6/10 משתתפים

-- בדיקה: הרשימה החדשה, לפי תאריך
select id, title, date, start_time, seed_joined, capacity from public.experiences e where exists (select 1 from public.profiles p where p.id = e.host_id and p.is_sample) order by date;
