-- =====================================================================
--  BEYOND – תיקייה פרטית למסמכי האימות (שלב 3, חלק ב')
--
--  איך מריצים: Supabase → SQL Editor → New query → מדביקים את כל הקובץ → Run.
--  מותר להריץ שוב.
--
--  מה זה עושה:
--  - יוצר ב-Storage תיקייה פרטית בשם verification-docs (לא ציבורית).
--  - כל משתמש/ת יכול/ה רק להעלות מסמך לתיקייה של עצמו/ה.
--  - אף משתמש/ת לא יכול/ה לראות, להוריד או למחוק מסמכים, גם לא את שלו/ה.
--    רק הצוות, מלוח הבקרה של Supabase.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'verification-docs',
  'verification-docs',
  false,
  10485760, -- עד 10MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "verification docs: upload own" on storage.objects;
create policy "verification docs: upload own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'verification-docs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
