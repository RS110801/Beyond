// "ספרו מה בא לכם": Gemini בוחר עד 3 חוויות שמתאימות למה שכתבו.
// נשלחים ל-Google רק הטקסט שנכתב בשדה ופרטי החוויות שפורסמו. בלי שום מידע אישי.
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

/** ההוראות ל-Gemini (בקובץ route מותר לייצא רק POST וכדומה, לכן לא מיוצא) */
function searchSystem(address: unknown) {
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

  // רשימה קצרה ונקייה – רק פרטי החוויה
  const list = data.map((e) => ({
    ...e,
    description: String(e.description ?? "").slice(0, 400),
  }));

  try {
    const out = await askGemini<{
      understood: boolean;
      distress: boolean;
      matches: { id: string; reason: string }[];
    }>(searchSystem(body?.address), `<user_text>${text}</user_text>\n\nExperiences:\n${JSON.stringify(list)}`, SCHEMA);
    const ids = new Set(list.map((e) => e.id as string));
    const seen = new Set<string>();
    const matches = (out.matches ?? [])
      .filter((m) => ids.has(m.id) && !seen.has(m.id) && seen.add(m.id))
      .slice(0, 3)
      // ליתר ביטחון: בלי אותיות בערבית או בכתב אחר שהמודל פולט לפעמים בטעות
      .map((m) => ({ id: m.id, reason: String(m.reason).replace(/[\u0600-\u06FF]+/g, "").slice(0, 260) }));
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
