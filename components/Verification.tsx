"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, Clock, FileCheck, FlaskConical, KeyRound, Lock, Upload } from "lucide-react";
import { VerificationBadge } from "./VerificationBadge";
import { useAddr } from "./Addr";
import { fieldCls } from "./ProfileFields";
import { useMyProfile } from "@/lib/my-profile";

/** קוד הדגמה – מאמת מיד, בשביל מי שבודק את האתר */
export const DEMO_CODE = "BEYOND2027";

const card = "rounded-3xl border border-sand-200 bg-white p-6";

/**
 * אימות כפצוע/ת צה"ל.
 * כרגע הכל נשמר רק בדפדפן, והמסמך לא נשלח לשום מקום.
 * בשלב 3 זה יעבור ל-Supabase (טבלת verifications).
 */
export default function Verification() {
  const [me, save] = useMyProfile();
  const a = useAddr();
  const [fileName, setFileName] = useState("");
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const codeRef = useRef<HTMLInputElement>(null);
  const status = me.verification;

  const sendDoc = () => {
    if (!fileName) return;
    save({ ...me, verification: "pending" });
    setFileName("");
  };

  const applyCode = () => {
    const c = code.trim().toUpperCase();
    if (!c) {
      setCodeError("צריך להקליד קוד.");
      return;
    }
    if (c === DEMO_CODE) {
      save({ ...me, verification: "verified" });
      setCodeError("");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      setCodeError("הקוד לא מוכר. כדאי לבדוק שוב, או לבקש קוד חדש ממי שנתן לך אותו.");
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-4xl font-extrabold text-ink-900 md:text-5xl">אימות פצועי ופצועות צה&quot;ל</h1>
      <p className="mt-3 text-lg leading-relaxed text-ink-700">
        {a(
          "כל אחד יכול להירשם ולהסתכל. כדי להצטרף לחוויות או לארח, מאמתים פעם אחת שאת/ה פצוע/ת צה\"ל, בגוף או בנפש. ככה כולם כאן יודעים שהם בין אנשים שמבינים.",
        )}
      </p>

      {/* ---------- קוד הדגמה, למי שבודק את האתר ---------- */}
      {status !== "verified" && (
        <div className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl border-2 border-dashed border-terracotta-500 bg-terracotta-50 p-5">
          <FlaskConical className="h-8 w-8 shrink-0 text-terracotta-600" aria-hidden="true" />
          <p className="min-w-0 flex-1 text-lg text-ink-900">
            <span className="font-bold">בודקים את האתר?</span> השתמשו בקוד ההדגמה{" "}
            <span dir="ltr" className="rounded-lg bg-white px-2 py-0.5 font-mono font-bold text-terracotta-700">
              {DEMO_CODE}
            </span>
          </p>
          <button
            type="button"
            onClick={() => {
              setCode(DEMO_CODE);
              setCodeError("");
              codeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
              codeRef.current?.focus();
            }}
            className="rounded-full bg-ink-900 px-5 py-2.5 font-semibold text-white transition hover:bg-terracotta-700"
          >
            למלא את הקוד בשבילי
          </button>
        </div>
      )}

      {/* ---------- הסטטוס שלי ---------- */}
      <section aria-labelledby="status-title" className={`${card} mt-6`}>
        <h2 id="status-title" className="flex flex-wrap items-center gap-3 text-2xl font-bold text-ink-900">
          הסטטוס שלי
          <VerificationBadge status={status} />
        </h2>
        <p role="status" aria-live="polite" className="mt-3 leading-relaxed text-ink-700">
          {status === "verified" &&
            a("את/ה מאומת/ת. אפשר להצטרף לכל החוויות ולארח. המסמך, אם העלית, כבר נמחק.")}
          {status === "pending" &&
            "קיבלנו את המסמך והוא בבדיקה. בדרך כלל זה לוקח עד 3 ימי עבודה, ונעדכן אותך במייל. יש לך קוד הזמנה? אפשר להשתמש בו כבר עכשיו."}
          {status === "none" && a("עוד לא אימתת. בחר/י אחת משתי הדרכים כאן למטה.")}
        </p>
        {status === "verified" && (
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/experiences"
              className="inline-flex items-center gap-2 rounded-full bg-terracotta-500 px-6 py-3 text-lg font-bold text-white shadow-md transition hover:bg-terracotta-600"
            >
              למצוא חוויה
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/host/new"
              className="rounded-full border-2 border-ink-900 px-6 py-2.5 text-lg font-semibold transition hover:bg-sand-100"
            >
              לארח חוויה
            </Link>
          </div>
        )}
      </section>

      {status !== "verified" && (
        <div className="mt-6 grid grid-cols-1 gap-6">
          {/* ---------- א. העלאת מסמך ---------- */}
          <section aria-labelledby="doc-title" className={card}>
            <h2 id="doc-title" className="flex items-center gap-3 text-2xl font-bold text-ink-900">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-terracotta-100 text-terracotta-700">
                <FileCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              העלאת אישור ממשרד הביטחון
            </h2>
            <p className="mt-2 leading-relaxed text-ink-700">
              אישור הכרה מאגף השיקום, או תעודת נכה צה&quot;ל. אפשר צילום בטלפון או קובץ PDF.
            </p>

            {status === "pending" ? (
              <p className="mt-4 flex items-center gap-2 rounded-2xl bg-sunset-100 p-4 font-semibold text-terracotta-700">
                <Clock className="h-5 w-5 shrink-0" aria-hidden="true" />
                המסמך שלך בבדיקה
              </p>
            ) : (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border-2 border-ink-900 px-5 py-2.5 font-semibold transition hover:bg-sand-100 focus-within:outline focus-within:outline-3 focus-within:outline-terracotta-700">
                  <Upload className="h-5 w-5" aria-hidden="true" />
                  {fileName ? "להחליף קובץ" : "לבחור קובץ"}
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    className="sr-only"
                    onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")}
                  />
                </label>
                {fileName && (
                  <span dir="auto" className="min-w-0 truncate text-ink-900">
                    {fileName}
                  </span>
                )}
                <button
                  type="button"
                  disabled={!fileName}
                  onClick={sendDoc}
                  className="rounded-full bg-terracotta-500 px-6 py-3 text-lg font-bold text-white shadow-md transition hover:bg-terracotta-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  שליחה לבדיקה
                </button>
              </div>
            )}

            <p className="mt-4 flex items-start gap-2 rounded-2xl bg-sand-100 p-4 text-ink-900">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-terracotta-700" aria-hidden="true" />
              <span>
                <span className="font-semibold">המסמך שלך מוגן. </span>
                רק צוות האימות של BEYOND בודק אותו, והוא נמחק מיד אחרי האימות. אף אחד אחר לא רואה אותו: לא
                משתתפים, לא מארחים, ולא שותפים.
              </span>
            </p>
            <p className="mt-2 text-sm text-ink-500">
              בגרסת ההדגמה של האתר המסמך לא נשלח לשום מקום, ורק הסטטוס נשמר בדפדפן הזה.
            </p>
          </section>

          {/* ---------- ב. קוד הזמנה ---------- */}
          <section aria-labelledby="code-title" className={card}>
            <h2 id="code-title" className="flex items-center gap-3 text-2xl font-bold text-ink-900">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-terracotta-100 text-terracotta-700">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </span>
              יש לי קוד הזמנה
            </h2>
            <p className="mt-2 leading-relaxed text-ink-700">
              קוד שקיבלת מקצין/ת השיקום שלך, מארגון נכי צה&quot;ל, או מחבר/ה שכבר מאומת/ת ב-BEYOND. עם קוד, האימות
              מיידי.
            </p>
            <form
              className="mt-4 flex flex-wrap items-end gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                applyCode();
              }}
            >
              <label className="block min-w-0 flex-1">
                <span className="font-semibold">קוד הזמנה</span>
                <input
                  ref={codeRef}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    setCodeError("");
                  }}
                  dir="ltr"
                  autoComplete="off"
                  aria-invalid={!!codeError}
                  aria-describedby={codeError ? "code-error" : undefined}
                  className={`${fieldCls} text-right font-mono uppercase tracking-wider`}
                  placeholder="ABC123"
                />
              </label>
              <button
                type="submit"
                className="rounded-full bg-terracotta-500 px-6 py-3.5 text-lg font-bold text-white shadow-md transition hover:bg-terracotta-600"
              >
                אימות
              </button>
            </form>
            {codeError && (
              <p id="code-error" role="alert" className="mt-2 font-medium text-terracotta-700">
                {codeError}
              </p>
            )}
          </section>
        </div>
      )}

      {status === "verified" && (
        <p className="mt-6 flex items-center gap-2 text-ink-700">
          <BadgeCheck className="h-5 w-5 text-terracotta-700" aria-hidden="true" />
          {a("ליד השם שלך מופיע עכשיו התג \"מאומת/ת\", גם בפרופיל וגם כשאחרים רואים אותך.")}
        </p>
      )}
    </div>
  );
}
