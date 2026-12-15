"use client";

import { useRef, type ReactNode } from "react";
import { BadgeCheck, Heart, MapPin, X } from "lucide-react";
import Avatar from "./Avatar";
import { INTERESTS, REGIONS, storyVisibleTo } from "@/lib/labels";
import { byGender } from "@/lib/gender";
import { useMyProfile } from "@/lib/my-profile";
import type { PublicPerson } from "@/lib/types";

/**
 * כרטיס פרופיל קטן שנפתח בלחיצה על משתתף או מארח.
 * מראה רק מה שהאדם בחר לשתף, ומה שיש לנו במשותף.
 */
export default function ProfilePeek({
  person,
  bio,
  isHost = false,
  label,
  className = "",
  children,
}: {
  person: PublicPerson;
  bio?: string;
  isHost?: boolean;
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [me] = useMyProfile();
  const first = person.name.split(" ")[0];
  const shared = person.interests.filter((i) => me.interests.includes(i));
  const others = person.interests.filter((i) => !me.interests.includes(i));
  const showStory = !!person.story && storyVisibleTo(person.storyVisibility, me.storyVisibility);

  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        aria-label={label ?? `פרופיל קצר של ${person.name}`}
        className={`rounded-2xl text-start transition hover:opacity-85 ${className}`}
      >
        {children}
      </button>

      <dialog
        ref={ref}
        aria-label={`הפרופיל של ${person.name}`}
        onClick={(e) => {
          // לחיצה על הרקע מסביב סוגרת
          if (e.target === ref.current) ref.current?.close();
        }}
        className="m-auto w-[min(92vw,28rem)] rounded-[2rem] bg-white p-0 text-ink-900 shadow-2xl backdrop:bg-ink-900/50 backdrop:backdrop-blur-sm"
      >
        <div className="relative p-6">
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="סגירה"
            className="absolute left-4 top-4 rounded-full p-2 text-ink-500 hover:bg-sand-100 hover:text-ink-900"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-4">
            <Avatar name={person.name} src={person.avatar} size="lg" />
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-2xl font-extrabold">
                {person.name}
                {person.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-terracotta-100 px-2.5 py-0.5 text-sm font-semibold text-terracotta-700">
                    <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                    {byGender(person, "מאומת", "מאומתת")}
                  </span>
                )}
              </p>
              <p className="mt-1 flex items-center gap-1 text-ink-700">
                <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                {REGIONS[person.region]}
                {isHost && ` · ${byGender(person, "מארח", "מארחת")}`}
              </p>
            </div>
          </div>

          <p className="mt-3 text-sm text-ink-500">
            ב-BEYOND מאז {person.since}
            {person.joinedCount > 0 && ` · ${byGender(person, "השתתף", "השתתפה")} ב-${person.joinedCount} חוויות`}
            {person.hostedCount > 0 && ` · ${byGender(person, "אירח", "אירחה")} ${person.hostedCount}`}
          </p>

          {bio && <p className="mt-4 leading-relaxed text-ink-700">{bio}</p>}

          {shared.length > 0 && (
            <div className="mt-5">
              <p className="flex items-center gap-1.5 font-bold">
                <Heart className="h-4 w-4 text-terracotta-500" aria-hidden="true" />
                במשותף איתך:
              </p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {shared.map((i) => (
                  <li key={i} className={`rounded-full px-3 py-1 font-semibold ring-2 ring-terracotta-500/40 ${INTERESTS[i].cls}`}>
                    {INTERESTS[i].label}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {others.length > 0 && (
            <div className="mt-4">
              <p className="font-bold">{shared.length > 0 ? `עוד דברים ש${first} ${byGender(person, "אוהב", "אוהבת")}:` : `${first} ${byGender(person, "אוהב", "אוהבת")}:`}</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {others.map((i) => (
                  <li key={i} className={`rounded-full px-3 py-1 text-sm font-medium ${INTERESTS[i].cls}`}>
                    {INTERESTS[i].label}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {showStory && (
            <div className="mt-5 rounded-2xl bg-sand-100 p-4">
              <p className="font-bold">הסיפור של {first}</p>
              <p className="mt-1 leading-relaxed text-ink-700">{person.story}</p>
              {person.storyVisibility === "similar" && (
                <p className="mt-2 text-sm text-ink-500">{first} {byGender(person, "משתף", "משתפת")} את זה רק עם מי שעבר משהו דומה.</p>
              )}
            </div>
          )}

          <p className="mt-5 text-sm text-ink-500">
            רואים כאן רק מה ש{first} {byGender(person, "בחר", "בחרה")} לשתף. המפגש הראשון תמיד בקבוצה.
          </p>
        </div>
      </dialog>
    </>
  );
}
