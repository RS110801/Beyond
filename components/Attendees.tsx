"use client";

import Avatar from "./Avatar";
import ProfilePeek from "./ProfilePeek";
import { useAttendance } from "@/lib/joins";
import type { PublicPerson } from "@/lib/types";

/** "מי כבר מגיע" – מהשרת, ועד שהוא עונה (או בלי שרת) – מהנתונים לדוגמה */
export default function Attendees({
  experienceId,
  fallbackPeople,
  fallbackTaken,
}: {
  experienceId: string;
  fallbackPeople: PublicPerson[];
  fallbackTaken: number;
}) {
  const att = useAttendance(experienceId);
  const people = att ? att.people : fallbackPeople;
  // עוד מקומות תפוסים בלי פרופיל להצגה (פלוס אחד, משתתפים לדוגמה)
  const extra = Math.max(0, (att ? att.taken : fallbackTaken) - people.length);

  if (people.length === 0 && extra === 0) return null;

  return (
    <section aria-labelledby="people-title">
      <h2 id="people-title" className="text-2xl font-bold text-ink-900">
        מי כבר מגיע
      </h2>
      <p className="mt-1 text-ink-700">
        לוחצים על מישהו כדי לראות פרופיל קצר. כל אחד ואחת בוחרים בעצמם מה לשתף.
      </p>
      <ul className="mt-4 flex flex-wrap gap-3">
        {people.map((p) => (
          <li key={p.id}>
            <ProfilePeek person={p} className="flex w-20 flex-col items-center gap-1.5 p-1">
              <Avatar name={p.name} src={p.avatar} size="md" />
              <span className="max-w-full truncate text-sm font-medium text-ink-900">{p.name}</span>
            </ProfilePeek>
          </li>
        ))}
        {extra > 0 && (
          <li className="flex w-20 flex-col items-center gap-1.5 p-1 text-sm text-ink-500">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-sand-100 font-bold text-ink-700">
              +{extra}
            </span>
            ועוד
          </li>
        )}
      </ul>
    </section>
  );
}
