"use client";

import { useState } from "react";
import { CalendarDays, Clock, PartyPopper, ShieldCheck, UserPlus, Users, Utensils } from "lucide-react";
import { spotsLeftText } from "@/lib/labels";
import { useAddr } from "./Addr";
import { VerifyNotice } from "./VerificationBadge";
import { useMyProfile } from "@/lib/my-profile";
import type { Gender } from "@/lib/types";

const RELATIONS = ["חבר/ה", "בן/בת משפחה", "בן/בת זוג", "מלווה"];

/** "אני מצטרף/ת" + "פלוס אחד". בשלב 4 זה יישמר בטבלת participants */
export default function JoinPanel({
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
  title: string;
  capacity: number;
  joined: number;
  plusOneAllowed: boolean;
  dateLabel: string;
  timeLabel: string;
  hostFirstName: string;
  hostGender: Gender;
  /** יש אוכל בחוויה – כדי להזכיר על אלרגיות */
  hasFood: boolean;
}) {
  const a = useAddr();
  const [me] = useMyProfile();
  const verified = me.verification === "verified";
  const [isIn, setIsIn] = useState(false);
  const [needVerify, setNeedVerify] = useState(false);
  const [plusOne, setPlusOne] = useState(false);
  const [relation, setRelation] = useState(RELATIONS[0]);

  const taken = joined + (isIn ? 1 + (plusOne ? 1 : 0) : 0);
  const left = capacity - taken;
  const canPlusOne = plusOneAllowed && capacity - joined >= 2;
  const pct = Math.min(100, Math.round((taken / capacity) * 100));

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
              שמרנו לך מקום{plusOne ? ` ועוד מקום ל${relation}` : ""}. יום לפני תגיע הודעה מ{hostFirstName} עם
              כל הפרטים.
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
              onClick={() => {
                setIsIn(false);
                setPlusOne(false);
              }}
              className="mt-4 text-sm font-medium text-ink-700 underline underline-offset-4 hover:text-ink-900"
            >
              ביטול ההצטרפות
            </button>
          </div>
        ) : (
          <>
            {plusOneAllowed && (
              <fieldset className="mt-6 rounded-2xl border border-sand-200 p-4">
                <legend className="sr-only">פלוס אחד</legend>
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={plusOne}
                    disabled={!canPlusOne}
                    onChange={(ev) => setPlusOne(ev.target.checked)}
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
                {plusOne && (
                  <label className="mt-3 block">
                    <span className="text-sm font-medium text-ink-700">מי מגיע איתך?</span>
                    <select
                      value={relation}
                      onChange={(ev) => setRelation(ev.target.value)}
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
              disabled={left <= 0}
              onClick={() => (verified ? setIsIn(true) : setNeedVerify(true))}
              className="mt-5 w-full rounded-full bg-terracotta-500 px-6 py-4 text-lg font-bold text-white shadow-md transition hover:bg-terracotta-600 hover:shadow-lg active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {left <= 0 ? "הקבוצה מלאה" : plusOne ? "אנחנו מצטרפים" : a("אני מצטרף/ת")}
            </button>
            <p className="mt-3 text-center text-sm text-ink-500">אפשר לבטל עד 24 שעות לפני, בלי לתת הסבר.</p>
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
      {!isIn && (
        <div className="fixed inset-x-0 bottom-[68px] z-30 md:bottom-0 border-t border-sand-200 bg-white/95 px-5 py-3 backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-md items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="truncate font-bold text-ink-900">{title}</p>
              <p className="text-sm text-ink-700">{spotsLeftText(left)}</p>
            </div>
            <a
              href="#join"
              onClick={() => {
                if (!verified) setNeedVerify(true);
              }}
              className="shrink-0 rounded-full bg-terracotta-500 px-6 py-3 text-lg font-bold text-white shadow-md"
            >
              {a("אני מצטרף/ת")}
            </a>
          </div>
        </div>
      )}
    </>
  );
}
