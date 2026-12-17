"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarDays, Clock, Hourglass, PartyPopper, ShieldCheck, UserPlus, Users, Utensils } from "lucide-react";
import { spotsLeftText } from "@/lib/labels";
import { useAddr } from "./Addr";
import { VerifyNotice } from "./VerificationBadge";
import { useMyProfile } from "@/lib/my-profile";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/auth";
import {
  joinExperience,
  joinWaitlist,
  leaveExperience,
  leaveWaitlist,
  useAttendance,
  useWaitInfo,
  type JoinResult,
} from "@/lib/joins";
import type { Gender } from "@/lib/types";

const RELATIONS = ["חבר/ה", "בן/בת משפחה", "בן/בת זוג", "מלווה"];

/** "אני מצטרף/ת" + "פלוס אחד". מי שמחובר/ת – נשמר בטבלת participants ב-Supabase */
export default function JoinPanel({
  experienceId,
  title,
  capacity,
  joined,
  plusOneAllowed,
  dateLabel,
  timeLabel,
  hostFirstName,
  hostGender,
  hasFood,
}: {
  experienceId: string;
  title: string;
  capacity: number;
  joined: number;
  plusOneAllowed: boolean;
  dateLabel: string;
  timeLabel: string;
  hostFirstName: string;
  hostGender: Gender | null;
  /** יש אוכל בחוויה – כדי להזכיר על אלרגיות */
  hasFood: boolean;
}) {
  const a = useAddr();
  const [me] = useMyProfile();
  const verified = me.verification === "verified";
  const { user } = useUser();
  // live = מחוברים לשרת: ההצטרפות נשמרת באמת. אחרת – גרסת ההדגמה, רק בדף הזה
  const live = !!supabase;
  const att = useAttendance(experienceId);
  const [isInLocal, setIsInLocal] = useState(false);
  const [needVerify, setNeedVerify] = useState(false);
  const [plusOneChoice, setPlusOneChoice] = useState(false);
  const [relationChoice, setRelationChoice] = useState(RELATIONS[0]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<JoinResult | "">("");

  const mine = live && user ? (att?.mine ?? null) : null;
  const isIn = live && user ? !!mine : isInLocal;
  const plusOne = mine ? mine.plusOne : plusOneChoice;
  const relation = mine ? mine.relation || RELATIONS[0] : relationChoice;
  // כמה תפוסים בלעדיי
  const base = live && att ? att.taken - (mine ? 1 + (mine.plusOne ? 1 : 0) : 0) : joined;
  const taken = base + (isIn ? 1 + (plusOne ? 1 : 0) : 0);
  const left = capacity - taken;
  const full = left <= 0;
  // ברשימת ההמתנה אפשר לבקש גם פלוס אחד: נכנסים כשמתפנים שני מקומות
  const canPlusOne = plusOneAllowed && (full || capacity - base >= 2);
  const wait = useWaitInfo(experienceId);
  const waitPos = live && user && !isIn ? (wait?.position ?? null) : null;
  const pct = Math.min(100, Math.round((taken / capacity) * 100));

  const join = async () => {
    setNotice("");
    if (!live) {
      if (verified) setIsInLocal(true);
      else setNeedVerify(true);
      return;
    }
    if (!user) {
      setNotice("login");
      return;
    }
    if (!verified) {
      setNeedVerify(true);
      return;
    }
    setBusy(true);
    const r = full
      ? await joinWaitlist(experienceId, plusOneChoice && canPlusOne, relationChoice)
      : await joinExperience(experienceId, plusOneChoice && canPlusOne, relationChoice);
    setBusy(false);
    if (r === "verify") setNeedVerify(true);
    else if (r !== "ok") setNotice(r);
  };

  const leaveWait = async () => {
    setNotice("");
    setBusy(true);
    const ok = await leaveWaitlist(experienceId);
    setBusy(false);
    if (!ok) setNotice("error");
  };

  const leave = async () => {
    setNotice("");
    if (!live || !user) {
      setIsInLocal(false);
      setPlusOneChoice(false);
      return;
    }
    setBusy(true);
    const ok = await leaveExperience(experienceId);
    setBusy(false);
    if (ok) setPlusOneChoice(false);
    else setNotice("error");
  };

  return (
    <>
      <div className="rounded-3xl border border-sand-200 bg-white p-6 shadow-xl shadow-sand-200/60">
        <p className="text-2xl font-extrabold text-ink-900">ללא עלות</p>
        <p className="mt-0.5 text-sm text-ink-500">בחסות שותפי BEYOND</p>

        <ul className="mt-4 space-y-2 text-ink-700">
          <li className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-terracotta-500" aria-hidden="true" />
            {dateLabel}
          </li>
          <li className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-terracotta-500" aria-hidden="true" />
            {timeLabel}
          </li>
        </ul>

        {/* כמה מקומות נשארו */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-1.5 font-medium text-ink-700">
              <Users className="h-4 w-4" aria-hidden="true" />
              {taken} מתוך {capacity} הצטרפו
            </span>
            <span className={`font-semibold ${left <= 3 ? "text-terracotta-600" : "text-terracotta-700"}`}>
              {spotsLeftText(left)}
            </span>
          </div>
          <div
            className="mt-2 h-2.5 overflow-hidden rounded-full bg-sand-100"
            role="progressbar"
            aria-valuenow={taken}
            aria-valuemin={0}
            aria-valuemax={capacity}
            aria-label="כמה מקומות תפוסים"
          >
            <div
              className="h-full rounded-full bg-gradient-to-l from-sunset-400 to-terracotta-500 transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {isIn ? (
          <div role="status" className="mt-6 rounded-2xl bg-terracotta-100 p-5 text-center">
            <PartyPopper className="mx-auto h-9 w-9 text-terracotta-700" aria-hidden="true" />
            <p className="mt-2 text-xl font-bold text-terracotta-700">{a("איזה כיף, את/ה בפנים!")}</p>
            <p className="mt-1 text-ink-900">
              שמרנו לך מקום{plusOne ? ` ועוד מקום ל${relation}` : ""}. יום לפני נזכיר לך כאן באתר ונבקש לאשר הגעה,
              כדי ש{hostFirstName} {hostGender === "f" ? "תדע" : hostGender === "m" ? "ידע" : "ידע/תדע"} מי מגיע.
            </p>
            {hasFood && (me.prefs?.allergies.length ?? 0) > 0 && (
              <p className="mt-3 flex items-start gap-2 rounded-xl bg-white p-3 text-start text-ink-900">
                <Utensils className="mt-0.5 h-5 w-5 shrink-0 text-terracotta-700" aria-hidden="true" />
                <span>
                  {hostGender === "f" ? "המארחת תקבל" : "המארח יקבל"} עדכון על האלרגיה שלך (
                  {me.prefs!.allergies.join(", ")}). בכל זאת, מומלץ לוודא גם במקום.
                </span>
              </p>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={leave}
              className="mt-4 text-sm font-medium text-ink-700 underline underline-offset-4 hover:text-ink-900 disabled:opacity-60"
            >
              {busy ? "מבטלים..." : "ביטול ההצטרפות"}
            </button>
            {notice === "error" && (
              <p role="alert" className="mt-2 text-sm font-semibold text-terracotta-700">
                הביטול לא הצליח. כדאי לנסות שוב בעוד רגע.
              </p>
            )}
          </div>
        ) : waitPos !== null ? (
          <div role="status" className="mt-6 rounded-2xl bg-sand-100 p-5 text-center">
            <Hourglass className="mx-auto h-8 w-8 text-terracotta-700" aria-hidden="true" />
            <p className="mt-2 text-xl font-bold text-ink-900">{a("את/ה ברשימת ההמתנה", "אתם ברשימת ההמתנה")}</p>
            <p className="mt-1 text-ink-700">
              {waitPos === 1 ? "ראשונים בתור." : `מקום ${waitPos} בתור.`} אם יתפנה מקום, נכניס אותך אוטומטית ונספר לך
              בכניסה הבאה לאתר.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={leaveWait}
              className="mt-4 text-sm font-medium text-ink-700 underline underline-offset-4 hover:text-ink-900 disabled:opacity-60"
            >
              {busy ? "רגע..." : "לצאת מרשימת ההמתנה"}
            </button>
            {notice === "error" && (
              <p role="alert" className="mt-2 text-sm font-semibold text-terracotta-700">
                זה לא הצליח. כדאי לנסות שוב בעוד רגע.
              </p>
            )}
          </div>
        ) : (
          <>
            {plusOneAllowed && (
              <fieldset className="mt-6 rounded-2xl border border-sand-200 p-4">
                <legend className="sr-only">פלוס אחד</legend>
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={plusOneChoice && canPlusOne}
                    disabled={!canPlusOne}
                    onChange={(ev) => setPlusOneChoice(ev.target.checked)}
                    className="mt-1 h-5 w-5 accent-terracotta-500"
                  />
                  <span>
                    <span className="flex items-center gap-1.5 font-bold text-ink-900">
                      <UserPlus className="h-4 w-4 text-terracotta-700" aria-hidden="true" />
                      פלוס אחד
                    </span>
                    <span className="text-sm text-ink-700">
                      {canPlusOne ? "להגיע עם מישהו קרוב. בני משפחה וחברים מצטרפים רק כפלוס אחד, וגם הם חלק מהקבוצה." : "אין מספיק מקום לפלוס אחד הפעם."}
                    </span>
                  </span>
                </label>
                {plusOneChoice && canPlusOne && (
                  <label className="mt-3 block">
                    <span className="text-sm font-medium text-ink-700">מי מגיע איתך?</span>
                    <select
                      value={relationChoice}
                      onChange={(ev) => setRelationChoice(ev.target.value)}
                      className="mt-1 w-full rounded-xl border border-sand-300 bg-white p-2.5"
                    >
                      {RELATIONS.map((r) => (
                        <option key={r}>{r}</option>
                      ))}
                    </select>
                  </label>
                )}
              </fieldset>
            )}

            <button
              type="button"
              disabled={busy || (full && !live)}
              aria-busy={busy}
              onClick={join}
              className="mt-5 w-full rounded-full bg-terracotta-500 px-6 py-4 text-lg font-bold text-white shadow-md transition hover:bg-terracotta-600 hover:shadow-lg active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy
                ? "שומרים מקום..."
                : full
                  ? live
                    ? "להיכנס לרשימת המתנה"
                    : "הקבוצה מלאה"
                  : plusOneChoice && canPlusOne
                    ? "אנחנו מצטרפים"
                    : a("אני מצטרף/ת")}
            </button>
            <div role="alert">
              {notice === "login" && (
                <div className="mt-4 rounded-2xl bg-sand-100 p-4 text-ink-900">
                  <p className="font-semibold">כדי להצטרף צריך להתחבר. זה לוקח פחות מדקה.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link
                      href="/login"
                      className="rounded-full bg-terracotta-500 px-5 py-2.5 font-bold text-white transition hover:bg-terracotta-600"
                    >
                      התחברות
                    </Link>
                    <Link
                      href="/signup"
                      className="rounded-full border-2 border-ink-900 px-5 py-2 font-semibold transition hover:bg-white"
                    >
                      הצטרפות
                    </Link>
                  </div>
                </div>
              )}
              {notice === "full" && (
                <p className="mt-4 rounded-2xl bg-terracotta-100 p-4 font-semibold text-terracotta-700">
                  לא הצלחנו לשמור מקום: הקבוצה כבר מלאה, או שהחוויה כבר התקיימה.
                </p>
              )}
              {notice === "error" && (
                <p className="mt-4 rounded-2xl bg-terracotta-100 p-4 font-semibold text-terracotta-700">
                  משהו השתבש. כדאי לנסות שוב בעוד רגע.
                </p>
              )}
            </div>
            <p className="mt-3 text-center text-sm text-ink-500">
              {full && live
                ? `הקבוצה מלאה${wait && wait.waiting > 0 ? ` (${wait.waiting} ברשימת ההמתנה)` : ""}. אם מישהו מבטל, הראשונים בתור נכנסים אוטומטית.`
                : "אפשר לבטל בכל שלב, בלי לתת הסבר."}
            </p>
            {needVerify && !verified && (
              <div className="mt-5">
                <VerifyNotice status={me.verification} action="ההצטרפות לחוויה" />
              </div>
            )}
          </>
        )}

        <p className="mt-5 flex items-start gap-2 border-t border-sand-200 pt-4 text-sm text-ink-700">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-terracotta-700" aria-hidden="true" />
          המפגש הראשון תמיד בקבוצה, במקום ציבורי, עם {hostGender === "f" ? "מארחת מאומתת" : "מארח מאומת"}.
        </p>
      </div>

      {/* פס תחתון בטלפון */}
      {!isIn && waitPos === null && (
        <div className="fixed inset-x-0 bottom-[68px] z-30 md:bottom-0 border-t border-sand-200 bg-white/95 px-5 py-3 backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-md items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="truncate font-bold text-ink-900">{title}</p>
              <p className="text-sm text-ink-700">{spotsLeftText(left)}</p>
            </div>
            <a
              href="#join"
              onClick={() => {
                if (live && !user) setNotice("login");
                else if (!verified) setNeedVerify(true);
              }}
              className="shrink-0 rounded-full bg-terracotta-500 px-6 py-3 text-lg font-bold text-white shadow-md"
            >
              {full && live ? "רשימת המתנה" : a("אני מצטרף/ת")}
            </a>
          </div>
        </div>
      )}
    </>
  );
}
