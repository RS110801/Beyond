"use client";

// חוויות שנוצרו באתר: שמירה וטעינה מ-Supabase (טבלת experiences)
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { addHosts, experiences as sampleExperiences } from "./data";
import type {
  Category,
  Experience,
  ExperienceNeedId,
  FoodTag,
  GroupType,
  Host,
  Interest,
  Mood,
  Region,
  StoryVisibility,
} from "./types";

export type ExperienceStatus = "pending" | "published" | "cancelled";

const SAMPLE_IDS = new Set(sampleExperiences.map((e) => e.id));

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
    supabase.from("experiences").select(`*, host:profiles (${HOST_FIELDS})`).eq("id", id).maybeSingle(),
    myProfileId(),
  ]);
  if (error || !data || !data.host) return null;
  addHosts([rowToHost(data.host)]);
  return { experience: rowToExperience(data), status: data.status, mine: data.host_id === pid };
}

let extraCache: Promise<Experience[]> | null = null;

/** חוויות שנוצרו באתר ופורסמו (בלי החוויות לדוגמה, ובלי כאלה שכבר עברו) */
function fetchPublishedExtra(): Promise<Experience[]> {
  if (!supabase) return Promise.resolve([]);
  if (!extraCache) {
    const today = new Date().toISOString().slice(0, 10);
    extraCache = Promise.resolve(
      supabase
        .from("experiences")
        .select(`*, host:profiles (${HOST_FIELDS})`)
        .eq("status", "published")
        .gte("date", today)
        .then(({ data, error }) => {
          if (error || !data) return [];
          const rows = data.filter((r) => !SAMPLE_IDS.has(r.id) && r.host);
          addHosts(rows.map((r) => rowToHost(r.host)));
          return rows.map(rowToExperience);
        }),
    ).catch(() => []);
  }
  return extraCache;
}

/** כל החוויות: לדוגמה + שנוצרו באתר, לפי תאריך */
export function useAllExperiences() {
  const [list, setList] = useState<Experience[]>(sampleExperiences);
  useEffect(() => {
    let alive = true;
    fetchPublishedExtra().then((extra) => {
      if (!alive || extra.length === 0) return;
      setList(
        [...sampleExperiences, ...extra].sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)),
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
        .select("*")
        .eq("host_id", pid)
        .order("date", { ascending: false });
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
