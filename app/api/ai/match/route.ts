// "מישהו שמבין": Gemini משווה בין הסיפור שלי לסיפורים של אחרים ומציע עד 3 אנשים.
// רק למי שהסיפור שלו/ה גלוי ל"מי שעבר משהו דומה" או ל"כולם", ורק אחרי הסכמה מפורשת – משני הצדדים.
// את הסיפורים שולף רק השרת, עם מפתח סודי. הדפדפן מקבל רק את 3 התוצאות (מזהה + משפט הסבר).
// ל-Google נשלחים רק הסיפורים עצמם (בלי שמות) ומגדר דקדוקי. ההתאמה – רק לפי הסיפור, לא לפי תחביבים.
import { SAFETY, adminClient, askGemini, codeOf, fail, takeQuota, userClient } from "@/lib/ai-server";

export const maxDuration = 60;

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

type PoolRow = {
  profile_id: string;
  gender: "m" | "f" | null;
  story: string;
  is_me: boolean;
};

/** ההוראות ל-Gemini */
function matchSystem() {
  return [
    "You help members of BEYOND, a community of wounded IDF veterans, find peers who went through something similar.",
    SAFETY,
    "You get the user's own short story and a list of other members' stories.",
    "Match ONLY by the stories: the kind of injury or coping (for example a leg injury, PTSD, hearing loss,",
    "a long rehabilitation) and how it affects daily life (for example avoiding crowds, preferring small groups,",
    "returning slowly to life). Ignore hobbies and interests completely.",
    "Pick up to 3 members whose coping is most similar to the user's. Skip anyone who shares nothing concrete.",
    "Use only ids from the list. If nobody fits, return an empty list.",
    "",
    "For each pick write ONE Hebrew sentence (max 22 words) that starts with 'גם {name}' and says what kind of",
    "coping they share and how it shows in daily life. Write the literal placeholder {name}; it is replaced later.",
    "Good examples: 'גם {name} מתמודד עם פציעה ברגל, וגם הוא מחפש מקומות בלי עומס',",
    "'גם {name} חוזרת לאט לחיים אחרי פוסט טראומה, ומעדיפה קבוצות קטנות'.",
    "Bad (too general, fits anyone): 'גם {name} עבר דרך מורכבת'.",
    "Use the other member's grammatical gender for every verb and pronoun: m = masculine, f = feminine;",
    "if unknown, write each gendered word as masculine/feminine with a slash (for example מתמודד/ת).",
    "Never mention events, places, dates, army units or medical details beyond the type of coping. Never quote the stories.",
    "Write simple, natural and correct Hebrew, using Hebrew letters only.",
  ].join("\n");
}

export async function POST(req: Request) {
  const sb = userClient(req);
  if (!sb) return fail("login", 401);

  // בדיקות לפני שמשתמשים במכסה: סיפור גלוי, הסכמה, אימות
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return fail("login", 401);
  const { data: me } = await sb
    .from("profiles")
    .select("id, story_visibility, verification")
    .eq("user_id", auth.user.id)
    .maybeSingle();
  if (!me) return fail("login", 401);
  if (me.verification !== "verified") return fail("verify", 403);
  const [{ data: story }, { data: priv }] = await Promise.all([
    sb.from("profile_stories").select("story").eq("profile_id", me.id).maybeSingle(),
    sb.from("profile_private").select("ai_consent_at").eq("profile_id", me.id).maybeSingle(),
  ]);
  if (me.story_visibility === "none" || !story?.story?.trim()) return fail("story");
  if (!priv?.ai_consent_at) return fail("consent");

  // S0 = חסר מפתח השרת הסודי ב-Vercel
  const admin = adminClient();
  if (!admin) return fail("failed", 500, "S0");

  const denied = await takeQuota(sb, "match");
  if (denied) return denied;

  const { data: pool, error } = await admin.rpc("match_pool_for", { me: me.id });
  if (error) {
    console.error("match: pool failed", error.message);
    return fail("failed", 500, `P${error.code ?? ""}`);
  }
  const rows = (pool ?? []) as PoolRow[];
  const mine = rows.find((r) => r.is_me);
  const others = rows.filter((r) => !r.is_me);
  console.log("match: pool", { rows: rows.length, mine: !!mine, others: others.length });
  // E1 = השרת לא מצא את הסיפור שלי ברשימה (מפתח, הרשאה או התנאים בפונקציה)
  // E2 = אין עוד אנשים שאפשר להשוות אליהם
  if (!mine) return Response.json({ matches: [], empty: `E1-${rows.length}` });
  if (others.length === 0) return Response.json({ matches: [], empty: "E2" });

  // כינויים קצרים במקום מזהים, ובלי שמות
  const list = others.map((r, i) => ({ id: `p${i + 1}`, gender: r.gender ?? "unknown", story: r.story }));

  try {
    const out = await askGemini<{ matches: { id: string; reason: string }[] }>(
      matchSystem(),
      `<user_text>${mine.story}</user_text>\n\nOther members:\n${JSON.stringify(list)}`,
      SCHEMA,
    );
    const seen = new Set<string>();
    const picked = (out.matches ?? [])
      .flatMap((m) => {
        const r = others[Number(String(m.id).replace(/^p/, "")) - 1];
        if (!r || seen.has(r.profile_id)) return [];
        seen.add(r.profile_id);
        return [{ id: r.profile_id, reason: String(m.reason) }];
      })
      .slice(0, 3);
    console.log("match: ai", { returned: out.matches?.length ?? 0, picked: picked.length, pool: others.length });
    // E3 = ה-AI לא בחר אף אחד (המספרים: כמה החזיר / כמה אנשים היו ברשימה)
    if (picked.length === 0) {
      return Response.json({ matches: [], empty: `E3-${out.matches?.length ?? 0}/${others.length}` });
    }

    // השם מוכנס רק כאן, בשרת – הוא לא נשלח ל-Google
    const { data: names } = await sb
      .from("profiles")
      .select("id, name")
      .in(
        "id",
        picked.map((p) => p.id),
      );
    const first = new Map((names ?? []).map((n) => [n.id as string, String(n.name).split(" ")[0]]));
    const matches = picked.map((p) => {
      const name = first.get(p.id) ?? "";
      let reason = p.reason.replace(/[\u0600-\u06FF]+/g, "").replace(/\{name\}/g, name).trim();
      if (name && !reason.includes(name)) reason = `${name}: ${reason}`;
      return { id: p.id, reason: reason.slice(0, 220) };
    });
    return Response.json({ matches });
  } catch (e) {
    console.error("match: gemini failed", e);
    return fail("failed", 502, codeOf(e));
  }
}
