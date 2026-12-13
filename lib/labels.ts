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
import type { Category, Experience, Level, Mood, NeedId, Place, PlaceNeedId, Region } from "./types";

export const MOODS: Record<
  Mood,
  { label: string; short: string; description: string; icon: LucideIcon; image: string }
> = {
  live: {
    label: "לצאת לחיות",
    short: "לצאת לחיות",
    description: "אוויר, נוף, קצת אדרנלין. בא לי לעשות משהו.",
    icon: Sparkles,
    image: "https://images.unsplash.com/photo-1787926534838-0934c2a04e11",
  },
  understand: {
    label: "מישהו שמבין",
    short: "מישהו שמבין",
    description: "להיות עם אנשים שעברו משהו דומה. בלי להסביר.",
    icon: HeartHandshake,
    image: "https://images.unsplash.com/photo-1781552100479-3477d78d6e82",
  },
  talk: {
    label: "רק לדבר",
    short: "רק לדבר",
    description: "קפה, שיחה טובה, ואולי צחוק אחד או שניים.",
    icon: MessageCircle,
    image: "https://images.unsplash.com/photo-1569937715499-e7b9f4c8d847",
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
  galilee: "הגליל",
  golan: "הגולן",
  haifa: "חיפה והסביבה",
  telaviv: "תל אביב",
  jerusalem: "ירושלים",
  negev: "באר שבע והנגב",
  eilat: "אילת",
};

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
