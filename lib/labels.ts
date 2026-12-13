import {
  Accessibility,
  Armchair,
  Bath,
  Camera,
  Car,
  Coffee,
  Feather,
  Footprints,
  HeartHandshake,
  MessageCircle,
  Mountain,
  Music,
  Sparkles,
  Trophy,
  Umbrella,
  UtensilsCrossed,
  VolumeX,
  type LucideIcon,
} from "lucide-react";
import type { Category, Mood, NeedId } from "./types";

export const MOODS: Record<
  Mood,
  { label: string; short: string; description: string; icon: LucideIcon; image: string }
> = {
  live: {
    label: "לצאת לחיות",
    short: "לצאת לחיות",
    description: "אוויר, נוף, קצת אדרנלין. בא לי לעשות משהו.",
    icon: Sparkles,
    image: "https://images.unsplash.com/photo-1511988617509-a57c8a288659",
  },
  understand: {
    label: "מישהו שמבין",
    short: "מישהו שמבין",
    description: "להיות עם אנשים שעברו משהו דומה. בלי להסביר.",
    icon: HeartHandshake,
    image: "https://images.unsplash.com/photo-1491438590914-bc09fcaaf77a",
  },
  talk: {
    label: "רק לדבר",
    short: "רק לדבר",
    description: "קפה, שיחה טובה, ואולי צחוק אחד או שניים.",
    icon: MessageCircle,
    image: "https://images.unsplash.com/photo-1543269865-cbf427effbad",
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

export const NEEDS: Record<NeedId, { label: string; icon: LucideIcon }> = {
  wheelchair: { label: "נגיש לכיסא גלגלים", icon: Accessibility },
  quiet: { label: "מקום שקט", icon: Feather },
  no_loud: { label: "בלי רעשים חזקים", icon: VolumeX },
  seating: { label: "יש איפה לשבת", icon: Armchair },
  parking: { label: "חניה קרובה", icon: Car },
  toilet: { label: "שירותים נגישים", icon: Bath },
  shade: { label: "צל ומחסה", icon: Umbrella },
  short_walk: { label: "מעט הליכה", icon: Footprints },
};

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
