// "ספרו מה בא לכם": Gemini בוחר עד 3 חוויות שמתאימות למה שכתבו.
// נשלחים ל-Google רק הטקסט שנכתב בשדה ופרטי החוויות שפורסמו. בלי שום מידע אישי.
import { SAFETY, addressRule, askGemini, fail, israelToday, takeQuota, userClient } from "@/lib/ai-server";

export const maxDuration = 30;

const SCHEMA = {
  type: "OBJECT",
  properties: {
    matches: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { id: { type: "STRING" }, reason: { type: "STRING" } },
        required: ["id", "reason"],
      },
    },
  },
  required: ["matches"],
};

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
    return fail("failed", 500);
  }
  if (data.length === 0) return Response.json({ matches: [] });

  // רשימה קצרה ונקייה – רק פרטי החוויה
  const list = data.map((e) => ({
    ...e,
    description: String(e.description ?? "").slice(0, 400),
  }));

  try {
    const out = await askGemini<{ matches: { id: string; reason: string }[] }>(
      [
        "You recommend group experiences on BEYOND, an Israeli site.",
        SAFETY,
        "Pick up to 3 experiences from the JSON list that best fit what the user asked for, best match first.",
        "Use only ids from the list. If nothing fits reasonably, or the text is not a request for an experience, return an empty list.",
        "Write simple, natural and correct Hebrew.",
        "For each pick write ONE short, warm Hebrew sentence (max 18 words) explaining why it fits the request,",
        "based only on the experience details. " + addressRule(body?.address),
        "Categories: nature, photo, music, sport, food, talk. Moods: live = adventure/doing, understand = being with people who went through something similar, talk = relaxed conversation.",
        "Place features use yes/partial/no for accessibility needs.",
      ].join("\n"),
      `<user_text>${text}</user_text>\n\nExperiences:\n${JSON.stringify(list)}`,
      SCHEMA,
    );
    const ids = new Set(list.map((e) => e.id as string));
    const seen = new Set<string>();
    const matches = (out.matches ?? [])
      .filter((m) => ids.has(m.id) && !seen.has(m.id) && seen.add(m.id))
      .slice(0, 3)
      .map((m) => ({ id: m.id, reason: String(m.reason).slice(0, 200) }));
    return Response.json({ matches });
  } catch (e) {
    console.error("search: gemini failed", e);
    return fail("failed", 502);
  }
}
