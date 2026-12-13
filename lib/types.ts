// כאן מוגדר "המבנה" של כל סוג מידע באתר.
// בשלב 3 אותם מבנים יהפכו לטבלאות ב-Supabase.

/** "מה בא לך היום?" */
export type Mood = "live" | "understand" | "talk";

/** סוג הפעילות */
export type Category = "nature" | "photo" | "music" | "sport" | "food" | "talk";

/** אזור בארץ */
export type Region = "galilee" | "golan" | "haifa" | "telaviv" | "jerusalem" | "negev" | "eilat";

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
}

/** מארחים (בשלב 3 – חלק מטבלת profiles) */
export interface Host {
  id: string;
  name: string;
  avatar: string;
  verified: boolean;
  since: string;
  hostedCount: number;
  bio: string;
  story?: string; // מופיע רק אם המארח בחר "כולם" ב"הסיפור שלי"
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
  price: number; // 0 = חינם
  image: string;
  imageAlt: string;
  gallery: { src: string; alt: string }[];
  description: string;
  included: string[];
  bring: string[];
  meetingPoint: string;
  offers: ExperienceNeedId[];
  expect: WhatToExpect;
}
