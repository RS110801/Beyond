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
  };

  try {
    const out = await askGemini<{ text: string }>(
      [
        "You help a volunteer host write the description of a small group experience on BEYOND, a community of wounded IDF veterans.",
        SAFETY,
        draft
          ? "Improve the host's draft: clearer, warmer and more inviting, keeping every fact and the host's voice. Do not add facts that are not in the draft or the details."
          : "Write a short description from the details only. Do not invent specific facts like times, food, equipment or distances.",
        "3 to 5 short sentences, max 550 characters. Plain text, no emojis, no titles, no lists.",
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
