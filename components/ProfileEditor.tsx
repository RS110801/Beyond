"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, CalendarDays, Check, Eye, EyeOff, Lock, Users } from "lucide-react";
import { experiences } from "@/lib/data";
import { MOODS, NEEDS, NEED_IDS, formatDate } from "@/lib/labels";
import type { Mood, NeedId } from "@/lib/types";

type StoryVisibility = "none" | "similar" | "everyone";

const STORY_OPTIONS: { id: StoryVisibility; title: string; desc: string; icon: typeof Lock }[] = [
  { id: "none", title: "אף אחד", desc: "זה נשאר רק אצלי. בפרופיל לא יופיע כלום על זה.", icon: Lock },
  { id: "similar", title: "מי שעבר משהו דומה", desc: "רק מי שסימן שגם הוא עבר משהו דומה יוכל לקרוא.", icon: Users },
  { id: "everyone", title: "כולם", desc: "אני רוצה לשתף. כל מי שבקבוצה יוכל לקרוא.", icon: Eye },
];

/** "הסיפור שלי" ו"מה עוזר לי". בשלב 3 יישמר בטבלת profiles */
export default function ProfileEditor() {
  const [story, setStory] = useState<StoryVisibility>("similar");
  const [storyText, setStoryText] = useState("");
  const [needs, setNeeds] = useState<NeedId[]>(["quiet", "parking", "seating"]);
  const [mood, setMood] = useState<Mood>("understand");
  const [saved, setSaved] = useState(false);

  const myExperiences = experiences.filter((e) => ["stars-ramon", "game-night-beer-sheva"].includes(e.id));

  const toggleNeed = (n: NeedId) => {
    setSaved(false);
    setNeeds((cur) => (cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n]));
  };

  return (
    <>
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setSaved(true);
      }}
    >
      {/* ---------- כרטיס עליון ---------- */}
      <div className="flex flex-col items-center gap-6 rounded-[2rem] bg-gradient-to-l from-sand-100 to-sunset-100 p-8 text-center sm:flex-row sm:text-start">
        <span className="grid h-28 w-28 shrink-0 place-items-center rounded-full bg-terracotta-500 text-5xl font-extrabold text-white ring-8 ring-white">
          ר
        </span>
        <div>
          <h1 className="flex flex-wrap items-center justify-center gap-2 text-3xl font-extrabold text-ink-900 sm:justify-start">
            היי, רוני
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-3 py-1 text-base font-semibold text-sky-700">
              <BadgeCheck className="h-5 w-5" aria-hidden="true" />
              משתמש/ת מאומת/ת
            </span>
          </h1>
          <p className="mt-2 text-lg text-ink-700">באר שבע · ב-BEYOND מאז נובמבר 2026 · השתתפת ב-5 חוויות</p>
        </div>
      </div>

      {/* ---------- הסיפור שלי ---------- */}
      <section aria-labelledby="story-title" className="mt-10">
        <h2 id="story-title" className="text-2xl font-bold text-ink-900">
          הסיפור שלי
        </h2>
        <p className="mt-1 text-lg text-ink-700">
          את/ה מחליט/ה מי יודע מה קרה לך. אפשר לשנות את זה מתי שרוצים.
        </p>
        <div role="radiogroup" aria-labelledby="story-title" className="mt-5 grid gap-3 sm:grid-cols-3">
          {STORY_OPTIONS.map((o) => {
            const active = story === o.id;
            return (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  setStory(o.id);
                  setSaved(false);
                }}
                className={`relative rounded-3xl border-2 p-5 text-start transition ${
                  active
                    ? "border-terracotta-500 bg-terracotta-50 shadow-md"
                    : "border-sand-200 bg-white hover:border-sand-300"
                }`}
              >
                {active && (
                  <span className="absolute left-4 top-4 grid h-6 w-6 place-items-center rounded-full bg-terracotta-500 text-white">
                    <Check className="h-4 w-4" aria-hidden="true" />
                  </span>
                )}
                <o.icon className={`h-7 w-7 ${active ? "text-terracotta-600" : "text-ink-500"}`} aria-hidden="true" />
                <span className="mt-3 block text-lg font-bold text-ink-900">{o.title}</span>
                <span className="mt-1 block leading-snug text-ink-700">{o.desc}</span>
              </button>
            );
          })}
        </div>
        {story !== "none" ? (
          <label className="mt-5 block">
            <span className="font-semibold">רוצה לכתוב כמה מילים? (לא חובה)</span>
            <textarea
              rows={3}
              value={storyText}
              onChange={(e) => {
                setStoryText(e.target.value);
                setSaved(false);
              }}
              className="mt-1.5 w-full rounded-2xl border border-sand-300 bg-white p-4 focus:border-terracotta-500"
              placeholder="רק מה שנוח לך. אפשר משפט אחד, ואפשר כלום."
            />
          </label>
        ) : (
          <p className="mt-5 flex items-center gap-2 rounded-2xl bg-sand-100 p-4 text-ink-700">
            <EyeOff className="h-5 w-5 shrink-0" aria-hidden="true" />
            מעולה. בפרופיל שלך יופיעו רק השם, העיר והחוויות שעשית.
          </p>
        )}
      </section>

      {/* ---------- מה עוזר לי ---------- */}
      <section aria-labelledby="needs-title" className="mt-12">
        <h2 id="needs-title" className="text-2xl font-bold text-ink-900">
          מה עוזר לי
        </h2>
        <p className="mt-1 text-lg text-ink-700">
          לא שואלים &quot;מה הנכות שלך&quot;. רק מה עוזר לך ליהנות. נשתמש בזה כדי להציע חוויות מתאימות.
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {NEED_IDS.map((n) => {
            const N = NEEDS[n];
            const active = needs.includes(n);
            return (
              <button
                key={n}
                type="button"
                aria-pressed={active}
                title={N.hint}
                onClick={() => toggleNeed(n)}
                className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-start font-semibold transition ${
                  active
                    ? "border-olive-600 bg-olive-50 text-olive-700"
                    : "border-sand-200 bg-white text-ink-900 hover:border-sand-300"
                }`}
              >
                <span
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                    active ? "bg-olive-600 text-white" : "bg-sand-100 text-ink-500"
                  }`}
                >
                  {active ? <Check className="h-5 w-5" aria-hidden="true" /> : <N.icon className="h-5 w-5" aria-hidden="true" />}
                </span>
                {N.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* ---------- מצב ברירת מחדל ---------- */}
      <section aria-labelledby="default-mood" className="mt-12">
        <h2 id="default-mood" className="text-2xl font-bold text-ink-900">
          בדרך כלל בא לי...
        </h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {(Object.keys(MOODS) as Mood[]).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mood === m}
              onClick={() => {
                setMood(m);
                setSaved(false);
              }}
              className={`rounded-full border px-5 py-2.5 font-medium transition ${
                mood === m ? "border-ink-900 bg-ink-900 text-white" : "border-sand-300 bg-white hover:border-ink-900"
              }`}
            >
              {MOODS[m].label}
            </button>
          ))}
        </div>
      </section>

      {/* ---------- כפתור שמירה אחד, בסוף הטופס ---------- */}
      <div className="mt-12 flex flex-col gap-3 border-t border-sand-200 pt-8 sm:flex-row sm:items-center">
        <button
          type="submit"
          className="w-full rounded-full bg-terracotta-500 px-10 py-4 text-lg font-bold text-white shadow-md transition hover:bg-terracotta-600 sm:w-auto"
        >
          שמירת הפרופיל
        </button>
        <p role="status" aria-live="polite" className="text-center sm:text-start">
          {saved && (
            <span className="inline-block rounded-full bg-olive-100 px-4 py-2 font-semibold text-olive-700">
              נשמר! ✓
            </span>
          )}
        </p>
      </div>
    </form>

      {/* ---------- החוויות שלי ---------- */}
      <section aria-labelledby="mine-title" className="mt-14">
        <h2 id="mine-title" className="text-2xl font-bold text-ink-900">
          החוויות הקרובות שלי
        </h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2">
          {myExperiences.map((e) => (
            <li key={e.id}>
              <Link
                href={`/experiences/${e.id}`}
                className="group flex items-center gap-4 rounded-3xl border border-sand-200 bg-white p-3 transition hover:shadow-lg"
              >
                <span className="relative h-20 w-24 shrink-0 overflow-hidden rounded-2xl">
                  <Image src={e.image} alt="" fill sizes="96px" className="object-cover" />
                </span>
                <span>
                  <span className="block font-bold text-ink-900 group-hover:text-terracotta-600">{e.title}</span>
                  <span className="mt-1 flex items-center gap-1.5 text-ink-700">
                    <CalendarDays className="h-4 w-4" aria-hidden="true" />
                    {formatDate(e.date, "short")} · {e.start}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
