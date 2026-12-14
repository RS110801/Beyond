"use client";

import { useMemo, useState } from "react";
import { Check, MapPin, RotateCcw, SearchX } from "lucide-react";
import ExperienceCard from "./ExperienceCard";
import { experiences, getPlace } from "@/lib/data";
import { CATEGORIES, MOODS, NEEDS, NEED_IDS, REGIONS, meetsNeed } from "@/lib/labels";
import type { Category, Mood, NeedId, Region } from "@/lib/types";

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2.5 font-medium transition ${
        active
          ? "border-ink-900 bg-ink-900 text-white"
          : "border-sand-300 bg-white text-ink-900 hover:border-ink-900"
      }`}
    >
      {children}
    </button>
  );
}

export default function ExperienceBrowser({ initialMood }: { initialMood: Mood | null }) {
  const [mood, setMood] = useState<Mood | null>(initialMood);
  const [category, setCategory] = useState<Category | null>(null);
  const [region, setRegion] = useState<Region | null>(null);
  const [needs, setNeeds] = useState<NeedId[]>([]);

  const toggleNeed = (n: NeedId) =>
    setNeeds((cur) => (cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n]));

  const results = useMemo(
    () =>
      experiences
        .filter((e) => !mood || e.moods.includes(mood))
        .filter((e) => !category || e.category === category)
        .filter((e) => !region || getPlace(e.placeId).region === region)
        .filter((e) => {
          const place = getPlace(e.placeId);
          return needs.every((n) => meetsNeed(e, place, n));
        })
        .sort((a, b) => a.date.localeCompare(b.date)),
    [mood, category, region, needs],
  );

  const hasFilters = mood || category || region || needs.length > 0;

  return (
    <>
      {/* ---------- מצב רוח ---------- */}
      <section aria-labelledby="mood-filter" className="mt-8">
        <h2 id="mood-filter" className="sr-only">
          מה בא לך היום?
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {(Object.keys(MOODS) as Mood[]).map((m) => {
            const M = MOODS[m];
            const active = mood === m;
            return (
              <button
                key={m}
                type="button"
                aria-pressed={active}
                onClick={() => setMood(active ? null : m)}
                className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-start transition ${
                  active
                    ? "border-terracotta-500 bg-terracotta-50 shadow-md"
                    : "border-sand-200 bg-white hover:border-sand-300 hover:shadow-sm"
                }`}
              >
                <span
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${
                    active ? "bg-terracotta-500 text-white" : "bg-terracotta-100 text-terracotta-600"
                  }`}
                >
                  <M.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-lg font-bold text-ink-900">{M.label}</span>
                  <span className="block text-sm leading-snug text-ink-700">{M.description}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ---------- אזור ---------- */}
      <section aria-labelledby="region-filter" className="mt-7">
        <h2 id="region-filter" className="font-bold text-ink-900">
          איפה בארץ?
        </h2>
        <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
          <Chip active={!region} onClick={() => setRegion(null)}>
            כל הארץ
          </Chip>
          {(Object.keys(REGIONS) as Region[]).map((r) => (
            <Chip key={r} active={region === r} onClick={() => setRegion(region === r ? null : r)}>
              <MapPin className="h-4 w-4" aria-hidden="true" />
              {REGIONS[r]}
            </Chip>
          ))}
        </div>
      </section>

      {/* ---------- סוג פעילות ---------- */}
      <section aria-labelledby="cat-filter" className="mt-6">
        <h2 id="cat-filter" className="font-bold text-ink-900">
          סוג פעילות
        </h2>
        <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
          <Chip active={!category} onClick={() => setCategory(null)}>
            הכל
          </Chip>
          {(Object.keys(CATEGORIES) as Category[]).map((c) => {
            const C = CATEGORIES[c];
            return (
              <Chip key={c} active={category === c} onClick={() => setCategory(category === c ? null : c)}>
                <C.icon className="h-4 w-4" aria-hidden="true" />
                {C.label}
              </Chip>
            );
          })}
        </div>
      </section>

      {/* ---------- מה עוזר לי ---------- */}
      <section aria-labelledby="needs-filter" className="mt-6">
        <h2 id="needs-filter" className="font-bold text-ink-900">
          מה עוזר לי
          <span className="ms-2 text-sm font-normal text-ink-500">(נראה רק מקומות שעונים על הכל)</span>
        </h2>
        <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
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
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2.5 font-medium transition ${
                  active
                    ? "border-terracotta-700 bg-terracotta-700 text-white"
                    : "border-sand-300 bg-white text-ink-900 hover:border-terracotta-700"
                }`}
              >
                {active ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <N.icon className="h-4 w-4 text-terracotta-700" aria-hidden="true" />
                )}
                {N.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* ---------- תוצאות ---------- */}
      <div className="mt-8 flex items-center justify-between gap-4 border-t border-sand-200 pt-6">
        <p role="status" aria-live="polite" className="text-lg font-semibold text-ink-900">
          {results.length === 0 ? "לא מצאנו חוויות" : `${results.length} חוויות מחכות לך`}
        </p>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setMood(null);
              setCategory(null);
              setRegion(null);
              setNeeds([]);
            }}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 font-medium text-terracotta-600 hover:bg-terracotta-50"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            ניקוי סינון
          </button>
        )}
      </div>

      {results.length > 0 ? (
        <ul className="mt-6 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {results.map((e, i) => (
            <li key={e.id} className="animate-fade-up" style={{ animationDelay: `${i * 50}ms` }}>
              <ExperienceCard experience={e} priority={i < 4} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-8 rounded-3xl border-2 border-dashed border-sand-300 bg-white p-10 text-center">
          <SearchX className="mx-auto h-10 w-10 text-sand-300" aria-hidden="true" />
          <p className="mt-3 text-xl font-bold text-ink-900">עוד אין חוויה שעונה על הכל</p>
          <p className="mt-1 text-ink-700">
            נסו להוריד סינון אחד. ואולי זה הזמן לארח חוויה כזאת בעצמכם?
          </p>
        </div>
      )}
    </>
  );
}
