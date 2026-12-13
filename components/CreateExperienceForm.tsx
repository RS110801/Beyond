"use client";

import { useState } from "react";
import Image from "next/image";
import { CalendarDays, Check, MapPin, PartyPopper, Users } from "lucide-react";
import { places } from "@/lib/data";
import { CATEGORIES, MOODS, NEEDS, NEED_IDS, formatDate } from "@/lib/labels";
import type { Category, Mood } from "@/lib/types";

const field =
  "mt-1.5 w-full rounded-2xl border border-sand-300 bg-white px-4 py-3 text-ink-900 placeholder:text-ink-500/70 focus:border-terracotta-500";

/** טופס יצירת חוויה. בשלב 4 זה יישמר בטבלת experiences */
export default function CreateExperienceForm() {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category>("nature");
  const [moods, setMoods] = useState<Mood[]>(["live"]);
  const [placeId, setPlaceId] = useState(places[0].id);
  const [date, setDate] = useState("2027-01-15");
  const [start, setStart] = useState("16:00");
  const [capacity, setCapacity] = useState(8);
  const [plusOne, setPlusOne] = useState(true);
  const [description, setDescription] = useState("");
  const [done, setDone] = useState(false);

  const place = places.find((p) => p.id === placeId)!;
  const toggleMood = (m: Mood) =>
    setMoods((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]));

  if (done) {
    return (
      <div role="status" className="mx-auto mt-12 max-w-xl rounded-[2rem] bg-white p-10 text-center shadow-xl">
        <PartyPopper className="mx-auto h-14 w-14 text-terracotta-500" aria-hidden="true" />
        <h2 className="mt-4 text-3xl font-extrabold text-ink-900">החוויה שלך באוויר!</h2>
        <p className="mt-2 text-lg text-ink-700">
          &quot;{title || "החוויה החדשה"}&quot; תופיע ברשימה אחרי בדיקה קצרה של הצוות (בדרך כלל תוך יום). תודה שאת/ה
          מארח/ת.
        </p>
        <button
          type="button"
          onClick={() => setDone(false)}
          className="mt-6 rounded-full border-2 border-ink-900 px-6 py-3 font-semibold hover:bg-ink-900 hover:text-white"
        >
          ליצור עוד חוויה
        </button>
      </div>
    );
  }

  return (
    <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_380px]">
      <form
        className="space-y-8"
        onSubmit={(e) => {
          e.preventDefault();
          setDone(true);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      >
        {/* 1. מה עושים */}
        <fieldset className="rounded-3xl border border-sand-200 bg-white p-6">
          <legend className="px-2 text-xl font-bold text-ink-900">1. מה עושים?</legend>
          <label className="block">
            <span className="font-semibold">שם החוויה</span>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={field}
              placeholder="למשל: זריחה ופיתה במכתש"
            />
          </label>
          <div className="mt-5">
            <span id="cat-label" className="font-semibold">
              סוג פעילות
            </span>
            <div role="radiogroup" aria-labelledby="cat-label" className="mt-2 flex flex-wrap gap-2">
              {(Object.keys(CATEGORIES) as Category[]).map((c) => {
                const C = CATEGORIES[c];
                const active = category === c;
                return (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setCategory(c)}
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 font-medium transition ${
                      active ? "border-ink-900 bg-ink-900 text-white" : "border-sand-300 hover:border-ink-900"
                    }`}
                  >
                    <C.icon className="h-4 w-4" aria-hidden="true" />
                    {C.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="mt-5">
            <span id="mood-label" className="font-semibold">
              למי זה מתאים? <span className="font-normal text-ink-500">(אפשר לבחור כמה)</span>
            </span>
            <div role="group" aria-labelledby="mood-label" className="mt-2 grid gap-2 sm:grid-cols-3">
              {(Object.keys(MOODS) as Mood[]).map((m) => {
                const active = moods.includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleMood(m)}
                    className={`flex items-center gap-2 rounded-2xl border-2 p-3 font-semibold transition ${
                      active ? "border-terracotta-500 bg-terracotta-50" : "border-sand-200 hover:border-sand-300"
                    }`}
                  >
                    {active && <Check className="h-4 w-4 text-terracotta-600" aria-hidden="true" />}
                    {MOODS[m].label}
                  </button>
                );
              })}
            </div>
          </div>
          <label className="mt-5 block">
            <span className="font-semibold">ספרו בכמה משפטים מה עושים</span>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={field}
              placeholder="איך זה מתחיל, מה הקצב, מה הכי כיף בזה..."
            />
          </label>
        </fieldset>

        {/* 2. איפה ומתי */}
        <fieldset className="rounded-3xl border border-sand-200 bg-white p-6">
          <legend className="px-2 text-xl font-bold text-ink-900">2. איפה ומתי?</legend>
          <label className="block">
            <span className="font-semibold">מקום</span>
            <select value={placeId} onChange={(e) => setPlaceId(e.target.value)} className={field}>
              {places.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}, {p.city}
                </option>
              ))}
            </select>
          </label>
          <div className="mt-4 rounded-2xl bg-olive-50 p-4">
            <p className="font-semibold text-olive-700">מה הקהילה אומרת על הנגישות שם:</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {NEED_IDS.filter((n) => place.features[n] !== "no").map((n) => (
                <li
                  key={n}
                  className={`rounded-full px-3 py-1 text-sm font-medium ${
                    place.features[n] === "yes" ? "bg-olive-100 text-olive-700" : "bg-sunset-100 text-terracotta-700"
                  }`}
                >
                  {NEEDS[n].label}
                  {place.features[n] === "partial" && " (חלקית)"}
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="font-semibold">תאריך</span>
              <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={field} />
            </label>
            <label className="block">
              <span className="font-semibold">שעת התחלה</span>
              <input type="time" required value={start} onChange={(e) => setStart(e.target.value)} className={field} />
            </label>
            <label className="block">
              <span className="font-semibold">כמה אנשים?</span>
              <input
                type="number"
                min={3}
                max={14}
                required
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                className={field}
              />
            </label>
          </div>
          <p className="mt-2 text-sm text-ink-500">קבוצות קטנות עובדות הכי טוב: בין 4 ל-12 אנשים.</p>
        </fieldset>

        {/* 3. אנשים */}
        <fieldset className="rounded-3xl border border-sand-200 bg-white p-6">
          <legend className="px-2 text-xl font-bold text-ink-900">3. מי מגיע?</legend>
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={plusOne}
              onChange={(e) => setPlusOne(e.target.checked)}
              className="mt-1 h-5 w-5 accent-terracotta-500"
            />
            <span>
              <span className="font-semibold">לאפשר פלוס אחד</span>
              <span className="block text-ink-700">משתתפים יוכלו להביא חבר, בן משפחה או מלווה.</span>
            </span>
          </label>
          <p className="mt-4 rounded-2xl bg-sky-50 p-4 text-ink-900">
            <span className="font-semibold">חשוב לדעת: </span>
            המפגש הראשון של כל משתתף/ת תמיד בקבוצה ובמקום ציבורי. כדי לארח צריך להיות משתמש/ת מאומת/ת.
          </p>
        </fieldset>

        <button
          type="submit"
          className="w-full rounded-full bg-terracotta-500 px-6 py-4 text-lg font-bold text-white shadow-md transition hover:bg-terracotta-600 sm:w-auto sm:px-12"
        >
          פרסום החוויה
        </button>
      </form>

      {/* ---------- תצוגה מקדימה ---------- */}
      <aside className="lg:sticky lg:top-24 lg:self-start" aria-label="תצוגה מקדימה">
        <p className="mb-3 font-semibold text-ink-500">ככה זה ייראה:</p>
        <div className="overflow-hidden rounded-3xl bg-white shadow-xl">
          <div className="relative aspect-[4/3]">
            <Image src={place.image} alt="" fill sizes="380px" className="object-cover" />
            <span className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1.5 text-sm font-semibold">
              {CATEGORIES[category].label}
            </span>
          </div>
          <div className="p-5">
            <p className="flex items-center gap-1 text-sm text-ink-500">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              {place.name} · {place.city}
            </p>
            <p className="mt-1 text-lg font-bold text-ink-900">{title || "שם החוויה שלך"}</p>
            <p className="mt-1.5 flex items-center gap-1.5 text-ink-700">
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              {date ? formatDate(date, "short") : "תאריך"} · {start}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-ink-700">
              <Users className="h-4 w-4" aria-hidden="true" />
              עד {capacity} אנשים{plusOne ? " · פלוס אחד" : ""}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {moods.map((m) => (
                <span key={m} className="rounded-full bg-sky-100 px-2.5 py-0.5 text-sm font-medium text-sky-700">
                  {MOODS[m].label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
