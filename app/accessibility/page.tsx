import type { Metadata } from "next";
import { AudioLines, Contrast, Image as ImageIcon, Keyboard, Mail, Smartphone, Type } from "lucide-react";
import { ACCESSIBILITY_CONTACT_NAME, CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = { title: "הצהרת נגישות" };

const DONE = [
  {
    icon: Contrast,
    t: "ניגודיות צבעים",
    d: "בדקנו את היחס בין צבע הטקסט לצבע הרקע בכל השילובים באתר, כך שיהיה קל לקרוא גם בשמש או עם ראייה חלשה.",
  },
  {
    icon: Keyboard,
    t: "ניווט במקלדת",
    d: "אפשר להגיע לכל כפתור, קישור ושדה עם מקש Tab, ותמיד רואים מסגרת בולטת סביב מה שנבחר. חלונות קופצים נסגרים עם Esc.",
  },
  {
    icon: ImageIcon,
    t: "תיאורי תמונות",
    d: "לכל תמונה שמוסרת מידע יש תיאור בעברית. תמונות שהן רק קישוט מסומנות כך שקורא מסך מדלג עליהן.",
  },
  {
    icon: Type,
    t: "טקסט גדול",
    d: "הטקסט באתר גדול מהרגיל. אפשר להגדיל אותו עוד, בהגדרות הטלפון או בדפדפן, עד פי 1.5, בלי שהדף ייחתך או ייגלל הצידה.",
  },
  {
    icon: AudioLines,
    t: "התאמה לקוראי מסך",
    d: "כותרות מסודרות, שמות ברורים לכפתורים, הודעות שמוקראות כשמשהו משתנה (למשל אחרי סינון), ועברית מימין לשמאל.",
  },
  {
    icon: Smartphone,
    t: "טלפון ותנועה",
    d: "האתר מותאם למסכים קטנים, הכפתורים גדולים ונוחים ללחיצה, ומי שביקש במכשיר פחות אנימציות יקבל פחות תנועה.",
  },
];

export default function AccessibilityPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 pb-20 pt-28 md:px-8">
      <p className="font-semibold text-terracotta-600">הצהרת נגישות</p>
      <h1 className="mt-1 text-4xl font-extrabold leading-tight text-ink-900 md:text-5xl">אתר שנוח לכולם</h1>
      <p className="mt-4 text-xl leading-relaxed text-ink-700">
        BEYOND נבנה בשביל אנשים עם פציעות בגוף ובנפש, אז נגישות היא לא תוספת אצלנו, היא הבסיס. אנחנו פועלים כדי
        שהאתר יעמוד בתקן הישראלי 5568, שמבוסס על הנחיות WCAG 2.1 ברמה AA.
      </p>

      <section aria-labelledby="done-title" className="mt-10">
        <h2 id="done-title" className="text-2xl font-bold text-ink-900">
          מה עשינו
        </h2>
        <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {DONE.map(({ icon: Icon, t, d }) => (
            <li key={t} className="rounded-3xl border border-sand-200 bg-white p-5">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-terracotta-100 text-terracotta-700">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-lg font-bold text-ink-900">{t}</h3>
              <p className="mt-1 leading-relaxed text-ink-700">{d}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="places-title" className="mt-10 rounded-3xl bg-sand-100 p-6">
        <h2 id="places-title" className="text-2xl font-bold text-ink-900">
          וגם במקומות עצמם
        </h2>
        <p className="mt-2 text-lg leading-relaxed text-ink-700">
          לכל חוויה יש כרטיס נגישות של המקום: חניה, שירותים, שבילים, רעש ופינה שקטה. חברי הקהילה שהיו שם מדרגים כמה
          המקום באמת נגיש, כדי שלא יהיו הפתעות.
        </p>
      </section>

      <section aria-labelledby="limits-title" className="mt-10">
        <h2 id="limits-title" className="text-2xl font-bold text-ink-900">
          מה עוד לא מושלם
        </h2>
        <p className="mt-2 text-lg leading-relaxed text-ink-700">
          האתר נמצא בגרסת הדגמה ועוד לא עבר בדיקה של מורשה נגישות. ייתכן שיש דברים שפספסנו, ונשמח לשמוע עליהם.
        </p>
      </section>

      <section
        aria-labelledby="contact-title"
        className="mt-10 rounded-3xl bg-terracotta-50 p-6 ring-1 ring-terracotta-100"
      >
        <h2 id="contact-title" className="flex items-center gap-2 text-2xl font-bold text-ink-900">
          <Mail className="h-6 w-6 text-terracotta-700" aria-hidden="true" />
          משהו לא נגיש?
        </h2>
        <p className="mt-2 text-lg leading-relaxed text-ink-900">
          ספרו לנו מה ניסיתם לעשות, באיזה דף, ובאיזה מכשיר או קורא מסך. נחזור אליכם תוך כמה ימי עבודה, ונתקן מהר
          ככל האפשר.
        </p>
        <dl className="mt-4 space-y-1 text-lg">
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-semibold text-ink-900">אחראי/ת נגישות:</dt>
            <dd className="text-ink-700">{ACCESSIBILITY_CONTACT_NAME || "השם יעודכן כאן בקרוב"}</dd>
          </div>
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-semibold text-ink-900">מייל:</dt>
            <dd className="text-ink-700">
              {CONTACT_EMAIL ? (
                <a
                  href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("נגישות באתר BEYOND")}`}
                  dir="ltr"
                  className="font-semibold text-terracotta-700 underline"
                >
                  {CONTACT_EMAIL}
                </a>
              ) : (
                "הכתובת תעודכן כאן בקרוב"
              )}
            </dd>
          </div>
        </dl>
      </section>

      <p className="mt-8 text-sm text-ink-500">עודכן לאחרונה: דצמבר 2026</p>
    </div>
  );
}
