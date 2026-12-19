"use client";

// הפרופיל שלי.
// מי שמחובר/ת: הפרופיל נשמר ב-Supabase (טבלאות profiles, profile_private, profile_stories),
// ועותק שלו נשמר בדפדפן כדי שהאתר ייטען מהר.
// מי שלא מחובר/ת: רואה את רוני, הפרופיל לדוגמה, ושינויים נשמרים רק בדפדפן.
import { useCallback, useEffect, useState } from "react";
import { EMPTY_PREFS } from "./prefs";
import { supabase } from "./supabase";
import type { GroupType, Interest, Mood, MyProfile, NeedId, Region, StoryVisibility } from "./types";

const KEY = "beyond-my-profile-v1";

export const DEFAULT_PROFILE: MyProfile = {
  name: "רוני",
  address: "m", // רוני – פרופיל לדוגמה, זכר
  region: "center",
  interests: ["nature", "photo", "dogs", "coffee"],
  needs: ["quiet", "parking", "leave_anytime", "no_sudden"],
  moods: ["understand", "talk"],
  storyVisibility: "similar",
  story: "נפצעתי במילואים ב-2024. היום אני בעיקר מחפש אנשים לצאת איתם, בלי להסביר יותר מדי.",
  plusOne: { name: "דנה", relation: "אחותי" },
  since: "נובמבר 2026",
  verification: "verified",
  prefs: { ...EMPTY_PREFS, groups: ["any"], allergies: ["דגים"] },
};

/** פרופיל ריק למי שנרשם/ה עכשיו */
export function newProfile(name: string): MyProfile {
  return {
    name: name || "חבר/ה חדש/ה",
    address: "x",
    region: "center",
    interests: [],
    needs: [],
    moods: [],
    storyVisibility: "none",
    story: "",
    plusOne: null,
    since: new Intl.DateTimeFormat("he-IL", { month: "long", year: "numeric" }).format(new Date()),
    verification: "none",
    prefs: EMPTY_PREFS,
    fresh: true,
  };
}

/** חוויות שכבר השתתפתי בהן / אירחתי (דוגמה) */
export const MY_PAST = [
  { title: "שקיעה על שפת המכתש", place: "מצפה רמון", date: "2026-11-21" },
  { title: "מפגש כלבים ובעלים", place: "פארק הירקון", date: "2026-11-28" },
  { title: "קפה ושיחה בטיילת לואי", place: "חיפה", date: "2026-12-05" },
  { title: "יוגה עדינה על הכנרת", place: "טבריה", date: "2026-12-07" },
  { title: "ערב ג'אם פתוח", place: "חיפה", date: "2026-12-12" },
];
export const MY_HOSTED = [{ title: "סיור צילום בטלפון בנמל יפו", place: "יפו", date: "2026-12-10", guests: 6 }];
export const MY_UPCOMING_IDS = ["stars-ramon", "jaffa-cafe"];

export function readProfile(): MyProfile {
  if (typeof window === "undefined") return DEFAULT_PROFILE;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_PROFILE;
    const stored = JSON.parse(raw);
    // פרופילים ששמרנו לפני שהיה אימות: verified=true/false → verification
    if (!stored.verification && typeof stored.verified === "boolean") {
      stored.verification = stored.verified ? "verified" : "none";
    }
    delete stored.verified;
    // פרופיל מלפני הבחירה המרובה: mood אחד → רשימה
    if (!Array.isArray(stored.moods)) stored.moods = stored.mood ? [stored.mood] : DEFAULT_PROFILE.moods;
    delete stored.mood;
    // פרופיל ששמור מלפני שהיו העדפות – מתחיל בלי העדפות (חוץ מרוני לדוגמה)
    if (!stored.prefs && stored.name !== DEFAULT_PROFILE.name) stored.prefs = EMPTY_PREFS;
    // רוני (הפרופיל לדוגמה) נשמר פעם בלי מגדר – מעדכנים לזכר
    if (stored.name === "רוני" && typeof stored.story === "string" && stored.story.includes("מחפש/ת")) {
      stored.story = stored.story.replace("מחפש/ת", "מחפש");
      if (!stored.address || stored.address === "x") stored.address = "m";
    }
    return { ...DEFAULT_PROFILE, ...stored };
  } catch {
    return DEFAULT_PROFILE;
  }
}

/** שומר בדפדפן בלבד, ומעדכן את כל האתר */
function saveLocal(p: MyProfile) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // אם הדפדפן חוסם שמירה, פשוט ממשיכים
  }
  window.dispatchEvent(new Event("beyond-profile"));
}

/** מוחק את העותק שבדפדפן (ביציאה מהחשבון) */
export function clearLocalProfile() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // אין מה למחוק
  }
  window.dispatchEvent(new Event("beyond-profile"));
}

/**
 * שומר את הפרופיל. מי שמחובר/ת – גם ב-Supabase.
 * מחזיר false אם השמירה בשרת נכשלה.
 */
export async function saveProfile(p: MyProfile): Promise<boolean> {
  localVersion++;
  saveLocal(p);
  return pushRemote(p);
}

// ------------------------------------------------------------ Supabase

const sinceText = (iso: string) =>
  new Intl.DateTimeFormat("he-IL", { month: "long", year: "numeric" }).format(new Date(iso));

/** מזהה המשתמש/ת המחובר/ת, או null */
async function currentUserId() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

/** טוען את הפרופיל מ-Supabase. null = לא מחובר/ת או שאין פרופיל */
async function fetchRemote(): Promise<MyProfile | null> {
  const uid = await currentUserId();
  if (!supabase || !uid) return null;
  const { data: pr, error } = await supabase.from("profiles").select("*").eq("user_id", uid).maybeSingle();
  if (error || !pr) return null;
  const [{ data: priv }, { data: st }] = await Promise.all([
    supabase.from("profile_private").select("*").eq("profile_id", pr.id).maybeSingle(),
    supabase.from("profile_stories").select("story").eq("profile_id", pr.id).maybeSingle(),
  ]);
  return {
    name: pr.name,
    address: pr.address,
    region: pr.region as Region,
    photo: pr.photo_url ?? undefined,
    interests: (pr.interests ?? []) as Interest[],
    needs: (priv?.needs ?? []) as NeedId[],
    // moods (רשימה) – ואם עוד לא הורץ ה-SQL החדש, mood הישן
    moods: (Array.isArray(pr.moods) && pr.moods.length ? pr.moods : pr.mood ? [pr.mood] : []) as Mood[],
    storyVisibility: pr.story_visibility as StoryVisibility,
    story: st?.story ?? "",
    plusOne: priv?.plus_one_name
      ? { name: priv.plus_one_name, relation: priv.plus_one_relation ?? "" }
      : null,
    since: sinceText(pr.created_at),
    verification: pr.verification,
    prefs: {
      shabbat: !!priv?.pref_shabbat,
      kosher: !!priv?.pref_kosher,
      vegetarian: !!priv?.pref_vegetarian,
      groups: (priv?.pref_groups ?? []) as (GroupType | "any")[],
      allergies: priv?.allergies ?? [],
      shareAllergyName: !!priv?.share_allergy_name,
      noAllergies: !!priv?.no_allergies,
      noLimits: !!priv?.no_limits,
    },
    // משתמש/ת אמיתי/ת: אין היסטוריה לדוגמה
    fresh: true,
  };
}

/** שומר את הפרופיל ב-Supabase. מי שלא מחובר/ת – אין מה לשמור, וזה בסדר */
async function pushRemote(p: MyProfile): Promise<boolean> {
  const uid = await currentUserId();
  if (!supabase || !uid) return true;
  const fields = {
    name: p.name.trim().slice(0, 60) || "חבר/ה חדש/ה",
    address: p.address ?? "x",
    region: p.region,
    photo_url: p.photo ?? null,
    interests: p.interests,
    // העמודה הישנה (אחד) נשארת מעודכנת לראשון ברשימה
    mood: p.moods[0] ?? "live",
    moods: p.moods,
    story_visibility: p.storyVisibility,
  };
  const save = (f: Partial<typeof fields>) =>
    supabase!.from("profiles").update(f).eq("user_id", uid).select("id").single();
  let { data: pr, error } = await save(fields);
  // אם עוד לא הורץ moods.sql – שומרים בלי העמודה החדשה, כדי שהפרופיל לא ייכשל
  if (error && /moods/.test(error.message ?? "")) {
    const { moods: _skip, ...rest } = fields;
    ({ data: pr, error } = await save(rest));
  }
  if (error || !pr) {
    console.error("profile save failed", error);
    return false;
  }
  const prefs = p.prefs ?? EMPTY_PREFS;
  const [a, b] = await Promise.all([
    supabase.from("profile_private").upsert({
      profile_id: pr.id,
      needs: p.needs,
      pref_shabbat: prefs.shabbat,
      pref_kosher: prefs.kosher,
      pref_vegetarian: prefs.vegetarian,
      pref_groups: prefs.groups,
      allergies: prefs.allergies,
      share_allergy_name: prefs.shareAllergyName,
      no_allergies: !!prefs.noAllergies && prefs.allergies.length === 0,
      no_limits: !!prefs.noLimits && !prefs.shabbat && !prefs.kosher && !prefs.vegetarian,
      plus_one_name: p.plusOne?.name.trim() || null,
      plus_one_relation: p.plusOne?.relation.trim() || null,
      updated_at: new Date().toISOString(),
    }),
    supabase.from("profile_stories").upsert({ profile_id: pr.id, story: p.story.slice(0, 300) }),
  ]);
  if (a.error || b.error) {
    console.error("profile save failed", a.error ?? b.error);
    return false;
  }
  return true;
}

// טוענים מהשרת פעם אחת בכל טעינת דף, ושוב אחרי התחברות.
// אם בינתיים שמרו שינוי, לא דורסים אותו בגרסה ישנה מהשרת.
let localVersion = 0;
let syncing: Promise<void> | null = null;
export function syncFromServer(force = false) {
  if (syncing && !force) return syncing;
  const startedAt = localVersion;
  syncing = fetchRemote()
    .then((remote) => {
      if (remote && startedAt === localVersion) saveLocal(remote);
    })
    .catch(() => {
      // אין חיבור – ממשיכים עם העותק שבדפדפן
    });
  return syncing;
}

if (typeof window !== "undefined" && supabase) {
  supabase.auth.onAuthStateChange((event) => {
    // setTimeout: לא קוראים ל-Supabase מתוך ההאזנה עצמה
    if (event === "SIGNED_IN") setTimeout(() => syncFromServer(true), 0);
  });
}

/** הפרופיל שלי, מתעדכן בכל מקום באתר כשנשמר */
export function useMyProfile() {
  const [profile, setProfile] = useState<MyProfile>(DEFAULT_PROFILE);
  useEffect(() => {
    const load = () => setProfile(readProfile());
    load();
    syncFromServer();
    window.addEventListener("beyond-profile", load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener("beyond-profile", load);
      window.removeEventListener("storage", load);
    };
  }, []);
  const save = useCallback((p: MyProfile) => {
    setProfile(p);
    return saveProfile(p);
  }, []);
  return [profile, save] as const;
}

/** מקטין תמונה שהעלו ל-256 פיקסלים, כדי שתישמר קטנה */
export function resizePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const size = 256;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d")!;
      const s = Math.min(img.width, img.height);
      ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = reject;
    img.src = url;
  });
}
