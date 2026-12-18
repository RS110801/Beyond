"use client";

// "מישהו שמבין": הסכמה, הצעות לחוויה משותפת (בלי צ'אט – רק לאשר או לדחות)
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import type { Gender } from "./types";

const EVENT = "beyond-proposals";
const changed = () => window.dispatchEvent(new Event(EVENT));

async function myProfileId(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const uid = data.session?.user.id;
  if (!uid) return null;
  const { data: pr } = await supabase.from("profiles").select("id").eq("user_id", uid).maybeSingle();
  return pr?.id ?? null;
}

// ------------------------------------------------------------ הסכמה

/** האם הסכמתי לשלוח את הסיפור ל-AI. null = עוד טוען / לא מחובר/ת */
export function useAiConsent() {
  const [consent, setConsent] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      const pid = await myProfileId();
      if (!pid || !supabase) return;
      const { data } = await supabase.from("profile_private").select("ai_consent_at").eq("profile_id", pid).maybeSingle();
      if (alive) setConsent(!!data?.ai_consent_at);
    })();
    return () => {
      alive = false;
    };
  }, []);
  const update = async (on: boolean) => {
    const pid = await myProfileId();
    if (!pid || !supabase) return false;
    const { error } = await supabase
      .from("profile_private")
      .upsert({ profile_id: pid, ai_consent_at: on ? new Date().toISOString() : null });
    if (error) {
      console.error("consent failed", error);
      return false;
    }
    setConsent(on);
    return true;
  };
  return [consent, update] as const;
}

// ------------------------------------------------------------ הצעות

export interface Person {
  id: string;
  name: string;
  gender: Gender | null;
  photo?: string;
}

export interface Proposal {
  id: string;
  /** true = אני שלחתי, false = שלחו לי */
  outgoing: boolean;
  other: Person;
  experience: { id: string; title: string; date: string; start: string };
  status: "pending" | "accepted" | "declined";
}

export function useProposals() {
  const [list, setList] = useState<Proposal[] | null>(null);
  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    const load = async () => {
      const pid = await myProfileId();
      if (!pid) return;
      const { data, error } = await supabase!
        .from("meet_proposals")
        .select(
          "id, from_profile, status, created_at, from:profiles!meet_proposals_from_profile_fkey (id, name, gender, photo_url), to:profiles!meet_proposals_to_profile_fkey (id, name, gender, photo_url), experience:experiences (id, title, date, start_time)",
        )
        .order("created_at", { ascending: false });
      if (error || !data) {
        if (alive) setList([]);
        return;
      }
      type P = { id: string; name: string; gender: Gender | null; photo_url: string | null };
      type Row = {
        id: string;
        from_profile: string;
        status: Proposal["status"];
        from: P | null;
        to: P | null;
        experience: { id: string; title: string; date: string; start_time: string } | null;
      };
      const out = (data as unknown as Row[]).flatMap((r) => {
        const outgoing = r.from_profile === pid;
        const o = outgoing ? r.to : r.from;
        if (!o || !r.experience) return [];
        return [
          {
            id: r.id,
            outgoing,
            status: r.status,
            other: { id: o.id, name: o.name.split(" ")[0], gender: o.gender, photo: o.photo_url ?? undefined },
            experience: {
              id: r.experience.id,
              title: r.experience.title,
              date: r.experience.date,
              start: r.experience.start_time.slice(0, 5),
            },
          },
        ];
      });
      if (alive) setList(out);
    };
    load();
    window.addEventListener(EVENT, load);
    return () => {
      alive = false;
      window.removeEventListener(EVENT, load);
    };
  }, []);
  return list;
}

export async function sendProposal(toProfile: string, experienceId: string): Promise<"ok" | "dup" | "error"> {
  const pid = await myProfileId();
  if (!pid || !supabase) return "error";
  const { error } = await supabase
    .from("meet_proposals")
    .insert({ from_profile: pid, to_profile: toProfile, experience_id: experienceId });
  if (error) {
    if (error.code === "23505") return "dup";
    console.error("proposal failed", error);
    return "error";
  }
  changed();
  return "ok";
}

export async function answerProposal(id: string, status: "accepted" | "declined") {
  if (!supabase) return false;
  const { error } = await supabase.from("meet_proposals").update({ status }).eq("id", id);
  if (error) {
    console.error("answer failed", error);
    return false;
  }
  changed();
  return true;
}

export async function withdrawProposal(id: string) {
  if (!supabase) return false;
  const { error } = await supabase.from("meet_proposals").delete().eq("id", id);
  if (error) return false;
  changed();
  return true;
}
