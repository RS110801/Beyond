"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, Clock, FileCheck, FlaskConical, KeyRound, Lock, Upload } from "lucide-react";
import { VerificationBadge } from "./VerificationBadge";
import { fieldCls } from "./ProfileFields";
import { syncFromServer, useMyProfile } from "@/lib/my-profile";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/auth";

/** קוד הדגמה – מאמת מיד, בשביל מי שבודק את האתר */
export const DEMO_CODE = "BEYOND2027";

const card = "rounded-3xl border border-sand-200 bg-white p-6";

/** סיומת הקובץ לפי הסוג שלו */
function extOf(file: File) {
  const fromName = file.name.split(".").pop()?.toLowerCase();
  if (fromName && /^[a-z0-9]{2,5}$/.test(fromName)) return fromName;
  return file.type === "application/pdf" ? "pdf" : "jpg";
}

/**
 * אימות פצועי ופצועות צה"ל.
 * מי שמחובר/ת: המסמך עולה לתיקייה פרטית ב-Supabase (verification-docs) ונרשם בטבלת verifications.
 * הצוות מאשר מלוח הבקרה, והסטטוס בפרופיל מתעדכן לבד.
 * בלי חיבור ל-Supabase: גרסת ההדגמה הישנה, הכל רק בדפדפן.
 */
export default function Verification() {
  const [me, save] = useMyProfile();
  const { user, loading } = useUser();
  const [file, setFile] = useState<File | null>(null);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const [docError, setDocError] = useState("");
  const [busy, setBusy] = useState<"" | "doc" | "code">("");
  const codeRef = useRef<HTMLInputElement>(null);
  const status = me.verification;
  // עם Supabase צריך להיות מחובר/ת כדי לעבור אימות
  const needsLogin = !!supabase && !loading && !user;

  const sendDoc = async () => {
    if (!file || busy) return;
    setDocError("");
    if (!supabase || !user) {
      save({ ...me, verification: "pending" });
      setFile(null);
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setDocError("הקובץ גדול מדי. אפשר עד 10MB, למשל צילום רגיל בטלפון.");
      return;
    }
    setBusy("doc");
    try {
      const { data: pr } = await supabase.from("profiles").select("id").eq("user_id", user.id).single();
      if (!pr) throw new Error("no profile");
      const path = `${user.id}/${Date.now()}.${extOf(file)}`;
      const up = await supabase.storage
        .from("verification-docs")
        .upload(path, file, { contentType: file.type || undefined, upsert: false });
      if (up.error) throw up.error;
      const { error } = await supabase
        .from("verifications")
        .insert({ profile_id: pr.id, method: "document", status: "pending", document_path: path });
      if (error) throw error;
      setFile(null);
      await syncFromServer(true);
    } catch (e) {
      console.error("verification upload failed", e);
      const m = e instanceof Error ? e.message.toLowerCase() : "";
      setDocError(
        m.includes("mime") || m.includes("type")
          ? "סוג הקובץ לא נתמך. אפשר תמונה (JPG, PNG) או PDF."
          : "השליחה לא הצליחה. כדאי לנסות שוב בעוד רגע.",
      );
    } finally {
      setBusy("");
    }
  };

  const applyCode = async () => {
    const c = code.trim().toUpperCase();
    if (!c) {
      setCodeError("צריך להקליד קוד.");
      return;
    }
    if (busy) return;
    let ok = false;
    if (supabase && user) {
      setBusy("code");
      const { data, error } = await supabase.rpc("redeem_invite_code", { code: c });
      setBusy("");
      if (error) {
        setCodeError("משהו השתבש. כדאי לנסות שוב בעוד רגע.");
        return;
      }
      ok = data === true;
      if (ok) await syncFromServer(true);
    } else if (c === DEMO_CODE) {
      ok = true;
      save({ ...me, verification: "verified" });
    }
    if (ok) {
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
        {(
          "אפשר להירשם ולהסתכל בחופשיות. כדי להצטרף לחוויות או לארח, יש שלב אימות קצר, פעם אחת בלבד. BEYOND נבנה לפצועי ופצועות צה\"ל, בגוף ובנפש, וככה כולם כאן יודעים שהם בין אנשים שמבינים."
        )}
      </p>

      {needsLogin && (
        <section className={`${card} mt-6`}>
          <h2 className="text-2xl font-bold text-ink-900">קודם מתחברים</h2>
          <p className="mt-2 leading-relaxed text-ink-700">
            האימות נשמר בחשבון, ולכן צריך להתחבר או להירשם לפני שמתחילים. זה לוקח פחות מדקה.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/login"
              className="rounded-full bg-terracotta-500 px-6 py-3 text-lg font-bold text-white shadow-md transition hover:bg-terracotta-600"
            >
              התחברות
            </Link>
            <Link
              href="/signup"
              className="rounded-full border-2 border-ink-900 px-6 py-2.5 text-lg font-semibold transition hover:bg-sand-100"
            >
              הצטרפות
            </Link>
          </div>
        </section>
      )}

      {!needsLogin && !loading && (
      <>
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
            "האימות הושלם. אפשר להצטרף לכל החוויות ולארח. המסמך, אם הועלה, כבר נמחק."}
          {status === "pending" &&
            "קיבלנו את המסמך והוא בבדיקה. בדרך כלל זה לוקח עד 3 ימי עבודה, ונעדכן אותך במייל. יש לך קוד הזמנה? אפשר להשתמש בו כבר עכשיו."}
          {status === "none" && "האימות עוד לא הושלם. אפשר לבחור אחת משתי הדרכים כאן למטה."}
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
                    onChange={(e) => {
                      setFile(e.target.files?.[0] ?? null);
                      setDocError("");
                    }}
                  />
                </label>
                {file && (
                  <span dir="auto" className="min-w-0 truncate text-ink-900">
                    {file.name}
                  </span>
                )}
                <button
                  type="button"
                  disabled={!file || busy === "doc"}
                  aria-busy={busy === "doc"}
                  onClick={sendDoc}
                  className="rounded-full bg-terracotta-500 px-6 py-3 text-lg font-bold text-white shadow-md transition hover:bg-terracotta-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busy === "doc" ? "שולחים..." : "שליחה לבדיקה"}
                </button>
              </div>
            )}
            {docError && (
              <p role="alert" className="mt-2 font-medium text-terracotta-700">
                {docError}
              </p>
            )}

            <p className="mt-4 flex items-start gap-2 rounded-2xl bg-sand-100 p-4 text-ink-900">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-terracotta-700" aria-hidden="true" />
              <span>
                <span className="font-semibold">המסמך שלך מוגן. </span>
                רק צוות האימות של BEYOND בודק אותו, והוא נמחק מיד אחרי האימות. אף אחד אחר לא רואה אותו: לא
                משתתפים, לא מארחים, ולא שותפים.
              </span>
            </p>
            {!supabase && (
              <p className="mt-2 text-sm text-ink-500">
                בגרסת ההדגמה של האתר המסמך לא נשלח לשום מקום, ורק הסטטוס נשמר בדפדפן הזה.
              </p>
            )}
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
              קוד מקצין או קצינת השיקום, מארגון נכי צה&quot;ל, או מחבר או חברה שכבר מאומתים ב-BEYOND. עם קוד, האימות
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
                disabled={busy === "code"}
                aria-busy={busy === "code"}
                className="rounded-full bg-terracotta-500 px-6 py-3.5 text-lg font-bold text-white shadow-md transition hover:bg-terracotta-600 disabled:opacity-70"
              >
                {busy === "code" ? "בודקים..." : "אימות"}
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
          {"ליד השם שלך מופיע עכשיו התג \"חשבון מאומת\", גם בפרופיל וגם כשאחרים רואים אותך."}
        </p>
      )}
      </>
      )}
    </div>
  );
}
