"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ChevronDown, MapPin, RotateCcw, SearchX, SlidersHorizontal, Sparkles } from "lucide-react";
import ExperienceCard from "./ExperienceCard";
import { getPlace } from "@/lib/data";
import { useAllExperiences } from "@/lib/experiences-db";
import { CATEGORIES, MOODS, NEEDS, NEED_IDS, REGIONS, meetsNeed } from "@/lib/labels";
import { readProfile } from "@/lib/my-profile";
import {
  FOOD,
  FOOD_TAGS,
  GROUPS,
  GROUP_TYPES,
  WHEN,
  WHEN_IDS,
  filtersFromPrefs,
  matchesMore,
  type WhenId,
} from "@/lib/prefs";
import type { Category, FoodTag, GroupType, Mood, NeedId, Region } from "@/lib/types";

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

/** כפתור קטן לבחירה מרובה בתוך "עוד העדפות" */
function Pick({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 font-medium transition ${
        active
          ? "border-terracotta-700 bg-terracotta-700 text-white"
          : "border-sand-300 bg-white text-ink-900 hover:border-terracotta-700"
      }`}
    >
      {active && <Check className="h-4 w-4" aria-hidden="true" />}
      {children}
    </button>
  );
}

function MoreGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="font-semibold text-ink-900">{title}</legend>
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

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
  // בחירה מרובה. רשימה ריקה = "הכל" / "כל הארץ"
  const [categories, setCategories] = useState<Category[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [needs, setNeeds] = useState<NeedId[]>([]);
  // ---- עוד העדפות
  const [when, setWhen] = useState<WhenId[]>([]);
  const [food, setFood] = useState<FoodTag[]>([]);
  const [groups, setGroups] = useState<GroupType[]>([]);
  const [transit, setTransit] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  /** הסינון הופעל אוטומטית מההעדפות שבפרופיל */
  const [auto, setAuto] = useState(false);

  // פעם אחת, כשהדף נפתח: מפעילים את ההעדפות מהפרופיל
  useEffect(() => {
    const f = filtersFromPrefs(readProfile().prefs);
    if (f.when.length || f.food.length || f.groups.length) {
      setWhen(f.when);
      setFood(f.food);
      setGroups(f.groups);
      setAuto(true);
    }
  }, []);

  const clearMore = () => {
    setWhen([]);
    setFood([]);
    setGroups([]);
    setTransit(false);
    setAuto(false);
  };
  const moreCount = when.length + food.length + groups.length + (transit ? 1 : 0);
  const autoText = [
    ...when.map((w) => WHEN[w]),
    ...food.map((t) => FOOD[t].filter),
    ...groups.map((g) => GROUPS[g].label),
  ].join(", ");

  const toggleNeed = (n: NeedId) =>
    setNeeds((cur) => (cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n]));

  // חוויות לדוגמה + חוויות שנוצרו באתר ואושרו
  const experiences = useAllExperiences();
  // כל הסינונים חוץ מ"עוד העדפות" – כדי לדעת כמה חוויות הוסתרו בגלל ההעדפות
  const basic = useMemo(
    () =>
      experiences
        .filter((e) => !mood || e.moods.includes(mood))
        .filter((e) => categories.length === 0 || categories.includes(e.category))
        .filter((e) => regions.length === 0 || regions.includes(getPlace(e.placeId).region))
        .filter((e) => {
          const place = getPlace(e.placeId);
          return needs.every((n) => meetsNeed(e, place, n));
        })
        .sort((a, b) => a.date.localeCompare(b.date)),
    [experiences, mood, categories, regions, needs],
  );
  const results = useMemo(
    () => basic.filter((e) => matchesMore(e, { when, food, groups, transit })),
    [basic, when, food, groups, transit],
  );
  const hiddenByPrefs = auto ? basic.length - results.length : 0;

  const hasFilters = mood || categories.length > 0 || regions.length > 0 || needs.length > 0 || moreCount > 0;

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
          <span className="ms-2 text-sm font-normal text-ink-500">(אפשר לבחור כמה)</span>
        </h2>
        <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
          <Chip active={regions.length === 0} onClick={() => setRegions([])}>
            כל הארץ
          </Chip>
          {(Object.keys(REGIONS) as Region[]).map((r) => (
            <Chip key={r} active={regions.includes(r)} onClick={() => setRegions(toggle(regions, r))}>
              {regions.includes(r) ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <MapPin className="h-4 w-4" aria-hidden="true" />
              )}
              {REGIONS[r]}
            </Chip>
          ))}
        </div>
      </section>

      {/* ---------- סוג פעילות ---------- */}
      <section aria-labelledby="cat-filter" className="mt-6">
        <h2 id="cat-filter" className="font-bold text-ink-900">
          סוג פעילות
          <span className="ms-2 text-sm font-normal text-ink-500">(אפשר לבחור כמה)</span>
        </h2>
        <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
          <Chip active={categories.length === 0} onClick={() => setCategories([])}>
            הכל
          </Chip>
          {(Object.keys(CATEGORIES) as Category[]).map((c) => {
            const C = CATEGORIES[c];
            return (
              <Chip key={c} active={categories.includes(c)} onClick={() => setCategories(toggle(categories, c))}>
                {categories.includes(c) ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <C.icon className="h-4 w-4" aria-hidden="true" />
                )}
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

      {/* ---------- עוד העדפות ---------- */}
      <section aria-labelledby="more-filter" className="mt-6">
        <h2 id="more-filter">
          <button
            type="button"
            aria-expanded={moreOpen}
            aria-controls="more-panel"
            onClick={() => setMoreOpen((o) => !o)}
            className="inline-flex items-center gap-2 rounded-full border border-sand-300 bg-white px-4 py-2.5 font-bold text-ink-900 transition hover:border-ink-900"
          >
            <SlidersHorizontal className="h-4 w-4 text-terracotta-600" aria-hidden="true" />
            עוד העדפות
            {moreCount > 0 && (
              <span className="rounded-full bg-terracotta-700 px-2 py-0.5 text-sm text-white">{moreCount}</span>
            )}
            <ChevronDown className={`h-4 w-4 transition ${moreOpen ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
        </h2>

        {auto && (
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-terracotta-50 px-4 py-3 ring-1 ring-terracotta-100">
            <Sparkles className="h-5 w-5 shrink-0 text-terracotta-600" aria-hidden="true" />
            <p className="min-w-0 flex-1 text-ink-900">
              <span className="font-semibold">סיננו לפי ההעדפות שבפרופיל שלך: </span>
              {autoText}
            </p>
            <button
              type="button"
              onClick={clearMore}
              className="rounded-full px-3 py-1.5 font-semibold text-terracotta-700 underline underline-offset-4 hover:bg-white"
            >
              ביטול הסינון
            </button>
          </div>
        )}

        {moreOpen && (
          <div id="more-panel" className="mt-3 space-y-5 rounded-3xl border border-sand-200 bg-white p-5">
            <MoreGroup title="מתי">
              {WHEN_IDS.map((w) => (
                <Pick key={w} active={when.includes(w)} onClick={() => setWhen(toggle(when, w))}>
                  {WHEN[w]}
                </Pick>
              ))}
            </MoreGroup>
            <MoreGroup title="אוכל">
              {FOOD_TAGS.map((t) => (
                <Pick key={t} active={food.includes(t)} onClick={() => setFood(toggle(food, t))}>
                  {FOOD[t].filter}
                </Pick>
              ))}
            </MoreGroup>
            <p className="-mt-3 text-sm text-ink-500">חוויות בלי אוכל מופיעות תמיד.</p>
            <MoreGroup title="מי בקבוצה">
              {GROUP_TYPES.map((g) => (
                <Pick key={g} active={groups.includes(g)} onClick={() => setGroups(toggle(groups, g))}>
                  {GROUPS[g].label}
                </Pick>
              ))}
              <Pick active={groups.length === 0} onClick={() => setGroups([])}>
                לא משנה
              </Pick>
            </MoreGroup>
            <MoreGroup title="הגעה">
              <Pick active={transit} onClick={() => setTransit(!transit)}>
                קרוב לתחבורה ציבורית
              </Pick>
            </MoreGroup>
          </div>
        )}
      </section>

      {/* ---------- תוצאות ---------- */}
      <div className="mt-8 flex items-center justify-between gap-4 border-t border-sand-200 pt-6">
        <p role="status" aria-live="polite" className="text-lg font-semibold text-ink-900">
          {results.length === 0 ? "לא מצאנו חוויות" : `${results.length} חוויות מחכות לך`}
          {hiddenByPrefs > 0 && (
            <span className="mt-1 block text-base font-normal text-ink-700">
              {hiddenByPrefs === 1 ? "חוויה אחת מוסתרת" : `${hiddenByPrefs} חוויות מוסתרות`} לפי ההעדפות שלך ·{" "}
              <button
                type="button"
                onClick={clearMore}
                className="font-semibold text-terracotta-700 underline underline-offset-4 hover:text-terracotta-600"
              >
                להציג בכל זאת
              </button>
            </span>
          )}
        </p>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setMood(null);
              setCategories([]);
              setRegions([]);
              setNeeds([]);
              clearMore();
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
