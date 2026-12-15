// משתתפים לדוגמה. בשלב 3 הם יגיעו מטבלאות profiles ו-participants ב-Supabase.
import type { Experience, PublicPerson } from "./types";

export const members: PublicPerson[] = [
  { id: "m1", name: "תמר", gender: "f", region: "center", verified: true, since: "2025", interests: ["photo", "coffee", "art"], storyVisibility: "similar", story: "פוסט־טראומה אחרי ה-7 באוקטובר. אני כאן כדי לחזור לצאת.", hostedCount: 0, joinedCount: 8, allergies: ["גלוטן / צליאק"], allergyNamed: true },
  { id: "m2", name: "אבי", gender: "m", region: "south", verified: true, since: "2025", interests: ["sport", "stars", "nature"], storyVisibility: "everyone", story: "נפצעתי בגב בפעילות מבצעית ב-2022, היום אני בכיסא. ספורט זה החמצן שלי.", hostedCount: 2, joinedCount: 15 },
  { id: "m3", name: "שני", gender: "f", region: "jerusalem", verified: true, since: "2026", interests: ["music", "art", "coffee"], storyVisibility: "none", hostedCount: 0, joinedCount: 3 },
  { id: "m4", name: "יואב", gender: "m", region: "north", verified: false, since: "2026", interests: ["nature", "dogs", "food"], storyVisibility: "similar", story: "יש לי כלב טיפולי בשם בונו. הוא הולך איתי לכל מקום.", hostedCount: 0, joinedCount: 2, allergies: ["אגוזים ובוטנים"], allergyNamed: false },
  { id: "m5", name: "מירב", gender: "f", region: "haifa", verified: true, since: "2025", interests: ["sea", "photo", "nature"], storyVisibility: "none", hostedCount: 1, joinedCount: 11 },
  { id: "m6", name: "עידו", gender: "m", region: "center", verified: true, since: "2025", interests: ["games", "music", "sport"], storyVisibility: "everyone", story: "קטיעה ברגל ימין. אני אוהב לראות את הפרצוף של אנשים כשאני מנצח אותם בפינג־פונג.", hostedCount: 0, joinedCount: 6, allergies: ["ביצים"], allergyNamed: true },
  { id: "m7", name: "רחל", gender: "f", region: "golan", verified: true, since: "2025", interests: ["nature", "food", "volunteering"], storyVisibility: "none", hostedCount: 0, joinedCount: 9 },
  { id: "m8", name: "סהר", gender: "m", region: "eilat", verified: true, since: "2026", interests: ["sea", "sport", "dogs"], storyVisibility: "similar", story: "נפגעתי בשמיעה מפיצוץ בעזה. שמח כשיש כתוביות או שמדברים מולי.", hostedCount: 0, joinedCount: 4, allergies: ["לקטוז / חלב"], allergyNamed: true },
  { id: "m9", name: "נוי", gender: "f", region: "south", verified: true, since: "2025", interests: ["stars", "photo", "coffee"], storyVisibility: "none", hostedCount: 0, joinedCount: 7 },
  { id: "m10", name: "דוד", gender: "m", region: "jerusalem", verified: true, since: "2025", interests: ["music", "games", "food"], storyVisibility: "everyone", story: "שירתתי 20 שנה. היום אני לומד לשבת בשקט, וזה הכי קשה.", hostedCount: 0, joinedCount: 12, allergies: ["אגוזים ובוטנים", "דגים"], allergyNamed: false },
  { id: "m11", name: "ליאת", gender: "f", region: "center", verified: true, since: "2026", interests: ["dogs", "coffee", "art", "nature"], storyVisibility: "similar", story: "פוסט־טראומה מאז המילואים. עם כלב לידי ובית קפה שקט אני מרגישה הכי בטוחה.", hostedCount: 0, joinedCount: 5, allergies: ["תותים"], allergyNamed: false },
  { id: "m12", name: "אמיר", gender: "m", region: "north", verified: false, since: "2026", interests: ["nature", "sport", "photo"], storyVisibility: "none", hostedCount: 0, joinedCount: 1 },
  { id: "m13", name: "אורטל", gender: "f", region: "haifa", verified: true, since: "2025", interests: ["music", "sea", "coffee"], storyVisibility: "none", hostedCount: 0, joinedCount: 6 },
  { id: "m14", name: "ניצן", gender: "m", region: "south", verified: true, since: "2025", interests: ["food", "games", "stars", "dogs"], storyVisibility: "everyone", story: "נפצעתי ברגל במילואים. יש ימים טובים ויש פחות, ופה תמיד מבינים.", hostedCount: 0, joinedCount: 10, allergies: ["שומשום"], allergyNamed: false },
];

/** מי כבר הצטרף לחוויה (דוגמה קבועה לכל חוויה) */
export function participantsFor(e: Experience): PublicPerson[] {
  const seed = [...e.id].reduce((s, c) => s + c.charCodeAt(0), 0);
  const count = Math.min(e.joined, members.length);
  return Array.from({ length: count }, (_, i) => members[(seed + i * 5) % members.length]).filter(
    (p, i, arr) => arr.findIndex((x) => x.id === p.id) === i,
  );
}
