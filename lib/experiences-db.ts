"use client";

// חוויות שנוצרו באתר: שמירה וטעינה מ-Supabase (טבלת experiences)
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { addHosts, addPlaces, experiences as sampleExperiences, places as samplePlaces } from "./data";
import { PLACE_NEED_IDS } from "./labels";
import { summarizeFeedback, type FeedbackSummary } from "./feedback";
import type {
  Category,
  Experience,
  ExperienceNeedId,
  FoodTag,
  GroupType,
  Host,
  Interest,
  Mood,
  Place,
  PlaceNeedId,
  Region,
  StoryVisibility,
} from "./types";

export type ExperienceStatus = "pending" | "published" | "cancelled";

const SAMPLE_IDS = new Set(sampleExperiences.map((e) => e.id));
const SAMPLE_PLACE_IDS = new Set(samplePlaces.map((p) => p.id));

const HOST_FIELDS =
  "id, name, gender, region, photo_url, verification, created_at, interests, story_visibility, hosted_count, joined_count, bio";

/* eslint-disable @typescript-eslint/no-explicit-any */
function rowToHost(p: any): Host {
  return {
    id: p.id,
    name: p.name,
    gender: p.gender ?? null,
    region: p.region as Region,
    avatar: p.photo_url ?? undefined,
    verified: p.verification === "verified",
    since: String(new Date(p.created_at).getFullYear()),
    interests: (p.interests ?? []) as Interest[],
    storyVisibility: p.story_visibility as StoryVisibility,
    hostedCount: p.hosted_count ?? 0,
    joinedCount: p.joined_count ?? 0,
    bio: p.bio ?? "",
  };
}

function rowToPlace(r: any): Place {
  const f = r.features ?? {};
  return {
    id: r.id,
    name: r.name,
    city: r.city,
    region: r.region as Region,
    address: r.address ?? "",
    image: r.image ?? "",
    about: r.about ?? "",
    features: Object.fromEntries(PLACE_NEED_IDS.map((n) => [n, f[n] ?? "no"])) as Place["features"],
    tips: r.tips ?? "",
    reviews: [],
    pending: r.status !== undefined && r.status !== "verified",
  };
}

/** רושם מקומות שלא נמצאים בנתונים לדוגמה, כדי ש-getPlace ימצא אותם */
function registerPlace(r: any) {
  if (r && !SAMPLE_PLACE_IDS.has(r.id)) addPlaces([rowToPlace(r)]);
}

function rowToExperience(r: any): Experience {
  return {
    id: r.id,
    title: r.title,
    tagline: r.tagline ?? "",
    category: r.category as Category,
    moods: (r.moods ?? []) as Mood[],
    placeId: r.place_id,
    hostId: r.host_id,
    date: r.date,
    start: String(r.start_time).slice(0, 5),
    end: r.end_time ? String(r.end_time).slice(0, 5) : String(r.start_time).slice(0, 5),
    capacity: r.capacity,
    joined: r.seed_joined ?? 0,
    plusOne: !!r.plus_one,
    image: r.image ?? "",
    imageAlt: r.image_alt ?? "",
    gallery: Array.isArray(r.gallery) ? r.gallery : [],
    description: r.description ?? "",
    included: r.included ?? [],
    bring: r.bring ?? [],
    meetingPoint: r.meeting_point ?? "",
    offers: (r.offers ?? []) as ExperienceNeedId[],
    expect: r.expect ?? null,
    food: (r.food ?? null) as FoodTag[] | null,
    group: r.group_type as GroupType,
    shabbat: !!r.shabbat,
    nearTransit: !!r.near_transit,
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** הפרופיל שלי בשרת, או null */
async function myProfileId() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const uid = data.session?.user.id;
  if (!uid) return null;
  const { data: pr } = await supabase.from("profiles").select("id").eq("user_id", uid).maybeSingle();
  return (pr?.id as string) ?? null;
}

// ------------------------------------------------------------ יצירה

export interface NewExperience {
  title: string;
  category: Category;
  moods: Mood[];
  placeId: string;
  date: string;
  start: string;
  capacity: number;
  plusOne: boolean;
  description: string;
  image: string;
  imageAlt: string;
  shabbat: boolean;
  nearTransit: boolean;
  group: GroupType;
  food: FoodTag[] | null;
}

/** שעתיים אחרי ההתחלה */
function plusTwoHours(start: string) {
  const [h, m] = start.split(":").map(Number);
  const end = Math.min(23 * 60 + 59, h * 60 + m + 120);
  return `${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`;
}

/** המשפט הראשון של התיאור, כשורת פתיחה */
function firstSentence(text: string) {
  const all = text.trim();
  const end = all.search(/[.!?](\s|$)/);
  const t = end >= 0 ? all.slice(0, end + 1) : all;
  return t.length > 120 ? t.slice(0, 117) + "..." : t;
}

export type CreateResult = { ok: true; id: string } | { ok: false; reason: "login" | "verify" | "error" };

export async function createExperience(x: NewExperience): Promise<CreateResult> {
  if (!supabase) return { ok: false, reason: "error" };
  const pid = await myProfileId();
  if (!pid) return { ok: false, reason: "login" };
  const { data, error } = await supabase
    .from("experiences")
    .insert({
      host_id: pid,
      title: x.title.trim().slice(0, 80),
      tagline: firstSentence(x.description),
      category: x.category,
      moods: x.moods,
      place_id: x.placeId,
      date: x.date,
      start_time: x.start,
      end_time: plusTwoHours(x.start),
      capacity: Math.min(12, Math.max(4, x.capacity)),
      plus_one: x.plusOne,
      image: x.image,
      image_alt: x.imageAlt,
      description: x.description.trim(),
      shabbat: x.shabbat,
      near_transit: x.nearTransit,
      group_type: x.group,
      food: x.food,
    })
    .select("id")
    .single();
  if (error || !data) {
    console.error("create experience failed", error);
    return { ok: false, reason: error?.code === "42501" ? "verify" : "error" };
  }
  window.dispatchEvent(new Event("beyond-experiences"));
  return { ok: true, id: data.id as string };
}

// ------------------------------------------------------------ טעינה

/** חוויה אחת מהשרת (פורסמה, או שלי). null = לא נמצאה */
export async function fetchExperience(
  id: string,
): Promise<{ experience: Experience; status: ExperienceStatus; mine: boolean } | null> {
  if (!supabase) return null;
  const [{ data, error }, pid] = await Promise.all([
    supabase.from("experiences").select(`*, host:profiles!experiences_host_id_fkey (${HOST_FIELDS}), place:places (*)`).eq("id", id).maybeSingle(),
    myProfileId(),
  ]);
  if (error || !data || !data.host) return null;
  addHosts([rowToHost(data.host)]);
  registerPlace(data.place);
  return { experience: rowToExperience(data), status: data.status, mine: data.host_id === pid };
}

type Published = { extra: Experience[]; live: Map<string, Partial<Experience>> };
let extraCache: Promise<Published> | null = null;

/**
 * הנתונים העדכניים מהמסד לחוויה לדוגמה: תאריך, שעות, מקומות, תיאור וכו'.
 * המזהה, המארח/ת, המקום והתמונות נשארים מהנתונים הקבועים באתר. ערכים ריקים במסד לא דורסים.
 */
function liveFields(r: unknown): Partial<Experience> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, hostId, placeId, image, imageAlt, gallery, joined, ...rest } = rowToExperience(r);
  return Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== null && v !== undefined)) as Partial<Experience>;
}

/** חוויה לדוגמה עם הנתונים העדכניים מהמסד (אם יש) */
const withLive = (e: Experience, live: Map<string, Partial<Experience>>) => {
  const l = live.get(e.id);
  return l ? { ...e, ...l } : e;
};

/** חוויות שנוצרו באתר ופורסמו, והנתונים העדכניים של החוויות לדוגמה (בלי כאלה שכבר עברו) */
function fetchPublished(): Promise<Published> {
  const empty: Published = { extra: [], live: new Map() };
  if (!supabase) return Promise.resolve(empty);
  if (!extraCache) {
    const today = new Date().toISOString().slice(0, 10);
    extraCache = Promise.resolve(
      supabase
        .from("experiences")
        .select(`*, host:profiles!experiences_host_id_fkey (${HOST_FIELDS}), place:places (*)`)
        .eq("status", "published")
        .gte("date", today)
        .then(({ data, error }): Published => {
          if (error || !data) return empty;
          const rows = data.filter((r) => !SAMPLE_IDS.has(r.id) && r.host);
          addHosts(rows.map((r) => rowToHost(r.host)));
          rows.forEach((r) => registerPlace(r.place));
          const live = new Map(data.filter((r) => SAMPLE_IDS.has(r.id)).map((r) => [r.id as string, liveFields(r)]));
          return { extra: rows.map(rowToExperience), live };
        }),
    ).catch(() => empty);
  }
  return extraCache;
}

/** חוויה לדוגמה אחת, עם הנתונים העדכניים מהמסד ברגע שהם מגיעים */
export function useLiveSample(e: Experience) {
  const [exp, setExp] = useState(e);
  useEffect(() => {
    let alive = true;
    fetchPublished().then(({ live }) => alive && setExp(withLive(e, live)));
    return () => {
      alive = false;
    };
  }, [e]);
  return exp;
}

/** כל החוויות: לדוגמה + שנוצרו באתר, לפי תאריך */
export function useAllExperiences() {
  const [list, setList] = useState<Experience[]>(sampleExperiences);
  useEffect(() => {
    let alive = true;
    fetchPublished().then(({ extra, live }) => {
      if (!alive || (extra.length === 0 && live.size === 0)) return;
      setList(
        [...sampleExperiences.map((e) => withLive(e, live)), ...extra].sort((a, b) =>
          (a.date + a.start).localeCompare(b.date + b.start),
        ),
      );
    });
    return () => {
      alive = false;
    };
  }, []);
  return list;
}

export interface MyHosted {
  experience: Experience;
  status: ExperienceStatus;
}

/** החוויות שאני מארח/ת (כל הסטטוסים). null = לא מחובר/ת */
export function useMyHosted() {
  const [list, setList] = useState<MyHosted[] | null>(null);
  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    const load = async () => {
      const pid = await myProfileId();
      if (!pid) {
        if (alive) setList(null);
        return;
      }
      const { data } = await supabase!
        .from("experiences")
        .select("*, place:places (*)")
        .eq("host_id", pid)
        .order("date", { ascending: false });
      (data ?? []).forEach((r) => registerPlace(r.place));
      if (alive) setList((data ?? []).map((r) => ({ experience: rowToExperience(r), status: r.status })));
    };
    load();
    window.addEventListener("beyond-experiences", load);
    return () => {
      alive = false;
      window.removeEventListener("beyond-experiences", load);
    };
  }, []);
  return list;
}

/** ביטול חוויה שאני מארח/ת */
export async function cancelExperience(id: string) {
  if (!supabase) return false;
  const { error } = await supabase.from("experiences").update({ status: "cancelled" }).eq("id", id);
  if (error) return false;
  window.dispatchEvent(new Event("beyond-experiences"));
  return true;
}

// ------------------------------------------------------------ תמונה משלי

/** מקטין תמונה לצלע ארוכה של עד 1600 פיקסלים, כדי שתעלה מהר */
function shrinkImage(file: File): Promise<Blob> {
  return new Promise((resolve) => {
    const img = new window.Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const max = 1600;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob((b) => resolve(b ?? file), "image/jpeg", 0.85);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

/** מעלה תמונה לתיקייה הציבורית experience-images. מחזיר את הכתובת שלה, או null */
export async function uploadExperienceImage(file: File): Promise<string | null> {
  if (!supabase) return null;
  const { data: s } = await supabase.auth.getSession();
  const uid = s.session?.user.id;
  if (!uid) return null;
  const blob = await shrinkImage(file);
  const path = `${uid}/${Date.now()}.jpg`;
  const { error } = await supabase.storage
    .from("experience-images")
    .upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) {
    console.error("image upload failed", error);
    return null;
  }
  return supabase.storage.from("experience-images").getPublicUrl(path).data.publicUrl;
}

// ------------------------------------------------------------ מקומות

export interface NewPlace {
  name: string;
  city: string;
  region: Region;
  address: string;
  /** מה נגיש במקום (מה שלא סומן נשמר כ"לא צוין") */
  accessible: PlaceNeedId[];
}

/** מציע/ה מקום חדש. נשמר במצב "מחכה לבדיקה". מחזיר את המזהה שלו, או null */
export async function suggestPlace(x: NewPlace): Promise<string | null> {
  if (!supabase) return null;
  const pid = await myProfileId();
  if (!pid) return null;
  const features = Object.fromEntries(PLACE_NEED_IDS.map((n) => [n, x.accessible.includes(n) ? "yes" : "no"]));
  const { data, error } = await supabase
    .from("places")
    .insert({
      name: x.name.trim().slice(0, 80),
      city: x.city.trim().slice(0, 60),
      region: x.region,
      address: x.address.trim().slice(0, 120),
      features,
      status: "pending",
      suggested_by: pid,
    })
    .select("*")
    .single();
  if (error || !data) {
    console.error("suggest place failed", error);
    return null;
  }
  registerPlace(data);
  return data.id as string;
}

/** המקומות לבחירה בטופס: המאומתים, ומקומות שהצעתי ועוד מחכים לבדיקה */
export function useSelectablePlaces() {
  const [list, setList] = useState<Place[]>(samplePlaces);
  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    (async () => {
      const pid = await myProfileId();
      const { data, error } = await supabase!.from("places").select("*");
      if (error || !data || !alive) return;
      const extra = data
        .filter((r) => !SAMPLE_PLACE_IDS.has(r.id))
        .filter((r) => (r.status ?? "verified") === "verified" || (r.status === "pending" && r.suggested_by === pid));
      extra.forEach(registerPlace);
      if (extra.length) setList([...samplePlaces, ...extra.map(rowToPlace)]);
    })();
    return () => {
      alive = false;
    };
  }, []);
  return list;
}

// ------------------------------------------------------------ דף הניהול של המארח

export interface ManagePerson {
  id: string;
  name: string;
  avatar?: string;
  plusOne: boolean;
  relation: string;
  /** אישר/ה הגעה בתזכורת של יום לפני */
  confirmed?: boolean;
}

export interface ManageAllergy {
  /** null = לא בחר/ה לשתף את השם */
  name: string | null;
  avatar?: string;
  allergies: string[];
}

export interface ManageData {
  experience: Experience;
  status: ExperienceStatus;
  mine: boolean;
  people: ManagePerson[];
  allergies: ManageAllergy[];
  /** כמה משתתפים צריכים כל דבר ב"מה עוזר לי" – בלי שמות */
  needs: { need: string; people: number }[];
  /** כמה מחכים ברשימת ההמתנה */
  waiting: number;
  /** סיכום "איך היה?", בלי שמות */
  feedback: FeedbackSummary | null;
}

/** כל מה שהמארח/ת רואה בדף הניהול. null = לא נמצאה */
export async function fetchHostManage(id: string): Promise<ManageData | null> {
  const base = await fetchExperience(id);
  if (!base || !supabase) return null;
  if (!base.mine) return { ...base, people: [], allergies: [], needs: [], waiting: 0, feedback: null };
  const [parts, allergies, needs, attendance, wait, fb] = await Promise.all([
    supabase
      .from("participants")
      .select("plus_one, plus_one_relation, created_at, profiles (id, name, photo_url)")
      .eq("experience_id", id)
      .order("created_at"),
    supabase.rpc("host_allergies", { exp: id }),
    supabase.rpc("host_needs", { exp: id }),
    supabase.rpc("host_attendance", { exp: id }),
    supabase.rpc("waitlist_info", { exp: id }),
    supabase.rpc("host_feedback", { exp: id }),
  ]);
  const confirmed = new Set(
    ((attendance.data ?? []) as { profile_id: string; confirmed_at: string | null }[])
      .filter((r) => r.confirmed_at)
      .map((r) => r.profile_id),
  );
  const waitRow = (Array.isArray(wait.data) ? wait.data[0] : wait.data) as { waiting: number } | null | undefined;
  const people: ManagePerson[] = (parts.data ?? [])
    .filter((r) => r.profiles)
    .map((r) => {
      const p = r.profiles as unknown as { id: string; name: string; photo_url: string | null };
      return {
        id: p.id,
        name: p.name,
        avatar: p.photo_url ?? undefined,
        plusOne: !!r.plus_one,
        relation: (r.plus_one_relation as string | null) ?? "",
        confirmed: confirmed.has(p.id),
      };
    });
  return {
    ...base,
    people,
    allergies: ((allergies.data ?? []) as { name: string | null; allergies: string[] }[]).map((a) => ({
      name: a.name,
      avatar: a.name ? people.find((p) => p.name === a.name)?.avatar : undefined,
      allergies: a.allergies,
    })),
    needs: ((needs.data ?? []) as { need: string; people: number }[]).sort((a, b) => b.people - a.people),
    waiting: waitRow?.waiting ?? 0,
    feedback: fb.error ? null : summarizeFeedback((fb.data ?? []) as Parameters<typeof summarizeFeedback>[0]),
  };
}

// ------------------------------------------------------------ החוויות שהצטרפתי אליהן

/** החוויות שהצטרפתי אליהן, כולל כאלה שנוצרו באתר ובוטלו. null = לא מחובר/ת */
export function useMyJoinedExperiences() {
  const [list, setList] = useState<{ experience: Experience; status: ExperienceStatus }[] | null>(null);
  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    const load = async () => {
      const pid = await myProfileId();
      if (!pid) {
        if (alive) setList(null);
        return;
      }
      const { data } = await supabase!
        .from("participants")
        .select("experience:experiences (*, place:places (*))")
        .eq("profile_id", pid);
      const rows = (data ?? []).map((r) => r.experience as unknown as Record<string, unknown> | null).filter(Boolean);
      rows.forEach((r) => registerPlace(r!.place));
      if (alive)
        setList(
          rows.map((r) => ({
            // החוויות לדוגמה – מהנתונים המלאים שבאתר
            experience: sampleExperiences.find((e) => e.id === r!.id) ?? rowToExperience(r),
            status: r!.status as ExperienceStatus,
          })),
        );
    };
    load();
    window.addEventListener("beyond-joins", load);
    window.addEventListener("beyond-experiences", load);
    return () => {
      alive = false;
      window.removeEventListener("beyond-joins", load);
      window.removeEventListener("beyond-experiences", load);
    };
  }, []);
  return list;
}
