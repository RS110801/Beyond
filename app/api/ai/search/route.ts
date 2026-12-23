// "ספרו מה בא לכם": Gemini בוחר עד 3 חוויות שמתאימות למה שכתבו.
// נשלחים ל-Google רק הטקסט שנכתב בשדה, פרטי החוויות שפורסמו, והאזור שנבחר בפרופיל. בלי שום מידע אישי אחר.
import { SAFETY, codeOf, addressRule, askGemini, fail, israelToday, takeQuota, userClient } from "@/lib/ai-server";

export const maxDuration = 60;

const SCHEMA = {
  type: "OBJECT",
  properties: {
    // false = הטקסט לא קשור בכלל ליציאה או לחוויה
    understood: { type: "BOOLEAN" },
    // true = נשמע שמישהו במצוקה רגשית קשה – נציג בעדינות קישור לקווי תמיכה
    distress: { type: "BOOLEAN" },
    matches: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { id: { type: "STRING" }, reason: { type: "STRING" } },
        required: ["id", "reason"],
      },
    },
  },
  required: ["understood", "distress", "matches"],
};

// שמות האזורים, כדי ש-Gemini יוכל לכתוב "באזור אחר" בצורה ברורה
const REGION_NAMES: Record<string, string> = {
  north: "הצפון והגליל",
  golan: "הגולן",
  haifa: "חיפה והסביבה",
  center: "המרכז ותל אביב",
  jerusalem: "ירושלים",
  south: "הדרום",
  eilat: "אילת",
};

// איך לכתוב "איפה זה" בסוף המשפט, ואילו מילים אומרות שהמשפט כבר ציין את האזור
const REGION_AREA: Record<string, { phrase: string; words: string[] }> = {
  north: { phrase: "בצפון", words: ["צפון", "גליל"] },
  golan: { phrase: "ברמת הגולן", words: ["גולן"] },
  haifa: { phrase: "באזור חיפה", words: ["חיפה"] },
  center: { phrase: "במרכז", words: ["מרכז", "תל אביב"] },
  jerusalem: { phrase: "באזור ירושלים", words: ["ירושלים"] },
  south: { phrase: "בדרום", words: ["דרום", "נגב"] },
  eilat: { phrase: "באילת", words: ["אילת"] },
};

/**
 * בקוד, לא רק בהוראות: אם החוויה לא באזור של המשתמש/ת והמשפט לא אומר איפה היא – מוסיפים בעדינות.
 * לא מוסיפים אם כתבו בחיפוש את האזור הזה בעצמם (למשל "משהו בצפון").
 */
function withRegionNote(reason: string, place: { region: string | null; city: string }, home: string | null, asked: string) {
  if (!home || !place.region || place.region === home) return reason;
  const area = REGION_AREA[place.region];
  if (!area) return reason;
  const said = (s: string) => [place.city, ...area.words].some((w) => w && s.includes(w));
  if (said(reason) || area.words.some((w) => asked.includes(w))) return reason;
  const city = place.city.trim();
  const where = !city || area.phrase.includes(city)
    ? area.phrase
    : `${city.startsWith("ליד") ? city : `ב${city}`}, ${area.phrase}`;
  const base = reason.trim().replace(/[.!]*$/, "");
  return `${base}. החוויה הזאת ${where}.`;
}

/** כלל האזור: מעדיפים את האזור מהפרופיל, אלא אם כתבו מקום אחר או שלא משנה להם */
function regionRule(region: string | null) {
  if (!region || !REGION_NAMES[region]) return "The user's home region is unknown: do not prefer any region.";
  return [
    `The user's home region (from their profile) is "${region}" (${REGION_NAMES[region]}).`,
    "Experiences in that region have in_user_region = true and come first in the list.",
    "Region rules, in this order:",
    "1. If the text names a specific place or region (for example 'משהו בצפון', 'בירושלים', 'ליד הים באילת'),",
    "   follow what they wrote and ignore the profile region.",
    "2. Otherwise, if the text says the place does not matter (for example 'לא משנה לי לאן', 'מוכן לנסוע'),",
    "   choose from all regions.",
    "3. Otherwise, choose ONLY experiences with in_user_region = true.",
    "   Use an experience from another region only if fewer than 3 experiences in the user's region fit reasonably,",
    "   and then say gently in its sentence that it is in another region (name the region in Hebrew).",
  ].join("\n");
}

/** ההוראות ל-Gemini (בקובץ route מותר לייצא רק POST וכדומה, לכן לא מיוצא) */
function searchSystem(address: unknown, region: string | null) {
  return [
    "You recommend group experiences on BEYOND, an Israeli site for wounded IDF veterans.",
    SAFETY,
    "The user writes freely in their own words: slang, typos, half sentences, or just a feeling",
    "(for example 'יום רע, צריך לצאת מהבית'). Understand what they mean and what would do them good.",
    "",
    "If the text is in any way about going out, doing something, meeting people, a mood or a feeling:",
    "- understood = true.",
    "- ALWAYS return the 3 closest experiences from the list (fewer only if the list is shorter), closest first,",
    "  even when none is a perfect fit.",
    "- For each, write ONE short, warm Hebrew sentence (max 25 words): why it is close to what they wrote.",
    "  If it is not a perfect fit, say honestly and gently what is different (for example a different region,",
    "  more people than they wanted, or a different kind of activity).",
    "",
    "Only if the text has nothing to do with going out or an experience at all (for example 'מה מזג האוויר מחר?'",
    "or random letters): understood = false and an empty list.",
    "",
    "distress = true only if the text suggests serious emotional distress, hopelessness or a crisis",
    "(not just a bad day or boredom). Still recommend experiences as usual.",
    "",
    regionRule(region),
    "",
    "Use only ids from the list. Base every claim only on the experience details. Never mention prices.",
    addressRule(address),
    "Write simple, natural and correct Hebrew, using Hebrew letters only.",
    "Never assume things about the user that they did not write (what they love, their history, their injury).",
    "Categories: nature, photo, music, sport, food, talk. Moods: live = adventure/doing,",
    "understand = being with people who went through something similar, talk = relaxed conversation.",
    "group_type: women / men / families / mixed. Place features use yes/partial/no for accessibility needs",
    "(quiet, not_crowded, wheelchair, short_walk, shade and more).",
  ].join("\n");
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim().slice(0, 300) : "";
  if (text.length < 2) return fail("bad");

  const sb = userClient(req);
  if (!sb) return fail("login", 401);
  const denied = await takeQuota(sb, "search");
  if (denied) return denied;

  // רק האזור מהפרופיל – בלי שום מידע אישי אחר
  const { data: auth } = await sb.auth.getUser();
  const { data: me } = auth.user
    ? await sb.from("profiles").select("region").eq("user_id", auth.user.id).maybeSingle()
    : { data: null };
  const region = typeof me?.region === "string" && REGION_NAMES[me.region] ? me.region : null;

  const { data, error } = await sb
    .from("experiences")
    .select(
      "id, title, tagline, description, category, moods, date, start_time, group_type, food, shabbat, near_transit, plus_one, offers, place:places (name, city, region, features)",
    )
    .eq("status", "published")
    .gte("date", israelToday())
    .order("date")
    .limit(60);
  if (error || !data) {
    console.error("search: experiences failed", error?.message);
    return fail("failed", 500, `D${error?.code ?? ""}`);
  }
  if (data.length === 0) return Response.json({ understood: true, distress: false, matches: [] });

  // רשימה קצרה ונקייה – רק פרטי החוויה. חוויות באזור של המשתמש/ת ראשונות (ובתוכן לפי תאריך)
  const placeOf = (e: (typeof data)[number]) => {
    type Pl = { region?: string; city?: string };
    const raw = e.place as unknown as Pl | Pl[] | null;
    const pl = Array.isArray(raw) ? raw[0] : raw;
    return { region: pl?.region ?? null, city: pl?.city ?? "" };
  };
  const placeRegion = (e: (typeof data)[number]) => placeOf(e).region;
  const places = new Map(data.map((e) => [e.id as string, placeOf(e)]));
  const list = data
    .map((e) => ({
      ...e,
      in_user_region: region ? placeRegion(e) === region : undefined,
      description: String(e.description ?? "").slice(0, 400),
    }))
    .sort((a, b) => Number(!!b.in_user_region) - Number(!!a.in_user_region));

  try {
    const out = await askGemini<{
      understood: boolean;
      distress: boolean;
      matches: { id: string; reason: string }[];
    }>(searchSystem(body?.address, region), `<user_text>${text}</user_text>\n\nExperiences:\n${JSON.stringify(list)}`, SCHEMA);
    const ids = new Set(list.map((e) => e.id as string));
    const seen = new Set<string>();
    const matches = (out.matches ?? [])
      .filter((m) => ids.has(m.id) && !seen.has(m.id) && seen.add(m.id))
      .slice(0, 3)
      // ליתר ביטחון: בלי אותיות בערבית או בכתב אחר שהמודל פולט לפעמים בטעות
      .map((m) => ({ id: m.id, reason: String(m.reason).replace(/[\u0600-\u06FF]+/g, "").slice(0, 260) }))
      // אם החוויה באזור אחר והמשפט לא אמר את זה – מוסיפים
      .map((m) => {
        const place = places.get(m.id);
        return place ? { ...m, reason: withRegionNote(m.reason, place, region, text) } : m;
      });
    return Response.json({
      understood: out.understood !== false || matches.length > 0,
      distress: out.distress === true,
      matches,
    });
  } catch (e) {
    console.error("search: gemini failed", e);
    return fail("failed", 502, codeOf(e));
  }
}
