import type { Metadata } from "next";
import ManageView from "@/components/ManageView";
import HostManage from "@/components/HostManage";
import { experiences, getExperience, getHost } from "@/lib/data";
import { byGender } from "@/lib/gender";
import { participantsFor } from "@/lib/people";

export function generateStaticParams() {
  return experiences.map((e) => ({ id: e.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const e = getExperience(id);
  return { title: e ? `ניהול: ${e.title}` : "ניהול חוויה" };
}

/**
 * דף הניהול של המארח/ת.
 * חוויה לדוגמה – נתונים לדוגמה, פתוח לכולם.
 * חוויה שנוצרה באתר – נטענת מ-Supabase, ורק המארח/ת שלה רואה את הפרטים.
 */
export default async function ManageExperiencePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const e = getExperience(id);
  if (!e) return <HostManage id={id} />;

  const host = getHost(e.hostId);
  const people = participantsFor(e);
  return (
    <ManageView
      e={e}
      demo
      demoLockText={byGender(
        host,
        "רק המארח של החוויה רואה את הדף הזה.",
        "רק המארחת של החוויה רואה את הדף הזה.",
      )}
      taken={e.joined}
      people={people.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, plusOne: false, relation: "" }))}
      allergies={people
        .filter((p) => p.allergies && p.allergies.length > 0)
        .map((p) => ({
          name: p.allergyNamed ? p.name : null,
          avatar: p.allergyNamed ? p.avatar : undefined,
          allergies: p.allergies!,
        }))}
    />
  );
}
