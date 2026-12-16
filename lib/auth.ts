"use client";

// הרשמה, התחברות ויציאה דרך Supabase
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { clearLocalProfile } from "./my-profile";

/** מי מחובר/ת עכשיו. user = null כשאין חיבור */
export function useUser() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(!!supabase);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return { user, loading };
}

/** השם שנבחר בהרשמה */
export function userName(user: User | null) {
  const n = user?.user_metadata?.name;
  return typeof n === "string" && n.trim() ? n.trim() : "";
}

/** הודעות השגיאה של Supabase, בעברית פשוטה */
export function authErrorText(message: string) {
  const m = message.toLowerCase();
  if (m.includes("already registered") || m.includes("already been registered"))
    return "המייל הזה כבר רשום. אפשר להתחבר במקום להירשם.";
  if (m.includes("invalid login credentials")) return "המייל או הסיסמה לא נכונים. כדאי לבדוק ולנסות שוב.";
  if (m.includes("email not confirmed"))
    return "צריך קודם לאשר את המייל: שלחנו קישור לתיבת הדואר. (כדאי לבדוק גם בספאם.)";
  if (m.includes("rate limit") || m.includes("too many"))
    return "היו יותר מדי ניסיונות בזמן קצר. כדאי לחכות כמה דקות ולנסות שוב.";
  if (m.includes("password")) return "הסיסמה קצרה או פשוטה מדי. צריך לפחות 8 תווים.";
  if (m.includes("email")) return "כתובת המייל לא נראית תקינה.";
  if (m.includes("fetch") || m.includes("network")) return "אין חיבור לאינטרנט כרגע. כדאי לנסות שוב.";
  return "משהו השתבש. כדאי לנסות שוב בעוד רגע.";
}

export async function signOut() {
  if (supabase) await supabase.auth.signOut();
  clearLocalProfile();
}
