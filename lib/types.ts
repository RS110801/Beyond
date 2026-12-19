// כאן מוגדר "המבנה" של כל סוג מידע באתר.
// בשלב 3 אותם מבנים יהפכו לטבלאות ב-Supabase.

/** "מה בא לך היום?" */
export type Mood = "live" | "understand" | "talk";

/** סוג הפעילות */
export type Category = "nature" | "photo" | "music" | "sport" | "food" | "talk";

/** אזור בארץ */
export type Region = "north" | "golan" | "haifa" | "center" | "jerusalem" | "south" | "eilat";

/** "מה אני אוהב/ת" */
export type Interest =
  | "nature"
  | "photo"
  | "sport"
  | "music"
  | "food"
  | "dogs"
  | "games"
  | "sea"
  | "coffee"
  | "stars"
  | "art"
  | "volunteering";

/** אימות כפצוע/ת צה"ל: לא מאומת/ת → בבדיקה (מסמך הועלה) → מאומת/ת. בשלב 3 – טבלת verifications */
export type VerificationStatus = "none" | "pending" | "verified";

/** "איך לפנות אלייך?" – f = את, m = אתה, x = לא משנה (את/ה) */
export type Address = "f" | "m" | "x";

/** מגדר של אדם ספציפי (מארח/משתתף). בשלב 3 יגיע מהבחירה "איך לפנות אלייך" */
export type Gender = "m" | "f";

/** מה אפשר לדעת על האוכל בחוויה */
export type FoodTag = "kosher" | "vegetarian" | "gluten_free" | "nut_free" | "sesame_free" | "lactose_free";

/** מי בקבוצה */
export type GroupType = "women" | "men" | "families" | "mixed";

/** "ההעדפות שלי" – שבת, כשרות, סוג קבוצה ואלרגיות */
export interface Prefs {
  shabbat: boolean;
  kosher: boolean;
  vegetarian: boolean;
  /** "any" = לא משנה לי */
  groups: (GroupType | "any")[];
  /** אלרגיות ורגישויות, גם מוכנות וגם כאלה שהמשתמש/ת כתב/ה */
  allergies: string[];
  /** האם המארח רואה את השם ליד האלרגיה */
  shareAllergyName: boolean;
  /** סימן/ה במפורש "אין לי אלרגיות" (שונה מ"עוד לא מילאתי") */
  noAllergies?: boolean;
  /** סימן/ה במפורש "אין לי הגבלות" (בלי שבת/כשר/צמחוני) */
  noLimits?: boolean;
}

/** "הסיפור שלי" – מי יודע מה קרה לי */
export type StoryVisibility = "none" | "similar" | "everyone";

/** פרופיל כפי שאחרים רואים אותו (מארחים ומשתתפים) */
export interface PublicPerson {
  id: string;
  name: string;
  gender: Gender | null;
  region: Region;
  avatar?: string; // אם אין – עיגול עם האות הראשונה
  verified: boolean;
  since: string;
  interests: Interest[];
  storyVisibility: StoryVisibility;
  story?: string;
  hostedCount: number;
  joinedCount: number;
  /** אלרגיות – רק המארח של חוויה שהאדם הצטרף אליה רואה */
  allergies?: string[];
  /** האם המארח רואה את השם ליד האלרגיה */
  allergyNamed?: boolean;
}

/** "מה עוזר לי" – צרכים שקשורים למקום עצמו */
export type PlaceNeedId =
  | "wheelchair"
  | "parking"
  | "toilet"
  | "seating"
  | "shade"
  | "short_walk"
  | "quiet"
  | "no_loud"
  | "no_sudden"
  | "not_crowded"
  | "service_dog";

/** "מה עוזר לי" – צרכים שקשורים לאופן שבו החוויה מתנהלת */
export type ExperienceNeedId = "leave_anytime" | "captions" | "transport";

export type NeedId = PlaceNeedId | ExperienceNeedId;

/** כן / חלקית / לא */
export type FeatureStatus = "yes" | "partial" | "no";

export interface PlaceReview {
  author: string;
  date: string; // YYYY-MM-DD
  rating: number; // 1-5: כמה המקום באמת נגיש
  text: string;
}

/** טבלת places */
export interface Place {
  id: string;
  name: string;
  city: string;
  region: Region;
  address: string;
  image: string;
  about: string;
  features: Record<PlaceNeedId, FeatureStatus>;
  tips: string; // טיפ מהקהילה
  reviews: PlaceReview[];
  /** מקום חדש שמארח/ת הציע/ה, והצוות עוד לא בדק */
  pending?: boolean;
}

/** מארחים (בשלב 3 – חלק מטבלת profiles) */
export interface Host extends PublicPerson {
  bio: string;
}

/** הפרופיל שלי (בשלב 3 – טבלת profiles) */
export interface MyProfile {
  name: string;
  address?: Address;
  region: Region;
  photo?: string;
  interests: Interest[];
  needs: NeedId[];
  /** "בדרך כלל בא לי" – אפשר כמה. ריק = לא נבחר */
  moods: Mood[];
  storyVisibility: StoryVisibility;
  story: string;
  plusOne: { name: string; relation: string } | null;
  since: string;
  verification: VerificationStatus;
  prefs?: Prefs;
  /** נרשם/ה עכשיו – עוד אין היסטוריית חוויות */
  fresh?: boolean;
}

export type Level = "low" | "medium" | "high";

/** "מה מצפה לך" – כדי שלא יהיו הפתעות */
export interface WhatToExpect {
  schedule: { time: string; text: string }[];
  noise: Level;
  noiseNote: string;
  crowd: Level;
  crowdNote: string;
  quietCorner: string;
}

/** טבלת experiences */
export interface Experience {
  id: string;
  title: string;
  tagline: string;
  category: Category;
  moods: Mood[];
  placeId: string;
  hostId: string;
  date: string; // YYYY-MM-DD
  start: string; // HH:MM
  end: string;
  capacity: number;
  joined: number; // בשלב 3 נספור מטבלת participants
  plusOne: boolean;
  image: string;
  imageAlt: string;
  gallery: { src: string; alt: string }[];
  description: string;
  included: string[];
  bring: string[];
  meetingPoint: string;
  offers: ExperienceNeedId[];
  /** null = עוד לא מילאו (חוויות שנוצרו באתר) */
  expect: WhatToExpect | null;
  /** null = אין אוכל בחוויה (אולי רק קפה/תה) */
  food: FoodTag[] | null;
  group: GroupType;
  /** מתקיימת בשבת (שבת, או שישי אחה"צ) */
  shabbat: boolean;
  nearTransit: boolean;
}
