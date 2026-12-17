"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BellRing, PartyPopper, X } from "lucide-react";
import { useAddr } from "./Addr";
import { formatDate } from "@/lib/labels";
import { ackPromotion, confirmAttendance, leaveExperience, useMyJoins, type MyJoin } from "@/lib/joins";

const DISMISSED = "beyond-bar-dismissed";

/** ההפרש בשעות בין שעון ישראל ל-UTC ביום מסוים (2 בחורף, 3 בקיץ) */
function israelOffset(d: Date) {
  try {
    const tz = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jerusalem", timeZoneName: "shortOffset" })
      .formatToParts(d)
      .find((p) => p.type === "timeZoneName")?.value;
    const m = tz?.match(/GMT([+-]\d+)/);
    if (m) return Number(m[1]);
  } catch {
    // דפדפן ישן – נשארים עם שעון חורף
  }
  return 2;
}

/** מתי החוויה מתחילה (במילישניות), לפי שעון ישראל */
function startsAt(j: MyJoin) {
  const asUtc = Date.parse(`${j.date}T${j.start}:00Z`);
  return asUtc - israelOffset(new Date(asUtc)) * 3_600_000;
}

/** התאריך של היום בישראל, YYYY-MM-DD */
const israelToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());

type Alert = { kind: "promoted" | "reminder"; join: MyJoin };

/**
 * פס בראש האתר, רק למי שמחובר/ת:
 * "התפנה לך מקום!" – כשנכנסת מרשימת ההמתנה
 * "מחר יש לך חוויה! מגיע/ה?" – ב-24 השעות שלפני חוויה, עד שעונים
 */
export default function AttendanceBar() {
  const a = useAddr();
  const joins = useMyJoins();
  const [now, setNow] = useState(() => Date.now());
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [askGiveUp, setAskGiveUp] = useState(false);
  const [done, setDone] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    try {
      setDismissed(JSON.parse(sessionStorage.getItem(DISMISSED) ?? "[]"));
    } catch {
      // לא נורא
    }
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  // אחרי "תודה" – הפס נעלם לבד
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(""), 5000);
    return () => clearTimeout(t);
  }, [done]);

  const alerts: Alert[] = [];
  for (const j of [...(joins ?? [])].sort((x, y) => startsAt(x) - startsAt(y))) {
    if (j.status === "cancelled") continue;
    const start = startsAt(j);
    if (start < now) continue;
    if (j.promoted) alerts.push({ kind: "promoted", join: j });
    else if (!j.confirmed && start - now <= 24 * 3_600_000) alerts.push({ kind: "reminder", join: j });
  }
  // קודם "התפנה לך מקום", ואחר כך תזכורות
  alerts.sort((x, y) => (x.kind === y.kind ? 0 : x.kind === "promoted" ? -1 : 1));
  const alert = alerts.find((x) => !dismissed.includes(`${x.kind}:${x.join.experienceId}`));

  if (!alert && !done) return null;

  const dismiss = () => {
    if (!alert) return;
    const next = [...dismissed, `${alert.kind}:${alert.join.experienceId}`];
    setDismissed(next);
    try {
      sessionStorage.setItem(DISMISSED, JSON.stringify(next));
    } catch {
      // לא נורא
    }
  };

  const run = async (action: () => Promise<boolean>, thanks: string) => {
    setBusy(true);
    setFailed(false);
    const ok = await action();
    setBusy(false);
    setAskGiveUp(false);
    if (ok) setDone(thanks);
    else setFailed(true);
  };

  const j = alert?.join;
  const day = j && j.date === israelToday() ? "היום" : "מחר";

  return (
    <div className="fixed inset-x-0 top-18 z-40 px-3 pt-2 sm:px-5">
      <div
        role="status"
        className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-terracotta-500/30 bg-terracotta-100 p-4 shadow-lg shadow-terracotta-500/10"
      >
        {done ? (
          <p className="flex-1 font-semibold text-ink-900">{done}</p>
        ) : (
          j &&
          alert && (
            <>
              {alert.kind === "promoted" ? (
                <PartyPopper className="h-7 w-7 shrink-0 text-terracotta-600" aria-hidden="true" />
              ) : (
                <BellRing className="h-7 w-7 shrink-0 text-terracotta-600" aria-hidden="true" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-lg font-bold text-ink-900">
                  {alert.kind === "promoted"
                    ? `התפנה לך מקום! ${a("את/ה בפנים", "אתם בפנים")}`
                    : `${day} יש לך חוויה! ${a("מגיע/ה?", "מגיעים?")}`}
                </p>
                <p className="text-ink-700">
                  <Link
                    href={`/experiences/${j.experienceId}`}
                    className="font-semibold text-terracotta-600 underline-offset-4 hover:underline"
                  >
                    {j.title}
                  </Link>
                  , {alert.kind === "promoted" ? `${formatDate(j.date)} ` : ""}בשעה {j.start}
                </p>
                {failed && (
                  <p role="alert" className="mt-1 text-sm font-semibold text-terracotta-700">
                    זה לא הצליח. כדאי לנסות שוב בעוד רגע.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {alert.kind === "promoted" ? (
                  askGiveUp ? (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          run(() => leaveExperience(j.experienceId), "ויתרת על המקום. תודה שעדכנת!")
                        }
                        className="rounded-full bg-terracotta-600 px-5 py-2.5 font-bold text-white transition hover:bg-terracotta-700 disabled:opacity-60"
                      >
                        {busy ? "רגע..." : "כן, לוותר"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setAskGiveUp(false)}
                        className="rounded-full px-4 py-2.5 font-semibold text-ink-700 hover:text-ink-900"
                      >
                        {a("לא, אני נשאר/ת", "לא, נשארים")}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => run(() => ackPromotion(j.experienceId), "מעולה, נתראה שם!")}
                        className="rounded-full bg-terracotta-500 px-5 py-2.5 font-bold text-white transition hover:bg-terracotta-600 disabled:opacity-60"
                      >
                        מעולה!
                      </button>
                      <button
                        type="button"
                        onClick={() => setAskGiveUp(true)}
                        className="rounded-full border-2 border-ink-900/20 px-4 py-2 font-semibold text-ink-900 transition hover:bg-white"
                      >
                        לוותר על המקום
                      </button>
                    </>
                  )
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => run(() => confirmAttendance(j.experienceId), "מעולה, נתראה שם!")}
                      className="rounded-full bg-terracotta-500 px-5 py-2.5 font-bold text-white transition hover:bg-terracotta-600 disabled:opacity-60"
                    >
                      {a("מגיע/ה", "מגיעים")} ✓
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        run(() => leaveExperience(j.experienceId), "ביטלנו את ההצטרפות. תודה שעדכנת!")
                      }
                      className="rounded-full border-2 border-ink-900/20 px-4 py-2 font-semibold text-ink-900 transition hover:bg-white disabled:opacity-60"
                    >
                      לא אוכל להגיע
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={dismiss}
                  aria-label="לסגור לעכשיו"
                  title="לסגור לעכשיו"
                  className="rounded-full p-2 text-ink-700 transition hover:bg-white hover:text-ink-900"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </>
          )
        )}
      </div>
    </div>
  );
}
