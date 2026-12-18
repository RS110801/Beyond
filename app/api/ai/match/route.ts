// "מישהו שמבין": Gemini משווה בין הסיפור שלי לסיפורים של אחרים ומציע עד 3 אנשים.
// רק למי שהסיפור שלו/ה גלוי ל"מי שעבר משהו דומה" או ל"כולם", ורק אחרי הסכמה מפורשת – משני הצדדים.
// ל-Google נשלחים רק הסיפורים עצמם (בלי שמות), ומגדר דקדוקי כדי לכתוב עברית נכונה.
import { SAFETY, codeOf, addressRule, askGemini, fail, takeQuota, userClient } from "@/lib/ai-server";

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
  name: string;
  gender: "m" | "f" | null;
  region: string;
  photo_url: string | null;
  story: string;
  is_me: boolean;
};

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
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

  const denied = await takeQuota(sb, "match");
  if (denied) return denied;

  const { data: pool, error } = await sb.rpc("match_pool");
  if (error) {
    console.error("match: pool failed", error.message);
    return fail("failed", 500, `P${error.code ?? ""}`);
  }
  const rows = (pool ?? []) as PoolRow[];
  const mine = rows.find((r) => r.is_me);
  const others = rows.filter((r) => !r.is_me);
  if (!mine || others.length === 0) return Response.json({ matches: [] });

  // כינויים קצרים במקום מזהים, ובלי שמות
  const list = others.map((r, i) => ({ id: `p${i + 1}`, gender: r.gender ?? "unknown", story: r.story }));

  try {
    const out = await askGemini<{ matches: { id: string; reason: string }[] }>(
      [
        "You help members of BEYOND, a community of wounded IDF veterans, find peers who would understand them.",
        SAFETY,
        "You get the user's own short story and a list of other members' stories.",
        "Pick up to 3 members whose stories suggest they would understand the user best:",
        "similar life situation, similar kind of injury or recovery path, similar interests or what they are looking for.",
        "Use only ids from the list. If nobody fits, return an empty list.",
        "For each pick write ONE short, warm Hebrew sentence (max 20 words) about what they have in common.",
        "Keep it general and gentle: no painful details, no diagnoses, never quote the stories.",
        addressRule(body?.address),
        "Refer to the other member by their grammatical gender (m = masculine, f = feminine); if unknown, use phrasing without gendered verbs.",
        "Write simple, natural and correct Hebrew.",
      ].join("\n"),
      `<user_text>${mine.story}</user_text>\n\nOther members:\n${JSON.stringify(list)}`,
      SCHEMA,
    );
    const seen = new Set<string>();
    const matches = (out.matches ?? [])
      .flatMap((m) => {
        const i = Number(String(m.id).replace(/^p/, "")) - 1;
        const r = others[i];
        if (!r || seen.has(r.profile_id)) return [];
        seen.add(r.profile_id);
        return [
          {
            id: r.profile_id,
            name: r.name,
            gender: r.gender,
            region: r.region,
            photo: r.photo_url,
            reason: String(m.reason).slice(0, 200),
          },
        ];
      })
      .slice(0, 3);
    return Response.json({ matches });
  } catch (e) {
    console.error("match: gemini failed", e);
    return fail("failed", 502, codeOf(e));
  }
}
