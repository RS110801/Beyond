// משתתפים לדוגמה. בשלב 3 הם יגיעו מטבלאות profiles ו-participants ב-Supabase.
import type { Experience, PublicPerson } from "./types";

export const members: PublicPerson[] = [
  { id: "m1", name: "תמר", region: "center", verified: true, since: "2025", interests: ["photo", "coffee", "art"], storyVisibility: "similar", story: "פוסט־טראומה אחרי ה-7 באוקטובר. אני כאן כדי לחזור לצאת.", hostedCount: 0, joinedCount: 8 },
  { id: "m2", name: "אבי", region: "south", verified: true, since: "2025", interests: ["sport", "stars", "nature"], storyVisibility: "everyone", story: "נפצעתי בגב בפעילות מבצעית ב-2022, היום אני בכיסא. ספורט זה החמצן שלי.", hostedCount: 2, joinedCount: 15 },
  { id: "m3", name: "שני", region: "jerusalem", verified: true, since: "2026", interests: ["music", "art", "coffee"], storyVisibility: "none", hostedCount: 0, joinedCount: 3 },
  { id: "m4", name: "יואב", region: "north", verified: false, since: "2026", interests: ["nature", "dogs", "food"], storyVisibility: "similar", story: "יש לי כלב טיפולי בשם בונו. הוא הולך איתי לכל מקום.", hostedCount: 0, joinedCount: 2 },
  { id: "m5", name: "מירב", region: "haifa", verified: true, since: "2025", interests: ["sea", "photo", "nature"], storyVisibility: "none", hostedCount: 1, joinedCount: 11 },
  { id: "m6", name: "עידו", region: "center", verified: true, since: "2025", interests: ["games", "music", "sport"], storyVisibility: "everyone", story: "קטיעה ברגל ימין. אני אוהב לראות את הפרצוף של אנשים כשאני מנצח אותם בפינג־פונג.", hostedCount: 0, joinedCount: 6 },
  { id: "m7", name: "רחל", region: "golan", verified: true, since: "2025", interests: ["nature", "food", "volunteering"], storyVisibility: "none", hostedCount: 0, joinedCount: 9 },
  { id: "m8", name: "סהר", region: "eilat", verified: true, since: "2026", interests: ["sea", "sport", "dogs"], storyVisibility: "similar", story: "נפגעתי בשמיעה מפיצוץ בעזה. שמח כשיש כתוביות או שמדברים מולי.", hostedCount: 0, joinedCount: 4 },
  { id: "m9", name: "נוי", region: "south", verified: true, since: "2025", interests: ["stars", "photo", "coffee"], storyVisibility: "none", hostedCount: 0, joinedCount: 7 },
  { id: "m10", name: "דוד", region: "jerusalem", verified: true, since: "2025", interests: ["music", "games", "food"], storyVisibility: "everyone", story: "שירתתי 20 שנה. היום אני לומד לשבת בשקט, וזה הכי קשה.", hostedCount: 0, joinedCount: 12 },
  { id: "m11", name: "ליאת", region: "center", verified: true, since: "2026", interests: ["dogs", "coffee", "art", "nature"], storyVisibility: "similar", story: "פוסט־טראומה מאז המילואים. עם כלב לידי ובית קפה שקט אני מרגישה הכי בטוחה.", hostedCount: 0, joinedCount: 5 },
  { id: "m12", name: "אמיר", region: "north", verified: false, since: "2026", interests: ["nature", "sport", "photo"], storyVisibility: "none", hostedCount: 0, joinedCount: 1 },
  { id: "m13", name: "אורטל", region: "haifa", verified: true, since: "2025", interests: ["music", "sea", "coffee"], storyVisibility: "none", hostedCount: 0, joinedCount: 6 },
  { id: "m14", name: "ניצן", region: "south", verified: true, since: "2025", interests: ["food", "games", "stars", "dogs"], storyVisibility: "everyone", story: "נפצעתי ברגל במילואים. יש ימים טובים ויש פחות, ופה תמיד מבינים.", hostedCount: 0, joinedCount: 10 },
];

/** מי כבר הצטרף לחוויה (דוגמה קבועה לכל חוויה) */
export function participantsFor(e: Experience): PublicPerson[] {
  const seed = [...e.id].reduce((s, c) => s + c.charCodeAt(0), 0);
  const count = Math.min(e.joined, members.length);
  return Array.from({ length: count }, (_, i) => members[(seed + i * 5) % members.length]).filter(
    (p, i, arr) => arr.findIndex((x) => x.id === p.id) === i,
  );
}
