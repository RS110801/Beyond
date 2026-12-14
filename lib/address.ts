// "איך לפנות אלייך?" – הופך טקסט בצורה הכפולה (את/ה, אוהב/ת) ללשון נקבה או זכר.
import type { Address } from "./types";

export const ADDRESS_OPTIONS: { id: Address; label: string; example: string }[] = [
  { id: "f", label: "את", example: "\"את מוזמנת\"" },
  { id: "m", label: "אתה", example: "\"אתה מוזמן\"" },
  { id: "x", label: "לא משנה לי", example: "\"את/ה מוזמן/ת\"" },
];

// אותיות סופיות שהופכות לרגילות כשמוסיפים סיומת: ברוך → ברוכה
const FINAL: Record<string, string> = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" };

// מילים שלא עובדות לפי הכלל הרגיל: [נקבה, זכר]
const SPECIAL: Record<string, [string, string]> = {
  "את/ה": ["את", "אתה"],
  "אחד/ת": ["אחת", "אחד"],
};

// מילים בלי לוכסן שנכתבות אחרת בנקבה ובזכר
const WORDS: Record<string, [string, string]> = {
  עליך: ["עלייך", "עליך"],
  אלייך: ["אלייך", "אליך"],
};

const HEB = "֐-׿";
const SLASH = new RegExp(`([${HEB}]+)/([${HEB}]{1,2})(?![${HEB}])`, "g");
const WORD = new RegExp(`(^|[^${HEB}])(${Object.keys(WORDS).join("|")})(?![${HEB}])`, "g");

/** מחזיר את הטקסט בלשון שהמשתמש/ת בחר/ה. "x" (או בלי בחירה) – משאיר כמו שהוא */
export function addr(text: string, a?: Address): string {
  if (!a || a === "x") return text;
  const fem = a === "f";
  return text
    .replace(SLASH, (all, base: string, suf: string) => {
      // גם עם אות בהתחלה: "שאת/ה" → "שאת" / "שאתה"
      const key = Object.keys(SPECIAL).find((k) => all.endsWith(k));
      if (key) return all.slice(0, all.length - key.length) + SPECIAL[key][fem ? 0 : 1];
      if (suf.length === 2 && suf !== "ית") return all; // בן/בת וכדומה – לא נוגעים
      if (!fem) return base;
      const last = base.slice(-1);
      return base.slice(0, -1) + (FINAL[last] ?? last) + suf;
    })
    .replace(WORD, (_all, pre: string, w: string) => pre + (fem ? WORDS[w][0] : WORDS[w][1]));
}
