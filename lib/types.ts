// כאן מוגדר "המבנה" של כל סוג מידע באתר.
// בשלב 3 אותם מבנים יהפכו לטבלאות ב-Supabase.

/** "מה בא לך היום?" */
export type Mood = "live" | "understand" | "talk";

/** סוג הפעילות */
export type Category = "nature" | "photo" | "music" | "sport" | "food" | "talk";

/** "מה עוזר לי" – צרכים שהמשתמש מסמן */
export type NeedId =
  | "wheelchair"
  | "quiet"
  | "no_loud"
  | "seating"
  | "parking"
  | "toilet"
  | "shade"
  | "short_walk";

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
  address: string;
  image: string;
  about: string;
  features: Record<NeedId, FeatureStatus>;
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
  gallery: string[];
  description: string;
  expect: string[];
  bring: string[];
  meetingPoint: string;
}
