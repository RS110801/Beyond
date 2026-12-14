"use client";

import Link from "next/link";
import { ArrowLeft, BadgeCheck, Clock, ShieldQuestion } from "lucide-react";
import { useAddr } from "./Addr";
import type { VerificationStatus } from "@/lib/types";

/** סטטוס האימות שלי: לא מאומת/ת / בבדיקה / מאומת/ת */
export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const a = useAddr();
  if (status === "verified")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-terracotta-100 px-3 py-1 text-base font-semibold text-terracotta-700">
        <BadgeCheck className="h-5 w-5" aria-hidden="true" />
        {a("משתמש/ת מאומת/ת")}
      </span>
    );
  if (status === "pending")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-sunset-100 px-3 py-1 text-base font-semibold text-terracotta-700">
        <Clock className="h-5 w-5" aria-hidden="true" />
        אימות בבדיקה
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-base font-semibold text-ink-700 ring-1 ring-sand-300">
      <ShieldQuestion className="h-5 w-5" aria-hidden="true" />
      {a("לא מאומת/ת")}
    </span>
  );
}

/** הסבר עדין למי שעוד לא מאומת/ת, עם כפתור "לאימות" */
export function VerifyNotice({ status, action }: { status: VerificationStatus; action: string }) {
  const a = useAddr();
  return (
    <div role="status" className="rounded-2xl bg-terracotta-50 p-5 ring-1 ring-terracotta-100">
      <p className="font-bold text-ink-900">
        {status === "pending" ? "המסמך שלך עוד בבדיקה" : a(`רגע לפני ש${action}`)}
      </p>
      <p className="mt-1 leading-relaxed text-ink-900">
        {status === "pending"
          ? a("ברגע שהאימות יאושר, אפשר יהיה להצטרף ולארח. יש לך קוד הזמנה? אפשר לאמת איתו מיד.")
          : a(
              "BEYOND היא הקהילה של פצועי ופצועות צה\"ל, בגוף ובנפש. כדי ש" +
                action +
                " צריך לאמת את זה פעם אחת בלבד. זה לוקח דקה, ואת/ה מחליט/ה איך.",
            )}
      </p>
      <Link
        href="/verify"
        className="mt-4 inline-flex items-center gap-2 rounded-full bg-terracotta-500 px-6 py-3 text-lg font-bold text-white shadow-md transition hover:bg-terracotta-600"
      >
        לאימות
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
