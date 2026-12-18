"use client";

// "איך היה?": משוב אחרי שחוויה עברה (טבלת feedback)
import { useEffect, useState } from "react";
import { supabase } from "./supabase";

const EVENT = "beyond-feedback";

export type Accessible = "yes" | "partial" | "no";

async function myProfileId(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const uid = data.session?.user.id;
  if (!uid) return null;
  const { data: pr } = await supabase.from("profiles").select("id").eq("user_id", uid).maybeSingle();
  return pr?.id ?? null;
}

/** החוויות שכבר נתתי עליהן משוב. null = עוד טוען */
export function useMyFeedbackIds() {
  const [ids, setIds] = useState<string[] | null>(null);
  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    const load = async () => {
      const { data } = await supabase!.from("feedback").select("experience_id");
      if (alive) setIds((data ?? []).map((r) => r.experience_id as string));
    };
    load();
    window.addEventListener(EVENT, load);
    return () => {
      alive = false;
      window.removeEventListener(EVENT, load);
    };
  }, []);
  return ids;
}

export async function submitFeedback(
  experienceId: string,
  f: { rating: number; wouldReturn: boolean | null; accessible: Accessible | null },
) {
  const pid = await myProfileId();
  if (!pid || !supabase) return false;
  const { error } = await supabase.from("feedback").insert({
    experience_id: experienceId,
    profile_id: pid,
    rating: f.rating,
    would_return: f.wouldReturn,
    accessible: f.accessible,
    accessibility_ok: f.accessible === null ? null : f.accessible === "yes",
  });
  if (error && error.code !== "23505") {
    console.error("feedback failed", error);
    return false;
  }
  window.dispatchEvent(new Event(EVENT));
  return true;
}

/** סיכום המשוב לדף הניהול, בלי שמות */
export interface FeedbackSummary {
  count: number;
  /** ממוצע הדירוג, 1-5 */
  average: number;
  /** כמה ענו "כן" ל"הייתי מגיע/ה שוב?", ומתוך כמה שענו */
  again: { yes: number; answered: number };
  accessible: Record<Accessible, number>;
}

export function summarizeFeedback(
  rows: { rating: number; would_return: boolean | null; accessible: Accessible | null }[],
): FeedbackSummary {
  const acc: Record<Accessible, number> = { yes: 0, partial: 0, no: 0 };
  for (const r of rows) if (r.accessible) acc[r.accessible]++;
  const answered = rows.filter((r) => r.would_return !== null);
  return {
    count: rows.length,
    average: rows.length ? rows.reduce((s, r) => s + r.rating, 0) / rows.length : 0,
    again: { yes: answered.filter((r) => r.would_return).length, answered: answered.length },
    accessible: acc,
  };
}
