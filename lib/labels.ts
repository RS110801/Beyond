import {
  Accessibility,
  Armchair,
  Bath,
  Bus,
  Camera,
  Captions,
  Car,
  Coffee,
  Dog,
  DoorOpen,
  Eye,
  Lock,
  Feather,
  Footprints,
  HeartHandshake,
  MessageCircle,
  Mountain,
  Music,
  Sparkles,
  Trophy,
  Umbrella,
  Users,
  UtensilsCrossed,
  VolumeX,
  ZapOff,
  type LucideIcon,
} from "lucide-react";
import type {
  Category,
  Experience,
  Interest,
  Level,
  Mood,
  NeedId,
  Place,
  PlaceNeedId,
  Region,
  StoryVisibility,
} from "./types";

export const MOODS: Record<
  Mood,
  { label: string; short: string; description: string; icon: LucideIcon; image: string; imageAlt: string }
> = {
  live: {
    label: "לצאת לחיות",
    short: "לצאת לחיות",
    description: "אוויר, נוף, קצת אדרנלין. בא לי לעשות משהו.",
    icon: Sparkles,
    image: "/images/wheelchair-basketball.jpg",
    imageAlt: "משחק כדורסל בכיסאות גלגלים באולם",
  },
  understand: {
    label: "מישהו שמבין",
    short: "מישהו שמבין",
    description: "להיות עם אנשים שעברו משהו דומה. בלי להסביר.",
    icon: HeartHandshake,
    image: "/images/dog-park-meetup.jpg",
    imageAlt: "אנשים וכלבים נפגשים בגינת כלבים",
  },
  talk: {
    label: "רק לדבר",
    short: "רק לדבר",
    description: "קפה, שיחה טובה, ואולי צחוק אחד או שניים.",
    icon: MessageCircle,
    image: "/images/jaffa-cafe-bamba.jpg",
    imageAlt: "שולחן בבית קפה ביפו עם קפה, רוגלך ובמבה",
  },
};

export const CATEGORIES: Record<Category, { label: string; icon: LucideIcon }> = {
  nature: { label: "טבע וטיולים", icon: Mountain },
  photo: { label: "צילום", icon: Camera },
  music: { label: "הופעות ומוזיקה", icon: Music },
  sport: { label: "ספורט ותנועה", icon: Trophy },
  food: { label: "אוכל ומדורות", icon: UtensilsCrossed },
  talk: { label: "קפה ושיחות", icon: Coffee },
};

export const REGIONS: Record<Region, string> = {
  north: "הצפון והגליל",
  golan: "הגולן",
  haifa: "חיפה והסביבה",
  center: "המרכז ותל אביב",
  jerusalem: "ירושלים",
  south: "הדרום",
  eilat: "אילת",
};

/** "מה אני אוהב/ת" – כל תחום עם צבע משלו */
export const INTERESTS: Record<Interest, { label: string; cls: string }> = {
  nature: { label: "טבע וטיולים", cls: "bg-terracotta-100 text-terracotta-700" },
  photo: { label: "צילום", cls: "bg-sunset-100 text-terracotta-700" },
  sport: { label: "ספורט", cls: "bg-terracotta-600 text-white" },
  music: { label: "מוזיקה", cls: "bg-sunset-300 text-ink-900" },
  food: { label: "אוכל", cls: "bg-sand-200 text-ink-900" },
  dogs: { label: "כלבים", cls: "bg-terracotta-100 text-terracotta-700" },
  games: { label: "משחקים", cls: "bg-sunset-100 text-terracotta-700" },
  sea: { label: "ים", cls: "bg-terracotta-50 text-terracotta-700" },
  coffee: { label: "בתי קפה", cls: "bg-sand-200 text-ink-900" },
  stars: { label: "כוכבים ולילה", cls: "bg-ink-900 text-white" },
  art: { label: "אמנות ויצירה", cls: "bg-sunset-300 text-ink-900" },
  volunteering: { label: "התנדבות", cls: "bg-terracotta-600 text-white" },
};
export const INTEREST_IDS = Object.keys(INTERESTS) as Interest[];

/** "הסיפור שלי" – שלוש האפשרויות, עם הסבר מרגיע */
export const STORY_OPTIONS: Record<
  StoryVisibility,
  { title: string; desc: string; who: string; icon: LucideIcon }
> = {
  none: {
    title: "אף אחד",
    desc: "זה נשאר רק אצלך. בפרופיל לא יופיע כלום על זה, ואף אחד לא ישאל.",
    who: "אף אחד לא רואה את הסיפור שלך",
    icon: Lock,
  },
  similar: {
    title: "מי שעבר משהו דומה",
    desc: "רק מי שגם עבר משהו דומה יוכל לקרוא. אנשים שמבינים, בלי שתצטרך/י להסביר.",
    who: "רק מי שעבר משהו דומה רואה את הסיפור שלך",
    icon: Users,
  },
  everyone: {
    title: "כולם",
    desc: "את/ה רוצה לשתף. כל מי שנכנס לפרופיל שלך יוכל לקרוא. אפשר לשנות מתי שרוצים.",
    who: "כל מי שנכנס לפרופיל רואה את הסיפור שלך",
    icon: Eye,
  },
};

/**
 * האם הצופה רואה את הסיפור של מישהו.
 * "עבר משהו דומה" = הצופה עצמו בחר לשתף את הסיפור שלו (לא "אף אחד").
 */
export function storyVisibleTo(owner: StoryVisibility, viewer: StoryVisibility) {
  if (owner === "everyone") return true;
  if (owner === "similar") return viewer !== "none";
  return false;
}

/** "מה עוזר לי". hint = ההסבר שמופיע כשעוברים עם העכבר */
export const NEEDS: Record<NeedId, { label: string; hint: string; icon: LucideIcon }> = {
  wheelchair: { label: "נגיש לכיסא גלגלים", hint: "שבילים, כניסות ומעברים שמתאימים לכיסא גלגלים", icon: Accessibility },
  parking: { label: "חניה קרובה", hint: "חניית נכים או חניה במרחק קצר מהמפגש", icon: Car },
  toilet: { label: "שירותים נגישים", hint: "שירותים מותאמים במקום או ממש קרוב", icon: Bath },
  seating: { label: "יש איפה לשבת", hint: "ספסלים או כיסאות לאורך כל החוויה", icon: Armchair },
  shade: { label: "צל ומחסה", hint: "יש איפה להסתתר משמש או מרוח", icon: Umbrella },
  short_walk: { label: "מעט הליכה", hint: "מרחקי הליכה קצרים, בלי עליות קשות", icon: Footprints },
  quiet: { label: "מקום שקט", hint: "סביבה רגועה, בלי המולה", icon: Feather },
  no_loud: { label: "בלי רעשים חזקים", hint: "בלי מוזיקה רועשת או רמקולים", icon: VolumeX },
  no_sudden: { label: "בלי רעשים פתאומיים", hint: "בלי זיקוקים, פיצוצים או רעשים מפתיעים", icon: ZapOff },
  not_crowded: { label: "לא צפוף", hint: "מקום מרווח, בלי דוחק של אנשים", icon: Users },
  service_dog: { label: "כלב שירות/טיפולי מתקבל בברכה", hint: "אפשר להגיע עם כלב שירות או כלב טיפולי", icon: Dog },
  leave_anytime: { label: "אפשר לצאת באמצע", hint: "אפשר ללכת מתי שרוצים, בלי להסביר לאף אחד", icon: DoorOpen },
  captions: { label: "כתוביות או שפת סימנים", hint: "יש כתוביות, מתורגמן/ית לשפת סימנים או הסבר כתוב", icon: Captions },
  transport: { label: "הסעה", hint: "יש הסעה מאורגנת לחוויה וחזרה", icon: Bus },
};

export const PLACE_NEED_IDS: PlaceNeedId[] = [
  "wheelchair",
  "parking",
  "toilet",
  "seating",
  "shade",
  "short_walk",
  "quiet",
  "no_loud",
  "no_sudden",
  "not_crowded",
  "service_dog",
];

/** האם החוויה עונה על צורך מסוים (לפי המקום או לפי מה שהמארח מציע) */
export function meetsNeed(e: Experience, place: Place, n: NeedId) {
  if (n === "leave_anytime" || n === "captions" || n === "transport") return e.offers.includes(n);
  return place.features[n] === "yes";
}

export const LEVELS: Record<Level, string> = { low: "נמוכה", medium: "בינונית", high: "גבוהה" };

export const NEED_IDS = Object.keys(NEEDS) as NeedId[];

/** תאריך בעברית, למשל: "יום שישי, 18 בדצמבר" */
export function formatDate(date: string, style: "long" | "short" = "long") {
  const d = new Date(`${date}T12:00:00+02:00`);
  return d.toLocaleDateString("he-IL", {
    weekday: style === "long" ? "long" : "short",
    day: "numeric",
    month: style === "long" ? "long" : "short",
    timeZone: "Asia/Jerusalem",
  });
}

export function spotsLeftText(left: number) {
  if (left <= 0) return "הקבוצה מלאה";
  if (left === 1) return "נשאר מקום אחד!";
  if (left <= 3) return `נשארו ${left} מקומות`;
  return `${left} מקומות פנויים`;
}
