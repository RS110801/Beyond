// שאלות לשבירת קרח: 5 שאלות פתיחה לפי פרטי החוויה בלבד (בלי שום מידע על המשתתפים)
import { SAFETY, codeOf, askGemini, fail, takeQuota, userClient } from "@/lib/ai-server";

export const maxDuration = 60;

const SCHEMA = {
  type: "OBJECT",
  properties: { questions: { type: "ARRAY", items: { type: "STRING" } } },
  required: ["questions"],
};

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const id = typeof body?.experienceId === "string" ? body.experienceId : "";
  if (!id) return fail("bad");
  const sb = userClient(req);
  if (!sb) return fail("login", 401);

  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return fail("login", 401);
  const { data: me } = await sb.from("profiles").select("id").eq("user_id", auth.user.id).maybeSingle();
  const { data: e } = await sb
    .from("experiences")
    .select("host_id, title, tagline, description, category, moods, group_type, place:places (name, city)")
    .eq("id", id)
    .maybeSingle();
  if (!me || !e) return fail("bad", 404);
  if (e.host_id !== me.id) return fail("host", 403);

  const denied = await takeQuota(sb, "icebreakers");
  if (denied) return denied;

  const { host_id: _host, ...details } = e;
  try {
    const out = await askGemini<{ questions: string[] }>(
      [
        "You help a volunteer host open a small group meeting on BEYOND, a community of wounded IDF veterans.",
        SAFETY,
        "Write exactly 5 light, friendly ice-breaker questions in Hebrew for the start of this experience.",
        "Base them on the experience details: the activity, the place, the mood.",
        "Everyone should be able to answer easily and may choose to pass. Max 15 words each.",
        "Never ask about the army, combat, injuries, health, trauma, family status or anything personal and painful.",
        "Address the group in Hebrew plural (אתם), never with slash forms. Write simple, natural and correct Hebrew.",
      ].join("\n"),
      `Experience details:\n${JSON.stringify({ ...details, description: String(details.description ?? "").slice(0, 600) })}`,
      SCHEMA,
    );
    const questions = (out.questions ?? []).map((q) => String(q).trim()).filter(Boolean).slice(0, 5);
    if (questions.length === 0) return fail("failed", 502);
    return Response.json({ questions });
  } catch (err) {
    console.error("icebreakers: gemini failed", err);
    return fail("failed", 502, codeOf(err));
  }
}
