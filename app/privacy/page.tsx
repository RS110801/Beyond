import type { Metadata } from "next";
import Link from "next/link";
import { EyeOff, FileCheck, HeartHandshake, Lock, Sparkles, Trash2, Utensils } from "lucide-react";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = { title: "פרטיות" };

const WHO_SEES: { what: string; who: string }[] = [
  { what: "שם, תמונה, אזור ומה אוהבים לעשות", who: "חברי הקהילה, כשהם לוחצים על הפרופיל שלך" },
  {
    what: "הסיפור שלי",
    who: "רק מי שבחרת: אף אחד, רק מי שעבר משהו דומה, או כולם. אפשר לשנות בכל רגע.",
  },
  {
    what: "מה עוזר לי",
    who: "גלוי רק לך. המארחים של חוויה שהצטרפת אליה רואים רק כמה משתתפים צריכים כל דבר, בלי שמות.",
  },
  {
    what: "אלרגיות ורגישויות במזון",
    who: "רק המארח של חוויה שהצטרפת אליה. השם שלך מופיע לידן רק אם בחרת בזה.",
  },
  { what: "העדפות (שבת, כשרות, איזו קבוצה מתאימה)", who: "גלויות רק לך. הן משמשות רק לסינון החוויות בשבילך." },
  { what: "מסמך האימות", who: "רק צוות האימות של BEYOND, ורק עד סוף הבדיקה" },
  {
    what: "הצטרפות, רשימת המתנה ואישור הגעה",
    who: "מי שמגיע לחוויה גלוי לחברי הקהילה. רשימת ההמתנה גלויה רק לך (המארחים רואים רק כמה מחכים). אישור ההגעה גלוי למארחים.",
  },
  { what: "\"איך היה?\"", who: "המארחים רואים רק סיכום של כל המשובים, בלי שמות." },
  {
    what: "הצעות ב\"מישהו שמבין\"",
    who: "רק לשני הצדדים של ההצעה. אין צ'אט, ואין שיתוף של פרטים נוספים.",
  },
];

const AI_USES: { what: string; sent: string }[] = [
  {
    what: "ספרו מה בא לכם",
    sent: "מה שכתבת בשדה החיפוש, ופרטי החוויות שפורסמו באתר.",
  },
  {
    what: "מישהו שמבין",
    sent: "הסיפור שלך, בלי שם, ורק אחרי שאישרת. גם הסיפורים של אחרים נשלחים רק אם הם אישרו. אפשר לבטל את האישור בפרופיל בכל רגע.",
  },
  { what: "שאלות לשבירת קרח", sent: "פרטי החוויה בלבד, בלי שום מידע על המשתתפים." },
  { what: "עזרו לי לכתוב", sent: "פרטי החוויה שכתבת בטופס." },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 pb-20 pt-28 md:px-8">
      <p className="font-semibold text-terracotta-600">פרטיות</p>
      <h1 className="mt-1 text-4xl font-extrabold leading-tight text-ink-900 md:text-5xl">
        המידע שלך, בידיים שלך
      </h1>
      <p className="mt-4 text-xl leading-relaxed text-ink-700">
        BEYOND נבנה בשביל אנשים שעברו הרבה. לכן הכלל אצלנו פשוט: מבקשים רק מה שעוזר, מראים רק למי שצריך, ומוחקים
        כשמבקשים.
      </p>

      <ul className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label="בקצרה">
        {[
          { icon: EyeOff, t: "את הסיפור שלך מחליטים לבד", d: "מי יודע מה קרה, ואם בכלל." },
          { icon: FileCheck, t: "מסמכי אימות נמחקים", d: "מיד אחרי הבדיקה. אף אחד אחר לא רואה אותם." },
          { icon: Utensils, t: "אלרגיות רק אצל המארח", d: "של חוויה שהצטרפת אליה, כדי להתכונן." },
          { icon: Trash2, t: "מוחקים הכל בכל רגע", d: "את החשבון ואת כל המידע, בלחיצה." },
        ].map(({ icon: Icon, t, d }) => (
          <li key={t} className="flex items-start gap-3 rounded-2xl bg-sand-100 p-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-terracotta-100 text-terracotta-700">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block font-bold text-ink-900">{t}</span>
              <span className="block text-ink-700">{d}</span>
            </span>
          </li>
        ))}
      </ul>

      <section aria-labelledby="saved-title" className="mt-12">
        <h2 id="saved-title" className="text-2xl font-bold text-ink-900">
          מה נשמר
        </h2>
        <ul className="mt-3 list-disc space-y-1.5 ps-6 text-lg leading-relaxed text-ink-700 marker:text-terracotta-500">
          <li>שם, מייל וסיסמה, כדי שאפשר יהיה להתחבר.</li>
          <li>מה שבחרת לכתוב בפרופיל: אזור, מה אוהבים, מה עוזר, העדפות, אלרגיות, הסיפור ותמונה. הכל לא חובה.</li>
          <li>לאילו חוויות הצטרפת ואילו אירחת.</li>
          <li>סטטוס האימות: לא מאומת, בבדיקה או מאומת. המסמך עצמו לא נשמר אחרי הבדיקה.</li>
        </ul>
        <ul className="mt-1.5 list-disc space-y-1.5 ps-6 text-lg leading-relaxed text-ink-700 marker:text-terracotta-500">
          <li>רשימות המתנה, אישורי הגעה, משובים של &quot;איך היה?&quot; והצעות ב&quot;מישהו שמבין&quot;.</li>
          <li>האם אישרת לשלוח את הסיפור שלך לבינה מלאכותית, וכמה פעמים ביום השתמשת בכלים של הבינה המלאכותית.</li>
        </ul>
        <p className="mt-3 rounded-2xl bg-sand-100 p-4 text-ink-900">
          המידע נשמר בשרת מאובטח (Supabase), עם הרשאות שמוודאות שכל אחד רואה רק מה שמותר לו לראות. חלק מהפרופיל
          נשמר גם בדפדפן שלך, כדי שהאתר ייטען מהר, והוא נמחק מהדפדפן כשמתנתקים.
        </p>
      </section>

      <section aria-labelledby="who-title" className="mt-12">
        <h2 id="who-title" className="text-2xl font-bold text-ink-900">
          מי רואה מה
        </h2>
        <dl className="mt-4 divide-y divide-sand-200 rounded-3xl border border-sand-200 bg-white">
          {WHO_SEES.map((r) => (
            <div key={r.what} className="grid grid-cols-1 gap-1 p-5 sm:grid-cols-[14rem_1fr] sm:gap-4">
              <dt className="font-bold text-ink-900">{r.what}</dt>
              <dd className="text-ink-700">{r.who}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="ai-title" className="mt-12">
        <h2 id="ai-title" className="flex items-center gap-2 text-2xl font-bold text-ink-900">
          <Sparkles className="h-6 w-6 text-terracotta-600" aria-hidden="true" />
          בינה מלאכותית (Gemini של Google)
        </h2>
        <p className="mt-2 text-lg leading-relaxed text-ink-700">
          כמה כלים באתר נעזרים בבינה המלאכותית של Google. הנה בדיוק מה נשלח אליה בכל אחד:
        </p>
        <dl className="mt-4 divide-y divide-sand-200 rounded-3xl border border-sand-200 bg-white">
          {AI_USES.map((r) => (
            <div key={r.what} className="grid grid-cols-1 gap-1 p-5 sm:grid-cols-[14rem_1fr] sm:gap-4">
              <dt className="font-bold text-ink-900">{r.what}</dt>
              <dd className="text-ink-700">{r.sent}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-lg leading-relaxed text-ink-700">
          חוץ מזה נשלחת רק הלשון (זכר, נקבה או רבים), כדי שהתשובה תהיה בעברית נכונה.{" "}
          <strong className="text-ink-900">
            אף פעם לא נשלחים: שם, מייל, תמונה, אלרגיות, &quot;מה עוזר לי&quot;, העדפות או מסמכי אימות.
          </strong>
        </p>
        <p className="mt-3 rounded-2xl bg-sand-100 p-4 text-ink-900">
          אנחנו משתמשים במסלול החינמי של Gemini. במסלול הזה Google עשויה להשתמש במה שנשלח כדי לשפר את השירותים שלה.
          לכן כדאי לא לכתוב בשדות האלה פרטים מזהים. לכל כלי יש גם הגבלה יומית לכל משתמש.
        </p>
      </section>

      <section aria-labelledby="never-title" className="mt-12">
        <h2 id="never-title" className="text-2xl font-bold text-ink-900">
          מה לא עושים עם המידע
        </h2>
        <ul className="mt-3 list-disc space-y-1.5 ps-6 text-lg leading-relaxed text-ink-700 marker:text-terracotta-500">
          <li>לא מוכרים אותו, ולא משתמשים בו לפרסומות.</li>
          <li>לא מעבירים אותו לשותפים שלנו. השותפים מממנים את החוויות, אבל לא יודעים מי משתתף.</li>
          <li>לא שואלים מה קרה לך. מה ששיתפת, שיתפת כי רצית.</li>
          <li>לא שולחים לבינה מלאכותית מידע אישי, חוץ מהסיפור שלך, ורק אם אישרת.</li>
        </ul>
      </section>

      <section
        aria-labelledby="delete-title"
        className="mt-12 rounded-3xl bg-terracotta-50 p-6 ring-1 ring-terracotta-100"
      >
        <h2 id="delete-title" className="flex items-center gap-2 text-2xl font-bold text-ink-900">
          <Trash2 className="h-6 w-6 text-terracotta-700" aria-hidden="true" />
          למחוק הכל, בכל רגע
        </h2>
        <p className="mt-2 text-lg leading-relaxed text-ink-900">
          אפשר למחוק את החשבון ואת כל המידע בכל רגע, בלי לתת הסבר. הכפתור נמצא בתחתית הפרופיל.
        </p>
        <Link
          href="/profile#delete-account"
          className="mt-4 inline-block rounded-full bg-terracotta-600 px-6 py-3 font-bold text-white transition hover:bg-terracotta-700"
        >
          למחיקת החשבון
        </Link>
      </section>

      <section aria-labelledby="questions-title" className="mt-12">
        <h2 id="questions-title" className="flex items-center gap-2 text-2xl font-bold text-ink-900">
          <Lock className="h-6 w-6 text-terracotta-700" aria-hidden="true" />
          שאלות?
        </h2>
        <p className="mt-2 text-lg leading-relaxed text-ink-700">
          {CONTACT_EMAIL ? (
            <>
              אפשר לכתוב לנו ל-
              <a href={`mailto:${CONTACT_EMAIL}`} dir="ltr" className="font-semibold text-terracotta-700 underline">
                {CONTACT_EMAIL}
              </a>
              , ונחזור אליך.
            </>
          ) : (
            "כתובת המייל לפניות תעודכן כאן בקרוב."
          )}
        </p>
        <p className="mt-6 flex items-center gap-2 text-ink-700">
          <HeartHandshake className="h-5 w-5 shrink-0 text-terracotta-700" aria-hidden="true" />
          <Link href="/support" className="font-semibold text-terracotta-700 underline underline-offset-4">
            צריכים לדבר עם מישהו עכשיו?
          </Link>
        </p>
        <p className="mt-6 text-sm text-ink-500">עודכן לאחרונה: דצמבר 2026</p>
      </section>
    </div>
  );
}
