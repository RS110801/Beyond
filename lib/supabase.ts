// החיבור למסד הנתונים ב-Supabase.
// הכתובת והמפתח הציבורי מגיעים מ-.env.local (במחשב) ומההגדרות ב-Vercel (באתר החי).
// אם הם חסרים, האתר ממשיך לעבוד בגרסת ההדגמה (supabase = null).
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const supabase: SupabaseClient | null =
  url && key
    ? createClient(url, key, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      })
    : null;

/** האם האתר מחובר למסד הנתונים */
export const hasSupabase = supabase !== null;
