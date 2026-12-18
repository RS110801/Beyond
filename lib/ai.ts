"use client";

// קריאה ל-AI מהדפדפן: שולחים לשרת שלנו (app/api/ai), והשרת מדבר עם Gemini
import { supabase } from "./supabase";

export type AiFail = "login" | "verify" | "limit" | "story" | "consent" | "host" | "bad" | "failed";
export type AiResult<T> = { ok: true; data: T } | { ok: false; error: AiFail };

export async function callAi<T>(path: "search" | "match" | "icebreakers" | "write", body: object): Promise<AiResult<T>> {
  if (!supabase) return { ok: false, error: "failed" };
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return { ok: false, error: "login" };
  try {
    const res = await fetch(`/api/ai/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: (json.error as AiFail) ?? "failed" };
    return { ok: true, data: json as T };
  } catch {
    return { ok: false, error: "failed" };
  }
}

/** הודעה ידידותית לכל שגיאה (בלשון ניטרלית) */
export const AI_ERROR_TEXT: Record<AiFail, string> = {
  login: "כדי להשתמש בזה צריך להתחבר.",
  verify: "האפשרות הזו פתוחה רק אחרי אימות.",
  limit: "הגעתם להגבלה היומית. אפשר לנסות שוב מחר.",
  story: "כדי להשתמש בזה צריך סיפור שגלוי ל\"מי שעבר משהו דומה\" או ל\"כולם\".",
  consent: "צריך קודם לאשר את השליחה לבינה המלאכותית.",
  host: "רק המארחים של החוויה יכולים להשתמש בזה.",
  bad: "צריך לכתוב קצת יותר.",
  failed: "הבינה המלאכותית לא ענתה הפעם. אפשר לנסות שוב בעוד רגע.",
};
