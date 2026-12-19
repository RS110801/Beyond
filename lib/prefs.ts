// "עוד העדפות": שבת, זמן, אוכל, סוג קבוצה, תחבורה ציבורית ואלרגיות.
import type { Experience, FoodTag, GroupType, Prefs } from "./types";

export const FOOD: Record<FoodTag, { label: string; filter: string }> = {
  kosher: { label: "כשר", filter: "כשר" },
  vegetarian: { label: "צמחוני", filter: "צמחוני-טבעוני" },
  gluten_free: { label: "ללא גלוטן", filter: "ללא גלוטן" },
  nut_free: { label: "ללא אגוזים ובוטנים", filter: "ללא אגוזים ובוטנים" },
  sesame_free: { label: "ללא שומשום", filter: "ללא שומשום" },
  lactose_free: { label: "ללא לקטוז", filter: "ללא לקטוז" },
};
export const FOOD_TAGS = Object.keys(FOOD) as FoodTag[];

export const GROUPS: Record<GroupType, { label: string; tag: string }> = {
  women: { label: "קבוצת נשים", tag: "קבוצת נשים" },
  men: { label: "קבוצת גברים", tag: "קבוצת גברים" },
  families: { label: "מתאים למשפחות עם ילדים", tag: "משפחות" },
  mixed: { label: "מעורב", tag: "מעורב" },
};
export const GROUP_TYPES = Object.keys(GROUPS) as GroupType[];

/** מתי */
export type WhenId = "no_shabbat" | "midweek" | "weekend" | "morning" | "noon" | "evening";
export const WHEN: Record<WhenId, string> = {
  no_shabbat: "לא בשבת",
  midweek: "אמצע שבוע",
  weekend: "סוף שבוע",
  morning: "בוקר",
  noon: "צהריים",
  evening: "ערב",
};
export const WHEN_IDS = Object.keys(WHEN) as WhenId[];

/** אלרגיות מוכנות, ואיזה סינון אוכל מתאים לכל אחת */
export const ALLERGY_PRESETS: { label: string; food?: FoodTag }[] = [
  { label: "גלוטן / צליאק", food: "gluten_free" },
  { label: "אגוזים ובוטנים", food: "nut_free" },
  { label: "שומשום", food: "sesame_free" },
  { label: "לקטוז / חלב", food: "lactose_free" },
  { label: "ביצים" },
  { label: "דגים" },
];

export const EMPTY_PREFS: Prefs = {
  shabbat: false,
  kosher: false,
  vegetarian: false,
  groups: [],
  allergies: [],
  shareAllergyName: false,
};

const weekday = (e: Experience) => new Date(`${e.date}T12:00:00+02:00`).getUTCDay(); // 0 = ראשון

/** בדיקה לכל אפשרות של "מתי" */
export function matchesWhen(e: Experience, w: WhenId) {
  const day = weekday(e);
  const h = Number(e.start.slice(0, 2));
  switch (w) {
    case "no_shabbat":
      return !e.shabbat;
    case "midweek":
      return day >= 0 && day <= 4;
    case "weekend":
      return day === 5 || day === 6;
    case "morning":
      return h < 12;
    case "noon":
      return h >= 12 && h < 16;
    case "evening":
      return h >= 16;
  }
}

/** האם החוויה עונה על כל מה שנבחר. בתוך "יום" ובתוך "שעה" – מספיק אחד מהם */
export function matchesMore(
  e: Experience,
  f: { when: WhenId[]; food: FoodTag[]; groups: GroupType[]; transit: boolean },
) {
  const days = f.when.filter((w) => w === "midweek" || w === "weekend");
  const hours = f.when.filter((w) => w === "morning" || w === "noon" || w === "evening");
  if (f.when.includes("no_shabbat") && e.shabbat) return false;
  if (days.length && !days.some((w) => matchesWhen(e, w))) return false;
  if (hours.length && !hours.some((w) => matchesWhen(e, w))) return false;
  // חוויה בלי אוכל מתאימה לכל העדפת אוכל
  if (f.food.length && e.food && !f.food.every((t) => e.food!.includes(t))) return false;
  // "מעורב" = לא רק נשים ולא רק גברים, ולכן כולל גם חוויות למשפחות
  if (f.groups.length && !f.groups.includes(e.group) && !(e.group === "families" && f.groups.includes("mixed")))
    return false;
  if (f.transit && !e.nearTransit) return false;
  return true;
}

/** הסינון שנגזר מההעדפות בפרופיל */
export function filtersFromPrefs(p?: Prefs) {
  const when: WhenId[] = [];
  const food: FoodTag[] = [];
  let groups: GroupType[] = [];
  if (!p) return { when, food, groups };
  if (p.shabbat) when.push("no_shabbat");
  if (p.kosher) food.push("kosher");
  if (p.vegetarian) food.push("vegetarian");
  for (const a of p.allergies) {
    const t = ALLERGY_PRESETS.find((x) => x.label === a)?.food;
    if (t && !food.includes(t)) food.push(t);
  }
  if (p.groups.length && !p.groups.includes("any")) groups = p.groups.filter((g): g is GroupType => g !== "any");
  return { when, food, groups };
}

/** התגיות הקטנות בכרטיס החוויה */
export function experienceTags(e: Pick<Experience, "shabbat" | "group" | "food">) {
  const tags: string[] = [];
  if (!e.shabbat) tags.push("לא בשבת");
  if (e.group !== "mixed") tags.push(GROUPS[e.group].tag);
  // כל סוגי האוכל שסומנו, בסדר קבוע (כשר, צמחוני, ללא גלוטן...)
  for (const t of FOOD_TAGS) if (e.food?.includes(t)) tags.push(FOOD[t].label);
  return tags;
}

/** יום ושעה → האם זה בשבת (לטופס המארח) */
export function isShabbatTime(date: string, start: string) {
  const day = new Date(`${date}T12:00:00+02:00`).getUTCDay();
  return day === 6 || (day === 5 && start >= "14:00");
}
