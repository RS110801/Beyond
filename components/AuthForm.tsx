"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { IMG } from "@/lib/data";
import { newProfile, saveProfile } from "@/lib/my-profile";

const field =
  "mt-1.5 w-full rounded-2xl border border-sand-300 bg-white px-4 py-3.5 text-ink-900 focus:border-terracotta-500";

/** התחברות / הרשמה. בשלב 3 נחבר את זה ל-Supabase */
export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const isSignup = mode === "signup";
  const [showPass, setShowPass] = useState(false);
  const [name, setName] = useState("");
  const router = useRouter();

  return (
    <div className="grid grid-cols-1 min-h-screen lg:grid-cols-2">
      <div className="flex flex-col">
        {/* בטלפון ובטאבלט: רצועת תמונה מעל הטופס */}
        <div className="relative mt-18 h-[200px] w-full overflow-hidden lg:hidden">
          <Image
            src={IMG.brotherDog}
            alt="בחור עם הכלבה שלו"
            fill
            priority
            sizes="100vw"
            className="object-cover object-[50%_28%]"
          />
        </div>
      <div className="flex flex-1 items-center justify-center px-5 pb-16 pt-8 lg:pt-28">
        <div className="w-full max-w-md">
          <h1 className="text-4xl font-extrabold text-ink-900">
            {isSignup ? "נעים להכיר" : "טוב שחזרת"}
          </h1>
          {isSignup && (
            <p className="mt-2 text-lg font-semibold text-ink-900">
              BEYOND היא הקהילה של פצועי ופצועות צה&quot;ל, בגוף ובנפש.
            </p>
          )}
          <p className="mt-2 text-lg text-ink-700">
            {isSignup
              ? "רק שם, מייל וסיסמה. את כל השאר אפשר להשלים אחר כך, או לא."
              : "התגעגענו. בואו נמצא את החוויה הבאה."}
          </p>

          <form
            className="mt-8 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              // בשלב 3 זה יעבור דרך Supabase. בינתיים שומרים את השם בדפדפן וממשיכים.
              if (isSignup) {
                saveProfile(newProfile(name.trim()));
                router.push("/welcome");
              } else {
                router.push("/profile");
              }
            }}
          >
            {isSignup && (
              <label className="block">
                <span className="font-semibold">איך לקרוא לך?</span>
                <input
                  required
                  autoComplete="given-name"
                  className={field}
                  placeholder="שם פרטי"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
            )}
            <label className="block">
              <span className="font-semibold">מייל</span>
              <input
                required
                type="email"
                dir="ltr"
                autoComplete="email"
                className={`${field} text-right`}
                placeholder="name@example.com"
              />
            </label>
            <label className="block">
              <span className="font-semibold">סיסמה</span>
              <span className="relative block">
                <input
                  required
                  type={showPass ? "text" : "password"}
                  dir="ltr"
                  minLength={8}
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  className={`${field} pe-12 text-right`}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  aria-label={showPass ? "הסתרת הסיסמה" : "הצגת הסיסמה"}
                  className="absolute left-2 top-1/2 mt-0.5 -translate-y-1/2 rounded-lg p-2 text-ink-500 hover:text-ink-900"
                >
                  {showPass ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </span>
              {isSignup && <span className="mt-1 block text-sm text-ink-500">לפחות 8 תווים</span>}
            </label>

            {isSignup && (
              <label className="flex items-start gap-3 pt-1">
                <input type="checkbox" className="mt-1 h-5 w-5 accent-terracotta-500" />
                <span className="text-ink-700">אשמח לקבל הצעות לחוויות חדשות במייל (אפשר לבטל מתי שרוצים)</span>
              </label>
            )}

            <button
              type="submit"
              className="w-full rounded-full bg-terracotta-500 px-6 py-4 text-lg font-bold text-white shadow-md transition hover:bg-terracotta-600"
            >
              {isSignup ? "יצירת חשבון" : "התחברות"}
            </button>

          </form>

          {isSignup && (
            <p className="mt-5 rounded-2xl bg-sand-100 p-4 text-ink-700">
              אפשר להירשם ולהסתכל בחופשיות. כדי להצטרף לחוויות, יש שלב אימות קצר, פעם אחת בלבד. BEYOND נבנה
              לפצועי ופצועות צה&quot;ל, בגוף ובנפש. בני משפחה וחברים לא צריכים להירשם: הם מגיעים כ&apos;פלוס
              אחד&apos;.
            </p>
          )}

          {isSignup && (
            <p className="mt-3 text-ink-700">
              מה נשמר ומי רואה מה?{" "}
              <Link href="/privacy" className="font-semibold text-terracotta-700 underline underline-offset-4">
                הפרטיות שלך ב-BEYOND
              </Link>
            </p>
          )}

          <p className="mt-6 text-center text-ink-700">
            {isSignup ? "כבר יש לך חשבון? " : "עוד אין לך חשבון? "}
            <Link
              href={isSignup ? "/login" : "/signup"}
              className="font-semibold text-terracotta-600 underline underline-offset-4"
            >
              {isSignup ? "להתחברות" : "להצטרפות"}
            </Link>
          </p>
        </div>
      </div>
      </div>

      <div className="relative hidden lg:block">
        <Image
          src={IMG.brotherDog}
          alt="בחור עם הכלבה שלו"
          fill
          priority
          sizes="50vw"
          className="object-cover object-[50%_30%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#2A1F1A]/80 via-transparent to-transparent" />
        <p className="absolute inset-x-0 bottom-0 p-12 text-3xl font-bold leading-snug text-white">
          &quot;הגעתי לבד עם הכלבה שלי. חזרנו הביתה עם חברים חדשים, גם אני וגם היא.&quot;
          <span className="mt-3 block text-lg font-medium text-white/85">משתתף במפגש הכלבים</span>
        </p>
      </div>
    </div>
  );
}
