// שאלות לשבירת קרח: 5 שאלות פתיחה לפי פרטי החוויה בלבד (בלי שום מידע על המשתתפים)
import { SAFETY, codeOf, askGemini, fail, takeQuota, userClient } from "@/lib/ai-server";

export const maxDuration = 60;

// מילים שלא יופיעו בשאלות: אלכוהול (חלק מהמשתתפים לוקחים תרופות), צבא, פציעה ועבר
const BANNED = new Set([
  "אלכוהול", "יין", "יינות", "בירה", "בירות", "משקה", "משקאות", "לשתות", "שותים", "כוסית", "לחיים", "וויסקי", "ויסקי",
  "קוקטייל", "קוקטיילים", "בר", "צבא", "צבאי", "צבאית", "שירות", "שירתם", "מילואים", "יחידה", "פציעה", "פציעות",
  "פצוע", "פצועים", "שיקום", "טראומה", "בעבר", "ילדות", "זיכרון", "זכרון", "זיכרונות", "זוכרים",
]);
/** האם יש בשאלה מילה אסורה, גם עם אותיות שימוש בתחילתה (ו, ה, ב, ל, מ, ש, כ) */
function banned(q: string) {
  return q
    .split(/[^\u0590-\u05FF]+/)
    .filter(Boolean)
    .some((w) => {
      for (let i = 0; i <= 2 && i < w.length; i++) {
        if (i > 0 && !"והבלמשכ".includes(w[i - 1])) break;
        if (BANNED.has(w.slice(i))) return true;
      }
      return false;
    });
}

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
    const ask = () => askGemini<{ questions: string[] }>(
      [
        "You help a volunteer host open a small group meeting on BEYOND, a community of wounded IDF veterans.",
        SAFETY,
        "Write exactly 7 light, friendly ice-breaker questions in Hebrew for the start of this experience.",
        "Most questions must be general and easy, the kind that works in any small group, about everyday life now:",
        "for example 'מה הדבר הקטן שעשה לכם את השבוע?', 'מה אתם הכי אוהבים לאכול בבוקר?', 'איזו תוכנית טובה יש לכם לסוף השבוע?'.",
        "At most ONE question may relate to the kind of activity (for example music, cooking, photography). Never ask about the place itself or the view.",
        "No philosophical or abstract questions (for example 'איזה צבע בטבע מרגיע אתכם?', 'מה השקט אומר לכם?'),",
        "no questions about feelings or what calms you. Concrete, light and fun.",
        "Everyone should be able to answer in one sentence and may choose to pass. Max 12 words each.",
        "The last few days are fine, but never ask about the more distant past (no memories, childhood, 'how was it before'),",
        "the army or military service, combat, injuries, health, medication, trauma or family status.",
        "Never mention alcohol, wine, beer or drinking toasts, even if the experience includes wine: some participants take",
        "medication or cope with PTSD. Nothing personal or painful.",
        "Address the group in Hebrew plural (אתם), never with slash forms. Write simple, natural and correct Hebrew.",
      ].join("\n"),
      `Experience details:\n${JSON.stringify({ ...details, description: String(details.description ?? "").slice(0, 600) })}`,
      SCHEMA,
    );
    const clean = (out: { questions?: string[] }) =>
      (out.questions ?? []).map((q) => String(q).trim()).filter((q) => q && !banned(q));
    let questions = clean(await ask());
    // אם נפסלו יותר מדי שאלות – מבקשים שוב פעם אחת ומשלימים
    if (questions.length < 5) {
      const more = clean(await ask().catch(() => ({ questions: [] })));
      questions = Array.from(new Set([...questions, ...more]));
    }
    questions = questions.slice(0, 5);
    if (questions.length === 0) return fail("failed", 502);
    return Response.json({ questions });
  } catch (err) {
    console.error("icebreakers: gemini failed", err);
    return fail("failed", 502, codeOf(err));
  }
}
