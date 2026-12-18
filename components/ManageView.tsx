"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Check,
  CircleSlash,
  HeartHandshake,
  Lock,
  TriangleAlert,
  UserPlus,
  Users,
  Utensils,
} from "lucide-react";
import Avatar from "./Avatar";
import IceBreakers from "./IceBreakers";
import type { FeedbackSummary } from "@/lib/feedback";
import { useAddr } from "./Addr";
import { formatDate, NEEDS } from "@/lib/labels";
import { ALLERGY_PRESETS, FOOD } from "@/lib/prefs";
import { cancelExperience, type ExperienceStatus, type ManageAllergy, type ManagePerson } from "@/lib/experiences-db";
import type { Experience, FoodTag, NeedId } from "@/lib/types";

/**
 * דף הניהול של המארח/ת: מי מגיע, אילו אלרגיות יש בקבוצה, ומה עוזר למשתתפים.
 * משמש גם לחוויות לדוגמה (demo) וגם לחוויות אמיתיות מ-Supabase.
 */
export default function ManageView({
  e,
  people,
  allergies,
  needs,
  taken,
  demo,
  demoLockText,
  status,
  waiting = 0,
  feedback = null,
}: {
  e: Experience;
  people: ManagePerson[];
  allergies: ManageAllergy[];
  /** "מה עוזר לי" של המשתתפים, בלי שמות. undefined = לא מציגים (בדוגמה) */
  needs?: { need: string; people: number }[];
  taken: number;
  demo: boolean;
  /** בחוויות לדוגמה: מי רואה את הדף (לפי המגדר של המארח לדוגמה) */
  demoLockText?: string;
  status?: ExperienceStatus;
  /** כמה מחכים ברשימת ההמתנה */
  waiting?: number;
  /** סיכום "איך היה?" */
  feedback?: FeedbackSummary | null;
}) {
  const a = useAddr();
  const [cancelled, setCancelled] = useState(status === "cancelled");
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cancelError, setCancelError] = useState(false);

  // אלרגיות שהאוכל המתוכנן לא מסומן כמתאים להן
  const needed = allergies
    .flatMap((p) => p.allergies.map((x) => ALLERGY_PRESETS.find((y) => y.label === x)?.food))
    .filter((t): t is FoodTag => !!t);
  const warnings = e.food ? Array.from(new Set(needed)).filter((t) => !e.food!.includes(t)) : [];
  const knownNeeds = (needs ?? []).filter((n) => n.need in NEEDS);

  const foodText = e.food
    ? `אוכל: ${[e.food.includes("kosher") ? "כשר" : "לא כשר", ...e.food.filter((t) => t !== "kosher").map((t) => FOOD[t].label)].join(", ")}`
    : "אין אוכל בחוויה";

  const cancel = async () => {
    setBusy(true);
    setCancelError(false);
    const ok = await cancelExperience(e.id);
    setBusy(false);
    setAsking(false);
    if (ok) setCancelled(true);
    else setCancelError(true);
  };

  return (
    <div className="mx-auto max-w-3xl px-5 pb-20 pt-28 md:px-8">
      <Link
        href={`/experiences/${e.id}`}
        className="inline-flex items-center gap-1.5 rounded-full py-2 pe-3 font-medium text-ink-700 hover:text-terracotta-600"
      >
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
        לדף החוויה
      </Link>

      <p className="mt-2 font-semibold text-terracotta-600">ניהול החוויה</p>
      <h1 className="mt-1 text-3xl font-extrabold leading-tight text-ink-900 md:text-4xl">{e.title}</h1>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-ink-700">
        <li className="flex items-center gap-1.5">
          <CalendarDays className="h-4 w-4 text-terracotta-600" aria-hidden="true" />
          {formatDate(e.date)} · {e.start}
        </li>
        <li className="flex items-center gap-1.5">
          <Users className="h-4 w-4 text-terracotta-600" aria-hidden="true" />
          {taken} מתוך {e.capacity} הצטרפו
        </li>
        <li className="flex items-center gap-1.5">
          <Utensils className="h-4 w-4 text-terracotta-600" aria-hidden="true" />
          {foodText}
        </li>
      </ul>

      {status === "pending" && !cancelled && (
        <p role="status" className="mt-5 rounded-2xl border-2 border-dashed border-terracotta-500 bg-terracotta-50 p-4 font-semibold text-ink-900">
          החוויה מחכה לבדיקה של הצוות. אחרי האישור היא תופיע לכולם, ואפשר יהיה להצטרף אליה.
        </p>
      )}
      {cancelled && (
        <p role="status" className="mt-5 rounded-2xl bg-sand-100 p-4 font-semibold text-ink-900">
          החוויה בוטלה. היא לא מופיעה ברשימה, ומי שהצטרפו רואים בפרופיל שהיא בוטלה.
        </p>
      )}

      <p className="mt-6 flex items-start gap-2 rounded-2xl bg-sand-100 p-4 text-ink-900">
        <Lock className="mt-0.5 h-5 w-5 shrink-0 text-terracotta-700" aria-hidden="true" />
        <span>
          {demo
            ? demoLockText
            : a("רק את/ה, המארח/ת של החוויה, רואה את הדף הזה.", "רק אתם, המארחים של החוויה, רואים את הדף הזה.")}{" "}
          משתתפים שלא בחרו לשתף את השם ליד האלרגיה מופיעים שם בלי שם.
          {demo && (
            <span className="mt-1 block text-sm text-ink-700">
              זו חוויה לדוגמה, ולכן הדף פתוח לכולם. בחוויות שנוצרו באתר רק מי שמארחים אותן יכולים להיכנס.
            </span>
          )}
        </span>
      </p>

      {/* ---------- מי מגיע ---------- */}
      <section aria-labelledby="who-title" className="mt-8 rounded-3xl border border-sand-200 bg-white p-6">
        <h2 id="who-title" className="text-2xl font-bold text-ink-900">
          מי מגיע ({people.length})
        </h2>
        {people.length > 0 ? (
          <ul className="mt-4 divide-y divide-sand-200">
            {people.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
                <Avatar name={p.name} src={p.avatar} size="sm" />
                <span className="font-semibold text-ink-900">{p.name}</span>
                {p.plusOne && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-terracotta-100 px-2.5 py-0.5 text-sm font-semibold text-terracotta-700">
                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    פלוס אחד{p.relation ? `: ${p.relation}` : ""}
                  </span>
                )}
                {p.confirmed && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-sand-100 px-2.5 py-0.5 text-sm font-semibold text-ink-900">
                    <Check className="h-3.5 w-3.5 text-terracotta-700" aria-hidden="true" />
                    אישור הגעה
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-ink-700">עוד אף אחד לא הצטרף.</p>
        )}
        {!demo && people.length > 0 && (
          <p className="mt-3 text-sm text-ink-700">
            יום לפני החוויה נבקש מהמשתתפים לאשר הגעה.{" "}
            {people.filter((p) => p.confirmed).length > 0 &&
              `עד עכשיו אישרו ${people.filter((p) => p.confirmed).length} מתוך ${people.length}.`}
          </p>
        )}
        {waiting > 0 && (
          <p className="mt-3 rounded-2xl bg-sand-100 p-3 text-ink-900">
            <span className="font-semibold">ברשימת ההמתנה: {waiting}.</span> אם מישהו מבטל, הראשונים בתור נכנסים
            אוטומטית.
          </p>
        )}
      </section>

      {/* ---------- אלרגיות ---------- */}
      <section aria-labelledby="allergies-title" className="mt-6 rounded-3xl border border-sand-200 bg-white p-6">
        <h2 id="allergies-title" className="text-2xl font-bold text-ink-900">
          אלרגיות ורגישויות בקבוצה
        </h2>

        {warnings.length > 0 && (
          <p role="note" className="mt-4 flex items-start gap-2 rounded-2xl bg-sunset-100 p-4 text-ink-900">
            <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-terracotta-700" aria-hidden="true" />
            <span>
              <span className="font-semibold">שווה להתכונן: </span>
              יש בקבוצה מי שצריך אוכל {warnings.map((t) => FOOD[t].label).join(", ")}, והאוכל שתכננת לא מסומן ככזה.
            </span>
          </p>
        )}

        {allergies.length > 0 ? (
          <ul className="mt-4 divide-y divide-sand-200">
            {allergies.map((p, i) => (
              <li key={(p.name ?? "anon") + i} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
                {p.name ? (
                  <>
                    <Avatar name={p.name} src={p.avatar} size="sm" />
                    <span className="font-semibold text-ink-900">{p.name}</span>
                  </>
                ) : (
                  <span className="font-semibold text-ink-500">בלי שם</span>
                )}
                <span className="text-ink-700">{p.allergies.join(", ")}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-ink-700">אף אחד בקבוצה לא סימן אלרגיה.</p>
        )}
        {!e.food && allergies.length > 0 && (
          <p className="mt-4 text-sm text-ink-700">בחוויה הזו אין אוכל, אבל אם בכל זאת מביאים משהו, טוב לדעת.</p>
        )}
      </section>

      {/* ---------- מה עוזר למשתתפים ---------- */}
      {needs !== undefined && (
        <section aria-labelledby="needs-title" className="mt-6 rounded-3xl border border-sand-200 bg-white p-6">
          <h2 id="needs-title" className="flex items-center gap-2 text-2xl font-bold text-ink-900">
            <HeartHandshake className="h-6 w-6 text-terracotta-600" aria-hidden="true" />
            מה עוזר למשתתפים
          </h2>
          <p className="mt-1 text-ink-700">רק כמה אנשים צריכים כל דבר, בלי שמות. ככה אפשר להתכונן בלי לחשוף אף אחד.</p>
          {knownNeeds.length > 0 ? (
            <ul className="mt-4 flex flex-wrap gap-2">
              {knownNeeds.map((n) => {
                const N = NEEDS[n.need as NeedId];
                return (
                  <li
                    key={n.need}
                    className="inline-flex items-center gap-1.5 rounded-full bg-terracotta-100 px-3 py-1.5 font-medium text-terracotta-700"
                  >
                    <N.icon className="h-4 w-4" aria-hidden="true" />
                    {N.label}
                    <span className="rounded-full bg-white px-2 text-sm font-bold">{n.people}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-3 text-ink-700">עוד לא סומן שום דבר.</p>
          )}
        </section>
      )}

      {/* ---------- איך היה? ---------- */}
      {!demo && feedback && (feedback.count > 0 || e.date < new Date().toISOString().slice(0, 10)) && (
        <section aria-labelledby="fb-title" className="mt-6 rounded-3xl border border-sand-200 bg-white p-6">
          <h2 id="fb-title" className="text-2xl font-bold text-ink-900">
            איך היה? ({feedback.count} {feedback.count === 1 ? "משוב" : "משובים"})
          </h2>
          {feedback.count === 0 ? (
            <p className="mt-3 text-ink-700">עוד אין משובים. המשתתפים יתבקשו למלא אחרי החוויה.</p>
          ) : (
            <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-sand-100 p-4">
                <dt className="text-sm text-ink-700">דירוג ממוצע</dt>
                <dd className="text-2xl font-extrabold text-ink-900">
                  {feedback.average.toFixed(1)} <span className="text-base font-semibold text-ink-700">מתוך 5</span>
                </dd>
              </div>
              <div className="rounded-2xl bg-sand-100 p-4">
                <dt className="text-sm text-ink-700">היו מגיעים שוב</dt>
                <dd className="text-2xl font-extrabold text-ink-900">
                  {feedback.again.yes}{" "}
                  <span className="text-base font-semibold text-ink-700">מתוך {feedback.again.answered}</span>
                </dd>
              </div>
              <div className="rounded-2xl bg-sand-100 p-4">
                <dt className="text-sm text-ink-700">המקום היה נגיש כמו שהובטח</dt>
                <dd className="mt-1 font-semibold text-ink-900">
                  כן: {feedback.accessible.yes} · חלקית: {feedback.accessible.partial} · לא: {feedback.accessible.no}
                </dd>
              </div>
            </dl>
          )}
          <p className="mt-3 text-sm text-ink-700">רק סיכום, בלי שמות.</p>
        </section>
      )}

      {/* ---------- שאלות לשבירת קרח (AI) ---------- */}
      {!demo && !cancelled && <IceBreakers experienceId={e.id} />}

      {/* ---------- ביטול החוויה ---------- */}
      {!demo && !cancelled && (
        <section aria-labelledby="cancel-title" className="mt-10 rounded-3xl border border-sand-200 bg-white p-6">
          <h2 id="cancel-title" className="flex items-center gap-2 text-xl font-bold text-ink-900">
            <CircleSlash className="h-5 w-5 text-terracotta-700" aria-hidden="true" />
            ביטול החוויה
          </h2>
          <p className="mt-1 text-ink-700">
            קרה משהו? אפשר לבטל, בלי לתת הסבר. מי שהצטרפו יראו בפרופיל שהחוויה בוטלה.
          </p>
          {asking ? (
            <div className="mt-4 rounded-2xl bg-terracotta-50 p-4 ring-1 ring-terracotta-100">
              <p className="font-semibold text-ink-900">לבטל באמת? אי אפשר להחזיר את החוויה אחרי הביטול.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={cancel}
                  className="rounded-full bg-terracotta-600 px-5 py-2.5 font-bold text-white transition hover:bg-terracotta-700 disabled:opacity-70"
                >
                  {busy ? "מבטלים..." : "כן, לבטל"}
                </button>
                <button
                  type="button"
                  onClick={() => setAsking(false)}
                  className="rounded-full px-5 py-2.5 font-semibold text-ink-700 hover:bg-sand-100"
                >
                  לא, להשאיר
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAsking(true)}
              className="mt-4 rounded-full border-2 border-terracotta-600 px-5 py-2.5 font-semibold text-terracotta-700 transition hover:bg-terracotta-50"
            >
              לבטל את החוויה
            </button>
          )}
          {cancelError && (
            <p role="alert" className="mt-3 font-semibold text-terracotta-700">
              הביטול לא הצליח. כדאי לנסות שוב בעוד רגע.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
