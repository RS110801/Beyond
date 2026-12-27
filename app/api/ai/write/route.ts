// "עזרו לי לכתוב": משפר טיוטה של תיאור חוויה, או כותב הצעה מהשם, מסוג הפעילות ומהמקום.
// נשלחים ל-Google רק פרטי החוויה שבטופס.
import { SAFETY, codeOf, askGemini, fail, takeQuota, userClient } from "@/lib/ai-server";

export const maxDuration = 60;

const SCHEMA = {
  type: "OBJECT",
  properties: { text: { type: "STRING" } },
  required: ["text"],
};

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const strs = (v: unknown, n: number) => (Array.isArray(v) ? v.slice(0, n).map((x) => str(x, 60)).filter(Boolean) : []);

/** פרטים מהטופס: נגישות המקום, שעה, גודל קבוצה, אוכל, שבת, פלוס אחד. רק מה שמולא באמת */
function facts(v: unknown) {
  const f = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const size = Number(f.groupSize);
  return {
    accessibleAtPlace: strs(f.accessible, 10),
    startTime: str(f.start, 5),
    groupSize: Number.isFinite(size) && size > 0 ? Math.min(Math.round(size), 30) : undefined,
    group: str(f.group, 40),
    food: strs(f.food, 8),
    shabbat: str(f.shabbat, 10),
    plusOneWelcome: f.plusOne === true,
    nearPublicTransit: f.nearTransit === true,
  };
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const title = str(body?.title, 80);
  const draft = str(body?.draft, 1500);
  if (title.length < 3 && draft.length < 10) return fail("bad");

  const sb = userClient(req);
  if (!sb) return fail("login", 401);
  const denied = await takeQuota(sb, "write");
  if (denied) return denied;

  const details = {
    title,
    category: str(body?.category, 20),
    moods: Array.isArray(body?.moods) ? body.moods.slice(0, 3).map((m: unknown) => str(m, 20)) : [],
    place: str(body?.place, 120),
    ...facts(body?.facts),
  };

  try {
    const out = await askGemini<{ text: string }>(
      [
        "You help a volunteer host write the description of a small group experience on BEYOND, a community of wounded IDF veterans.",
        SAFETY,
        draft
          ? "Improve the host's draft: clearer, warmer and more inviting, keeping every fact and the host's voice. Do not add facts that are not in the draft or the details."
          : "Write a short description from the details only. Do not invent specific facts like food, equipment, distances or a schedule.",
        "Use the concrete details you were given: the place and what is accessible there, the start time, the group size,",
        "the food (if the list is empty, simply don't mention food), Shabbat, and the plus-one.",
        // גודל הקבוצה מהטופס – במפורש, כדי שלא ייכתב מספר אחר
        details.groupSize
          ? `The host chose a group of exactly ${details.groupSize} participants. If you mention the group size, write exactly ${details.groupSize} (in words or digits) and never any other number, even if the draft says otherwise. You may also leave the number out.`
          : "No group size was given: do not mention a number of participants.",
        "If plusOneWelcome is true, say that it is possible to come with a פלוס אחד (a friend or family member). If false, don't mention it.",
        "Say what the pace is (calm, with breaks, no rush) and what to expect, step by step, as far as the details allow.",
        "Exactly 3 or 4 short sentences, max 550 characters. Plain text, no emojis, no titles, no lists.",
        "Warm and simple, like a friend explaining. No advertising cliches such as חוויה נעימה ומשוחררת, חוויה בלתי נשכחת,",
        "אווירה קסומה, הזדמנות מושלמת, בואו ליהנות. No exclamation marks.",
        "Speak to the future participants in Hebrew plural (אתם), never with slash forms like את/ה.",
        "Never mention prices or costs. Write simple, natural and correct Hebrew.",
        "Categories: nature, photo, music, sport, food, talk. Moods: live = adventure/doing, understand = with people who went through something similar, talk = relaxed conversation.",
      ].join("\n"),
      `Experience details:\n${JSON.stringify(details)}${draft ? `\n\nHost's draft:\n<user_text>${draft}</user_text>` : ""}`,
      SCHEMA,
    );
    const text = String(out.text ?? "").trim().slice(0, 900);
    if (!text) return fail("failed", 502);
    return Response.json({ text });
  } catch (e) {
    console.error("write: gemini failed", e);
    return fail("failed", 502, codeOf(e));
  }
}
