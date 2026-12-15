"use client";

// הפרופיל שלי. עד שנחבר את Supabase (שלב 3) הוא נשמר רק בדפדפן הזה (localStorage).
import { useCallback, useEffect, useState } from "react";
import { EMPTY_PREFS } from "./prefs";
import type { MyProfile } from "./types";

const KEY = "beyond-my-profile-v1";

export const DEFAULT_PROFILE: MyProfile = {
  name: "רוני",
  address: "m", // רוני – פרופיל לדוגמה, זכר
  region: "center",
  interests: ["nature", "photo", "dogs", "coffee"],
  needs: ["quiet", "parking", "leave_anytime", "no_sudden"],
  mood: "understand",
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
    mood: "live",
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

export function saveProfile(p: MyProfile) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // אם הדפדפן חוסם שמירה, פשוט ממשיכים
  }
  window.dispatchEvent(new Event("beyond-profile"));
}

/** הפרופיל שלי, מתעדכן בכל מקום באתר כשנשמר */
export function useMyProfile() {
  const [profile, setProfile] = useState<MyProfile>(DEFAULT_PROFILE);
  useEffect(() => {
    const load = () => setProfile(readProfile());
    load();
    window.addEventListener("beyond-profile", load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener("beyond-profile", load);
      window.removeEventListener("storage", load);
    };
  }, []);
  const save = useCallback((p: MyProfile) => {
    setProfile(p);
    saveProfile(p);
  }, []);
  return [profile, save] as const;
}

/** מקטין תמונה שהעלו ל-256 פיקסלים, כדי שתישמר בדפדפן */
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
