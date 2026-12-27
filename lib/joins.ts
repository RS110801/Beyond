"use client";

// הצטרפות לחוויות דרך Supabase (טבלת participants)
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import type { Interest, PublicPerson, Region, StoryVisibility } from "./types";

const EVENT = "beyond-joins";

/** מודיע לכל האתר שההצטרפויות השתנו */
function changed() {
  takenCache = null;
  window.dispatchEvent(new Event(EVENT));
}

/** מזהה המשתמש/ת והפרופיל שלו/ה, או null כשלא מחובר/ת */
async function me(): Promise<{ uid: string; profileId: string } | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const uid = data.session?.user.id;
  if (!uid) return null;
  const { data: pr } = await supabase.from("profiles").select("id").eq("user_id", uid).maybeSingle();
  return pr ? { uid, profileId: pr.id } : null;
}

// ------------------------------------------------------------ כמה מקומות תפוסים

let takenCache: Promise<Record<string, number> | null> | null = null;

/** כמה משתתפים בכל החוויות (בלי פלוס אחד – הוא לא תופס מקום) */
function allTaken() {
  if (!supabase) return Promise.resolve(null);
  if (!takenCache) {
    takenCache = Promise.resolve(
      supabase
        .from("experience_stats")
        .select("experience_id, taken")
        .then(({ data, error }) => {
          if (error || !data) return null;
          return Object.fromEntries(data.map((r) => [r.experience_id as string, r.taken as number]));
        }),
    ).catch(() => null);
  }
  return takenCache;
}

/** כמה מקומות תפוסים בחוויה. fallback = המספר מהנתונים לדוגמה, עד שהשרת עונה */
export function useTaken(experienceId: string, fallback: number) {
  const [taken, setTaken] = useState(fallback);
  useEffect(() => {
    let alive = true;
    const load = () =>
      allTaken().then((m) => {
        if (alive && m && m[experienceId] !== undefined) setTaken(m[experienceId]);
      });
    load();
    window.addEventListener(EVENT, load);
    return () => {
      alive = false;
      window.removeEventListener(EVENT, load);
    };
  }, [experienceId]);
  return taken;
}

// ------------------------------------------------------------ מי מגיע

export interface Attendance {
  /** כל המשתתפים, כולל משתתפים לדוגמה בלי פרופיל. בלי פלוס אחד – הוא לא תופס מקום */
  taken: number;
  people: PublicPerson[];
  /** ההצטרפות שלי, אם יש */
  mine: { plusOne: boolean; relation: string } | null;
}

const sinceYear = (iso: string) => String(new Date(iso).getFullYear());

/** מי מגיע לחוויה. null = אין חיבור לשרת */
export async function fetchAttendance(experienceId: string): Promise<Attendance | null> {
  if (!supabase) return null;
  const [who, stats, rows] = await Promise.all([
    me(),
    supabase.from("experience_stats").select("taken").eq("experience_id", experienceId).maybeSingle(),
    supabase
      .from("participants")
      .select(
        "plus_one, plus_one_relation, created_at, profiles (id, user_id, name, gender, region, photo_url, verification, created_at, interests, story_visibility, hosted_count, joined_count)",
      )
      .eq("experience_id", experienceId)
      .order("created_at"),
  ]);
  if (stats.error || rows.error || !rows.data) return null;

  type Row = {
    plus_one: boolean;
    plus_one_relation: string | null;
    profiles: {
      id: string;
      user_id: string | null;
      name: string;
      gender: "m" | "f" | null;
      region: string;
      photo_url: string | null;
      verification: string;
      created_at: string;
      interests: string[];
      story_visibility: string;
      hosted_count: number;
      joined_count: number;
    } | null;
  };
  const list = (rows.data as unknown as Row[]).filter((r) => r.profiles);

  // "הסיפור שלי" – השרת מחזיר רק סיפורים שמותר לי לראות
  const ids = list.map((r) => r.profiles!.id);
  const stories: Record<string, string> = {};
  if (ids.length) {
    const { data } = await supabase.from("profile_stories").select("profile_id, story").in("profile_id", ids);
    for (const s of data ?? []) if (s.story) stories[s.profile_id] = s.story;
  }

  let mine: Attendance["mine"] = null;
  const people: PublicPerson[] = list.map((r) => {
    const p = r.profiles!;
    if (who && p.id === who.profileId) mine = { plusOne: r.plus_one, relation: r.plus_one_relation ?? "" };
    return {
      id: p.id,
      name: p.name.split(" ")[0],
      gender: p.gender,
      region: p.region as Region,
      avatar: p.photo_url ?? undefined,
      verified: p.verification === "verified",
      since: sinceYear(p.created_at),
      interests: (p.interests ?? []) as Interest[],
      storyVisibility: p.story_visibility as StoryVisibility,
      story: stories[p.id],
      hostedCount: p.hosted_count,
      joinedCount: p.joined_count,
    };
  });

  return { taken: stats.data?.taken ?? people.length, people, mine };
}

/** מי מגיע, מתעדכן אחרי הצטרפות או ביטול */
export function useAttendance(experienceId: string) {
  const [data, setData] = useState<Attendance | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () =>
      fetchAttendance(experienceId)
        .then((a) => alive && setData(a))
        .catch(() => {});
    load();
    window.addEventListener(EVENT, load);
    const sub = supabase?.auth.onAuthStateChange(() => setTimeout(load, 0));
    return () => {
      alive = false;
      window.removeEventListener(EVENT, load);
      sub?.data.subscription.unsubscribe();
    };
  }, [experienceId]);
  return data;
}

// ------------------------------------------------------------ להצטרף / לבטל

export type JoinResult = "ok" | "login" | "verify" | "full" | "error";

export async function joinExperience(experienceId: string, plusOne: boolean, relation: string): Promise<JoinResult> {
  if (!supabase) return "error";
  const who = await me();
  if (!who) return "login";
  const { error } = await supabase.from("participants").insert({
    experience_id: experienceId,
    profile_id: who.profileId,
    plus_one: plusOne,
    plus_one_relation: plusOne ? relation : null,
  });
  if (error) {
    if (error.code === "23505") {
      changed(); // כבר בפנים
      return "ok";
    }
    // כלל האבטחה סירב: או שלא מאומת/ת, או שאין מקום / החוויה עברה
    if (error.code === "42501") {
      const { data } = await supabase.from("profiles").select("verification").eq("id", who.profileId).single();
      return data?.verification === "verified" ? "full" : "verify";
    }
    console.error("join failed", error);
    return "error";
  }
  changed();
  return "ok";
}

export async function leaveExperience(experienceId: string): Promise<boolean> {
  if (!supabase) return false;
  const who = await me();
  if (!who) return false;
  const { error } = await supabase
    .from("participants")
    .delete()
    .eq("experience_id", experienceId)
    .eq("profile_id", who.profileId);
  if (error) {
    console.error("leave failed", error);
    return false;
  }
  changed();
  return true;
}

// ------------------------------------------------------------ החוויות שלי

/** החוויות שהצטרפתי אליהן. null = לא מחובר/ת (או אין שרת) */
export function useMyJoinedIds() {
  const [ids, setIds] = useState<string[] | null>(null);
  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    const load = async () => {
      const who = await me();
      if (!who) {
        if (alive) setIds(null);
        return;
      }
      const { data } = await supabase!.from("participants").select("experience_id").eq("profile_id", who.profileId);
      if (alive) setIds((data ?? []).map((r) => r.experience_id as string));
    };
    load();
    window.addEventListener(EVENT, load);
    return () => {
      alive = false;
      window.removeEventListener(EVENT, load);
    };
  }, []);
  return ids;
}

// ------------------------------------------------------------ רשימת המתנה

export interface WaitInfo {
  /** כמה מחכים ברשימה */
  waiting: number;
  /** המקום שלי בתור (1 = הראשון/ה), או null כשאני לא ברשימה */
  position: number | null;
}

export async function fetchWaitInfo(experienceId: string): Promise<WaitInfo | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("waitlist_info", { exp: experienceId });
  if (error || !data) return null;
  const row = (Array.isArray(data) ? data[0] : data) as { waiting: number; my_position: number | null } | undefined;
  return { waiting: row?.waiting ?? 0, position: row?.my_position ?? null };
}

/** רשימת ההמתנה של חוויה. null = לא מחובר/ת או שאין עוד את הטבלה בשרת */
export function useWaitInfo(experienceId: string) {
  const [info, setInfo] = useState<WaitInfo | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () =>
      fetchWaitInfo(experienceId)
        .then((w) => alive && setInfo(w))
        .catch(() => {});
    load();
    window.addEventListener(EVENT, load);
    const sub = supabase?.auth.onAuthStateChange(() => setTimeout(load, 0));
    return () => {
      alive = false;
      window.removeEventListener(EVENT, load);
      sub?.data.subscription.unsubscribe();
    };
  }, [experienceId]);
  return info;
}

export async function joinWaitlist(experienceId: string, plusOne: boolean, relation: string): Promise<JoinResult> {
  if (!supabase) return "error";
  const who = await me();
  if (!who) return "login";
  const { error } = await supabase.from("waitlist").insert({
    experience_id: experienceId,
    profile_id: who.profileId,
    plus_one: plusOne,
    plus_one_relation: plusOne ? relation : null,
  });
  if (error && error.code !== "23505") {
    if (error.code === "42501") {
      const { data } = await supabase.from("profiles").select("verification").eq("id", who.profileId).single();
      if (data?.verification !== "verified") return "verify";
    }
    console.error("waitlist failed", error);
    return "error";
  }
  changed();
  return "ok";
}

export async function leaveWaitlist(experienceId: string): Promise<boolean> {
  if (!supabase) return false;
  const who = await me();
  if (!who) return false;
  const { error } = await supabase
    .from("waitlist")
    .delete()
    .eq("experience_id", experienceId)
    .eq("profile_id", who.profileId);
  if (error) {
    console.error("leave waitlist failed", error);
    return false;
  }
  changed();
  return true;
}

// ------------------------------------------------------------ תזכורת, אישור הגעה, מקום שהתפנה

export interface MyJoin {
  experienceId: string;
  title: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM */
  start: string;
  status: string;
  confirmed: boolean;
  /** נכנס/ה מרשימת ההמתנה ועוד לא ראה/תה את ההודעה */
  promoted: boolean;
}

/** ההצטרפויות שלי, עם אישור הגעה והודעת "התפנה לך מקום". null = לא מחובר/ת */
export async function fetchMyJoins(): Promise<MyJoin[] | null> {
  if (!supabase) return null;
  const who = await me();
  if (!who) return null;
  const { data, error } = await supabase
    .from("participants")
    .select("experience_id, confirmed_at, promoted_at, experience:experiences (title, date, start_time, status)")
    .eq("profile_id", who.profileId);
  if (error || !data) return null;
  type Row = {
    experience_id: string;
    confirmed_at: string | null;
    promoted_at: string | null;
    experience: { title: string; date: string; start_time: string; status: string } | null;
  };
  return (data as unknown as Row[])
    .filter((r) => r.experience)
    .map((r) => ({
      experienceId: r.experience_id,
      title: r.experience!.title,
      date: r.experience!.date,
      start: r.experience!.start_time.slice(0, 5),
      status: r.experience!.status,
      confirmed: !!r.confirmed_at,
      promoted: !!r.promoted_at,
    }));
}

export function useMyJoins() {
  const [joins, setJoins] = useState<MyJoin[] | null>(null);
  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    const load = () =>
      fetchMyJoins()
        .then((j) => alive && setJoins(j))
        .catch(() => {});
    load();
    window.addEventListener(EVENT, load);
    const sub = supabase.auth.onAuthStateChange(() => setTimeout(load, 0));
    return () => {
      alive = false;
      window.removeEventListener(EVENT, load);
      sub.data.subscription.unsubscribe();
    };
  }, []);
  return joins;
}

async function updateMine(experienceId: string, patch: Record<string, string | null>) {
  if (!supabase) return false;
  const who = await me();
  if (!who) return false;
  const { error } = await supabase
    .from("participants")
    .update(patch)
    .eq("experience_id", experienceId)
    .eq("profile_id", who.profileId);
  if (error) {
    console.error("update join failed", error);
    return false;
  }
  changed();
  return true;
}

/** "מגיע/ה ✓" */
export const confirmAttendance = (experienceId: string) =>
  updateMine(experienceId, { confirmed_at: new Date().toISOString() });

/** ראיתי את ההודעה "התפנה לך מקום" */
export const ackPromotion = (experienceId: string) => updateMine(experienceId, { promoted_at: null });
