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
        properties: {
          id: { type: "STRING" },
          shared: { type: "ARRAY", items: { type: "STRING" } },
          reason: {
            type: "STRING",
            description: "ONE Hebrew sentence that starts with 'גם {name}' and names the shared points",
          },
        },
        required: ["id", "shared", "reason"],
        propertyOrdering: ["id", "shared", "reason"],
      },
    },
  },
  required: ["matches"],
};

// לפיצ'ר הזה בלבד: המודל שכתב את המשפטים הכי מדויקים בבדיקה (חינמי, כ-6 שניות).
// gemini-3.5-flash כתב טוב באותה מידה אבל לקח כ-40 שניות – איטי מדי לאתר.
// אם הוא עמוס או איטי – חוזרים לרשימה הרגילה (gemini-3.5-flash-lite וכו')
const PREFER = ["gemini-3.1-flash-lite"];

// משפטים שנכונים לכל פצוע/ה, ולכן לא אומרים כלום
const GENERIC =
  /עבר[הו]? פציעה|חוו[הת]?ה? פציעה|ימים טובים|ממשיכ[הים]* ביום|דרך מורכבת|תקופה קשה|מתמודד(?:ת|ים|ות)?(?:\/ת)?/;

type PoolRow = {
  profile_id: string;
  gender: "m" | "f" | null;
  story: string;
  is_me: boolean;
};

/** כשהמגדר ידוע, מתקנים צורות עם לוכסן שה-AI כתב בטעות: נפצע/ה → נפצע או נפצעה, הוא/היא → הוא או היא */
function fixSlashes(text: string, gender: PoolRow["gender"]) {
  if (!gender) return text;
  return text.replace(/([\u0590-\u05FF]+)\/([\u0590-\u05FF]+)/g, (_, a: string, b: string) => {
    const suffix = b.length <= 2;
    if (gender === "m") return a;
    // חווה/ית, רואה/ה – בנקבה זו אותה מילה
    if (suffix && a.endsWith("ה")) return a;
    return suffix ? a + b : b;
  });
}

/** ההוראות ל-Gemini */
function matchSystem() {
  return [
    "You help members of BEYOND, a community of wounded IDF veterans, find peers who went through something similar.",
    SAFETY,
    "You get the user's own short story and a list of other members' stories.",
    "Every member is a wounded veteran, so being injured, rehabilitation, coping, army or reserve service and 'good and bad days'",
    "are NOT shared points: they are true for everyone.",
    "",
    "Step 1: for each member, list the SPECIFIC points that appear in BOTH stories (the user's and theirs). Only three kinds count:",
    "(a) the kind or body area of the injury, for example leg, knee, back, hand, hearing, eyes, head, PTSD;",
    "(b) a daily difficulty, for example crowds, noise, sudden sounds, fatigue, long walks, stairs, pain, sleep;",
    "(c) what they are returning to, for example hiking, photography, music, the sea, sport, cooking, dogs.",
    "A point counts only if both stories clearly mention it (similar wording is fine: crowded = full of people).",
    "Write each point as 2-4 Hebrew words, for example: פציעה ברגל, קושי במקומות עמוסים, רגישות לרעש, חזרה לטיולים, צילום.",
    "Step 2: return the 3 members with the MOST shared points, most points first. Put the points in 'shared'.",
    "Always return 3 members when the list has 3 or more, even if some share only one point. Use only ids from the list (like p3).",
    "",
    "Step 3: for each pick write ONE Hebrew sentence (max 22 words) that starts with 'גם {name}' and names at least one,",
    "preferably two, of the shared points in plain words. Write the literal placeholder {name}; it is replaced later.",
    "Forbidden, because they fit any wounded veteran: 'עבר פציעה', 'חווה פציעה', 'מתמודד', 'ימים טובים ופחות',",
    "'ממשיך ביום יום', 'דרך מורכבת', 'תקופה קשה'. Never use the word מתמודד in any form.",
    "Good: 'גם {name} נפצע ברגל, וגם הוא לומד לטייל שוב בקצב שלו'.",
    "Good: 'גם {name} נמנעת ממקומות עמוסים ורועשים, ומוצאת שקט דרך המצלמה'.",
    "Bad: 'גם {name} חווה פציעה פיזית'. Bad: 'גם {name} עבר פציעה ומתמודד עם ימים טובים יותר ופחות'.",
    "Use the other member's grammatical gender for every verb and pronoun: m = masculine, f = feminine;",
    "only if the gender is unknown, write each gendered word as masculine/feminine with a slash (for example נפצע/ה).",
    "A shared point must really appear in both stories: check each one again before listing it.",
    "Never mention events, places, dates, army units, diagnoses or medical details. Never quote the stories.",
    "Write about the other member only, never in the user's voice (no כמוני, אני, שלי).",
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

  const prompt = `<user_text>${mine.story}</user_text>\n\nOther members:\n${JSON.stringify(list)}`;

  type Pick = { id: string; gender: PoolRow["gender"]; shared: string[]; reason: string };
  /** מתרגם את התשובה של ה-AI לאנשים מהרשימה. סובלני לפורמט: p3, 3, "P3" */
  const toPicks = (out: unknown) => {
    const arr = Array.isArray((out as { matches?: unknown })?.matches)
      ? ((out as { matches: unknown[] }).matches as { id?: unknown; shared?: unknown; reason?: unknown }[])
      : null;
    if (!arr) return { arr: null, picks: [] as Pick[] };
    const seen = new Set<string>();
    const picks = arr.flatMap((m): Pick[] => {
      const n = Number(String(m?.id ?? "").replace(/[^0-9]/g, ""));
      const row = others[n - 1];
      if (!row || seen.has(row.profile_id)) return [];
      seen.add(row.profile_id);
      const shared = (Array.isArray(m.shared) ? m.shared : [])
        .filter((s): s is string => typeof s === "string")
        .map((s) => s.replace(/[\u0600-\u06FF]+/g, "").trim())
        .filter((s) => s && !GENERIC.test(s))
        .slice(0, 4);
      return [{ id: row.profile_id, gender: row.gender, shared, reason: typeof m.reason === "string" ? m.reason : "" }];
    });
    return { arr, picks };
  };
  // הדירוג: קודם מי שיש לו/ה הכי הרבה נקודות ספציפיות משותפות. מי שאין לו/ה נקודה משותפת – בסוף
  const rank = (picks: Pick[]) => [...picks].sort((x, y) => y.shared.length - x.shared.length).slice(0, 3);
  const want = Math.min(3, others.length);

  try {
    const out = await askGemini<unknown>(matchSystem(), prompt, SCHEMA, { prefer: PREFER, preferTimeoutMs: 20_000 });
    let { arr, picks: picked } = toPicks(out);
    // אם ה-AI בחר פחות מ-3 – מבקשים פעם נוספת, בניסוח ברור יותר, ומשלימים מהתשובה השנייה
    if (picked.length < want) {
      console.warn("match: short answer, asking again", picked.length, JSON.stringify(out)?.slice(0, 300));
      const already = picked.map((p) => `p${others.findIndex((r) => r.profile_id === p.id) + 1}`);
      const again = await askGemini<unknown>(
        matchSystem() +
          `\nYou MUST return exactly ${want} different members from the list (the closest ones), never fewer.` +
          (already.length ? ` Do not return ${already.join(", ")}; they were already chosen.` : ""),
        prompt,
        SCHEMA,
        { prefer: PREFER, preferTimeoutMs: 15_000 },
      ).catch((e) => {
        console.warn("match: second ask failed", e);
        return null;
      });
      const more = toPicks(again);
      arr = arr ?? more.arr;
      const seen = new Set(picked.map((p) => p.id));
      picked = [...picked, ...more.picks.filter((p) => !seen.has(p.id))];
    }
    picked = rank(picked);
    console.log("match: ai", { returned: arr?.length ?? -1, picked: picked.length, pool: others.length });
    // E3 = ה-AI לא בחר אף אחד. כמה החזיר / כמה היו ברשימה, ולמה:
    // none = רשימה ריקה גם בניסיון השני, parse = תשובה בלי רשימה, ids = מזהים שלא קיימים
    if (picked.length === 0) {
      const why = !arr ? "parse" : arr.length === 0 ? "none" : "ids";
      return Response.json({ matches: [], empty: `E3-${arr?.length ?? 0}/${others.length}-${why}` });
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
    /** ניקוי ותיקון אוטומטי: בלי אותיות זרות, עם השם, מגדר נכון */
    const tidy = (p: Pick, name: string, text: string) =>
      fixSlashes(
        text
          .replace(/[\u0600-\u06FF]+/g, "")
          .replace(/\{\s*name\s*\}|\{שם\}|\[name\]/gi, name)
          .replace(/^גם (הוא|היא|הם)(?= )/, `גם ${name}`)
          .trim(),
        p.gender,
      );
    /** המשפט מזכיר לפחות מילה אחת מהנקודות המשותפות (למשל "ברגל", "עמוסים") */
    const mentions = (p: Pick, text: string) =>
      p.shared.some((s) =>
        s
          .split(/\s+/)
          .filter((w) => w.length >= 3)
          .some((w) => text.includes(w) || text.includes(w.replace(/^[הבלו]/, ""))),
      );
    /** משפט שצריך לנסח מחדש: ריק, באנגלית, או כללי מדי ("עבר פציעה", "מתמודד"...) */
    const isBad = (p: Pick, text: string) => !text || /[a-z]/i.test(text) || GENERIC.test(text);

    const draft = picked.map((p) => {
      const name = first.get(p.id) ?? "";
      return { p, name, text: tidy(p, name, p.reason) };
    });

    // ניסוח מחדש של משפטים בעייתיים, בבקשה קצרה אחת – לפני שנכנס הגיבוי
    const bad = draft.filter((d) => isBad(d.p, d.text) && d.p.shared.length > 0);
    if (bad.length) {
      console.warn("match: rewriting", bad.length, bad.map((d) => d.text));
      const fixed = await askGemini<{ items?: { i?: unknown; reason?: unknown }[] }>(
        [
          "Rewrite each item as ONE natural, warm Hebrew sentence (max 20 words) that starts with 'גם {name}'",
          "and names the shared points in plain words, like: 'גם {name} נפצע ברגל, וגם הוא לומד לטייל שוב בקצב שלו'.",
          "Write the literal placeholder {name}. Use the gender: m = masculine, f = feminine, unknown = masculine/feminine with a slash.",
          "Never use: עבר פציעה, חווה פציעה, מתמודד (any form), ימים טובים, ממשיך ביום יום, דרך מורכבת, תקופה קשה.",
          "No lists, no colons, no English. Never mention events, places, dates or diagnoses.",
        ].join("\n"),
        JSON.stringify(bad.map((d, i) => ({ i, gender: d.p.gender ?? "unknown", shared: d.p.shared }))),
        {
          type: "OBJECT",
          properties: {
            items: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: { i: { type: "INTEGER" }, reason: { type: "STRING" } },
                required: ["i", "reason"],
              },
            },
          },
          required: ["items"],
        },
        { prefer: PREFER, preferTimeoutMs: 12_000 },
      ).catch((e) => {
        console.warn("match: rewrite failed", e);
        return null;
      });
      for (const it of fixed?.items ?? []) {
        const d = bad[Number(it.i)];
        if (!d || typeof it.reason !== "string") continue;
        const text = tidy(d.p, d.name, it.reason);
        if (!isBad(d.p, text)) d.text = text;
      }
    }

    const matches = draft.map(({ p, name, text }) => {
      let reason = text;
      // הגיבוי – רק כשאין ברירה: המשפט עדיין בעייתי ולא מזכיר שום נקודה משותפת
      if (isBad(p, reason) && !(reason && !/[a-z]/i.test(reason) && mentions(p, reason))) {
        const pts = p.shared;
        const list = pts.length > 1 ? `${pts.slice(0, -1).join(", ")} ו${pts[pts.length - 1]}` : pts[0];
        const wrote = p.gender === "f" ? "כתבה" : p.gender === "m" ? "כתב" : "כתב/כתבה";
        reason = list ? `גם אצל ${name}: ${list}.` : `גם ${name} ${wrote} סיפור שדומה לשלך.`;
      } else if (name && !reason.includes(name)) reason = `${name}: ${reason}`;
      return { id: p.id, reason: reason.slice(0, 220) };
    });
    return Response.json({ matches });
  } catch (e) {
    console.error("match: gemini failed", e);
    return fail("failed", 502, codeOf(e));
  }
}
