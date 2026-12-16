"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CalendarDays, Check, MapPin, PartyPopper, Users } from "lucide-react";
import { HOST_IMAGE_CHOICES, places } from "@/lib/data";
import { CATEGORIES, MOODS, NEEDS, PLACE_NEED_IDS, REGIONS, formatDate } from "@/lib/labels";
import { GROUPS, GROUP_TYPES, experienceTags, isShabbatTime } from "@/lib/prefs";
import type { Category, FoodTag, GroupType, Mood } from "@/lib/types";
import { useAddr } from "./Addr";
import { VerifyNotice } from "./VerificationBadge";
import { useMyProfile } from "@/lib/my-profile";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/auth";
import { createExperience } from "@/lib/experiences-db";

const field =
  "mt-1.5 w-full rounded-2xl border border-sand-300 bg-white px-4 py-3 text-ink-900 placeholder:text-ink-500/70 focus:border-terracotta-500";

/** טופס יצירת חוויה. מי שמחובר/ת – נשמר בטבלת experiences ב-Supabase, ומחכה לאישור הצוות */
export default function CreateExperienceForm() {
  const a = useAddr();
  const [me] = useMyProfile();
  const { user } = useUser();
  const live = !!supabase;
  const [needVerify, setNeedVerify] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<"" | "login" | "error">("");
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category>("nature");
  const [moods, setMoods] = useState<Mood[]>(["live"]);
  const [placeId, setPlaceId] = useState(places[0].id);
  const [date, setDate] = useState("2027-01-20");
  const [start, setStart] = useState("16:00");
  const [capacity, setCapacity] = useState(8);
  const [plusOne, setPlusOne] = useState(true);
  const [description, setDescription] = useState("");
  const [image, setImage] = useState(HOST_IMAGE_CHOICES[0].src);
  const [done, setDone] = useState(false);
  // ---- העדפות
  const [shabbat, setShabbat] = useState(isShabbatTime("2027-01-20", "16:00"));
  const [transit, setTransit] = useState(false);
  const [group, setGroup] = useState<GroupType>("mixed");
  const [hasFood, setHasFood] = useState(false);
  const [food, setFood] = useState<FoodTag[]>([]);
  const toggleFood = (t: FoodTag) => setFood((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]));
  const tags = experienceTags({ shabbat, group, food: hasFood ? food : null });

  const place = places.find((p) => p.id === placeId)!;
  const toggleMood = (m: Mood) =>
    setMoods((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]));

  if (done) {
    return (
      <div role="status" className="mx-auto mt-12 max-w-xl rounded-[2rem] bg-white p-10 text-center shadow-xl">
        <PartyPopper className="mx-auto h-14 w-14 text-terracotta-500" aria-hidden="true" />
        <h2 className="mt-4 text-3xl font-extrabold text-ink-900">קיבלנו את החוויה!</h2>
        <p className="mt-2 text-lg text-ink-700">
          &quot;{title || "החוויה החדשה"}&quot; תופיע ברשימה אחרי בדיקה קצרה של הצוות (בדרך כלל תוך יום). {a("תודה שאת/ה מארח/ת.", "תודה שאתם מארחים.")}
        </p>
        {createdId && (
          <Link
            href={`/experiences/${createdId}`}
            className="mt-6 inline-block rounded-full bg-terracotta-500 px-6 py-3 text-lg font-bold text-white shadow-md transition hover:bg-terracotta-600"
          >
            לראות את דף החוויה
          </Link>
        )}
        <br />
        <button
          type="button"
          onClick={() => {
            setDone(false);
            setCreatedId(null);
          }}
          className="mt-6 rounded-full border-2 border-ink-900 px-6 py-3 font-semibold hover:bg-ink-900 hover:text-white"
        >
          ליצור עוד חוויה
        </button>
        <p className="mt-6 text-ink-700">
          כשמשתתפים יצטרפו, בדף הניהול של החוויה יופיעו מי מגיע והאלרגיות שלהם.{" "}
          <Link href="/host/manage/jaffa-cafe" className="font-semibold text-terracotta-700 underline underline-offset-4">
            לדוגמה של דף ניהול
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-[1fr_380px]">
      <form
        className="space-y-8"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          setProblem("");
          if (live && !user) {
            setProblem("login");
            return;
          }
          if (me.verification !== "verified") {
            setNeedVerify(true);
            return;
          }
          if (live) {
            setBusy(true);
            const r = await createExperience({
              title,
              category,
              moods: moods.length ? moods : ["live"],
              placeId,
              date,
              start,
              capacity,
              plusOne,
              description,
              image,
              imageAlt: HOST_IMAGE_CHOICES.find((c) => c.src === image)?.alt ?? "",
              shabbat,
              nearTransit: transit,
              group,
              food: hasFood ? food : null,
            });
            setBusy(false);
            if (!r.ok) {
              if (r.reason === "verify") setNeedVerify(true);
              else setProblem(r.reason);
              return;
            }
            setCreatedId(r.id);
          }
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
            <div role="group" aria-labelledby="mood-label" className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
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
            <span className="font-semibold">{a("ספר/י בכמה משפטים מה עושים", "ספרו בכמה משפטים מה עושים")}</span>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={field}
              placeholder="איך זה מתחיל, מה הקצב, מה הכי כיף בזה..."
            />
          </label>
        </fieldset>

        {/* תמונה */}
        <fieldset className="rounded-3xl border border-sand-200 bg-white p-6">
          <legend className="px-2 text-xl font-bold text-ink-900">תמונה לחוויה</legend>
          <p className="text-ink-700">
            {a(
              "בחר/י תמונה שמרגישה כמו החוויה שלך. (העלאת תמונה משלך תגיע בקרוב.)",
              "בחרו תמונה שמרגישה כמו החוויה שלכם. (העלאת תמונה משלכם תגיע בקרוב.)",
            )}
          </p>
          <div role="radiogroup" aria-label="בחירת תמונה" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {HOST_IMAGE_CHOICES.map((img) => {
              const active = image === img.src;
              return (
                <button
                  key={img.src}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setImage(img.src)}
                  className={`relative aspect-[4/3] overflow-hidden rounded-2xl ring-offset-2 transition ${
                    active ? "ring-4 ring-terracotta-500" : "opacity-85 hover:opacity-100"
                  }`}
                >
                  <Image src={img.src} alt={img.alt} fill sizes="(min-width: 640px) 180px, 45vw" className="object-cover" />
                  {active && (
                    <span className="absolute left-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-terracotta-500 text-white shadow">
                      <Check className="h-4 w-4" aria-hidden="true" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* 2. איפה ומתי */}
        <fieldset className="rounded-3xl border border-sand-200 bg-white p-6">
          <legend className="px-2 text-xl font-bold text-ink-900">2. איפה ומתי?</legend>
          <label className="block">
            <span className="font-semibold">מקום</span>
            <select value={placeId} onChange={(e) => setPlaceId(e.target.value)} className={field}>
              {places.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}, {p.city} ({REGIONS[p.region]})
                </option>
              ))}
            </select>
          </label>
          <div className="mt-4 rounded-2xl bg-sand-100 p-4">
            <p className="font-semibold text-terracotta-700">מה הקהילה אומרת על הנגישות שם:</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {PLACE_NEED_IDS.filter((n) => place.features[n] !== "no").map((n) => (
                <li
                  key={n}
                  className={`rounded-full px-3 py-1 text-sm font-medium ${
                    place.features[n] === "yes" ? "bg-terracotta-100 text-terracotta-700" : "bg-sunset-100 text-terracotta-700"
                  }`}
                >
                  {NEEDS[n].label}
                  {place.features[n] === "partial" && " (חלקית)"}
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="font-semibold">תאריך</span>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (e.target.value) setShabbat(isShabbatTime(e.target.value, start));
                }}
                className={field}
              />
            </label>
            <label className="block">
              <span className="font-semibold">שעת התחלה</span>
              <input
                type="time"
                required
                value={start}
                onChange={(e) => {
                  setStart(e.target.value);
                  if (date) setShabbat(isShabbatTime(date, e.target.value));
                }}
                className={field}
              />
            </label>
            <label className="block">
              <span className="font-semibold">כמה אנשים?</span>
              <input
                type="number"
                min={4}
                max={12}
                required
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                className={field}
              />
            </label>
          </div>
          <p className="mt-2 text-sm text-ink-500">קבוצות קטנות עובדות הכי טוב: 4-12 אנשים.</p>

          <fieldset className="mt-5">
            <legend className="font-semibold">בשבת?</legend>
            <p className="text-sm text-ink-500">סימנו לפי התאריך והשעה. אפשר לשנות.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {[
                { v: false, t: "לא בשבת" },
                { v: true, t: "בשבת" },
              ].map((o) => (
                <Radio key={o.t} name="shabbat" checked={shabbat === o.v} onChange={() => setShabbat(o.v)}>
                  {o.t}
                </Radio>
              ))}
            </div>
          </fieldset>
          <label className="mt-4 flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={transit}
              onChange={(e) => setTransit(e.target.checked)}
              className="h-5 w-5 accent-terracotta-500"
            />
            <span className="font-semibold">קרוב לתחבורה ציבורית</span>
          </label>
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
              <span className="block text-ink-700">משתתפים יוכלו להביא איתם חבר, בן משפחה או מלווה. זו הדרך להצטרף בלי להירשם.</span>
            </span>
          </label>
          <fieldset className="mt-5">
            <legend className="font-semibold">סוג הקבוצה</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {GROUP_TYPES.map((g) => (
                <Radio key={g} name="group" checked={group === g} onChange={() => setGroup(g)}>
                  {g === "families" ? "משפחות עם ילדים" : GROUPS[g].label}
                </Radio>
              ))}
            </div>
          </fieldset>
          <p className="mt-4 rounded-2xl bg-sand-100 p-4 text-ink-900">
            <span className="font-semibold">חשוב לדעת: </span>
            המפגש הראשון עם משתתפים חדשים תמיד בקבוצה ובמקום ציבורי. {a("כדי לארח צריך להיות משתמש/ת מאומת/ת.", "כדי לארח צריך חשבון מאומת.")}
          </p>
        </fieldset>

        {/* 4. אוכל */}
        <fieldset className="rounded-3xl border border-sand-200 bg-white p-6">
          <legend className="px-2 text-xl font-bold text-ink-900">4. יש אוכל?</legend>
          <div className="flex flex-wrap gap-2">
            {[
              { v: false, t: "אין אוכל (אולי רק שתייה)" },
              { v: true, t: "יש אוכל" },
            ].map((o) => (
              <Radio key={o.t} name="hasFood" checked={hasFood === o.v} onChange={() => setHasFood(o.v)}>
                {o.t}
              </Radio>
            ))}
          </div>
          {hasFood && (
            <fieldset className="mt-5">
              <legend className="font-semibold">
                האוכל הוא... <span className="font-normal text-ink-500">(אפשר לסמן כמה)</span>
              </legend>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
                {(
                  [
                    ["kosher", "כשר"],
                    ["vegetarian", "צמחוני"],
                    ["gluten_free", "ללא גלוטן"],
                  ] as [FoodTag, string][]
                ).map(([t, label]) => (
                  <label key={t} className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={food.includes(t)}
                      onChange={() => toggleFood(t)}
                      className="h-5 w-5 accent-terracotta-500"
                    />
                    <span className="font-medium">{label}</span>
                  </label>
                ))}
              </div>
              <p className="mt-3 text-sm text-ink-700">
                {a(
                  "משתתפים עם אלרגיות יופיעו לך בדף הניהול של החוויה, כדי שתוכל/י להתכונן.",
                  "משתתפים עם אלרגיות יופיעו לכם בדף הניהול של החוויה, כדי שתוכלו להתכונן.",
                )}
              </p>
            </fieldset>
          )}
        </fieldset>

        <button
          type="submit"
          disabled={busy}
          aria-busy={busy}
          className="w-full rounded-full bg-terracotta-500 px-6 py-4 text-lg font-bold text-white shadow-md transition hover:bg-terracotta-600 disabled:opacity-70 sm:w-auto sm:px-12"
        >
          {busy ? "שולחים..." : "פרסום החוויה"}
        </button>
        {needVerify && me.verification !== "verified" && <VerifyNotice status={me.verification} action="אירוח חוויה" />}
        <div role="alert">
          {problem === "login" && (
            <div className="rounded-2xl bg-sand-100 p-4 text-ink-900">
              <p className="font-semibold">כדי לארח צריך להתחבר. זה לוקח פחות מדקה.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  href="/login"
                  className="rounded-full bg-terracotta-500 px-5 py-2.5 font-bold text-white transition hover:bg-terracotta-600"
                >
                  התחברות
                </Link>
                <Link
                  href="/signup"
                  className="rounded-full border-2 border-ink-900 px-5 py-2 font-semibold transition hover:bg-white"
                >
                  הצטרפות
                </Link>
              </div>
            </div>
          )}
          {problem === "error" && (
            <p className="rounded-2xl bg-terracotta-100 p-4 font-semibold text-terracotta-700">
              {a("החוויה לא נשמרה. כדאי לבדוק שכל השדות מלאים ולנסות שוב בעוד רגע.")}
            </p>
          )}
        </div>
      </form>

      {/* ---------- תצוגה מקדימה ---------- */}
      <aside className="lg:sticky lg:top-24 lg:self-start" aria-label="תצוגה מקדימה">
        <p className="mb-3 font-semibold text-ink-500">ככה זה ייראה:</p>
        <div className="overflow-hidden rounded-3xl bg-white shadow-xl">
          <div className="relative aspect-[4/3]">
            <Image
              src={image}
              alt={HOST_IMAGE_CHOICES.find((c) => c.src === image)?.alt ?? "התמונה שנבחרה לחוויה"}
              fill
              sizes="380px" className="object-cover" />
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
            {tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {tags.map((t) => (
                  <span key={t} className="rounded-full bg-sand-100 px-2.5 py-0.5 text-sm font-semibold text-ink-700">
                    {t}
                  </span>
                ))}
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {moods.map((m) => (
                <span key={m} className="rounded-full bg-terracotta-100 px-2.5 py-0.5 text-sm font-medium text-terracotta-700">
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

/** כפתור רדיו בצורת "גלולה" */
function Radio({
  name,
  checked,
  onChange,
  children,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  children: React.ReactNode;
}) {
  return (
    <label
      className={`cursor-pointer rounded-full border-2 px-4 py-2 font-semibold transition focus-within:outline focus-within:outline-3 focus-within:outline-terracotta-700 ${
        checked ? "border-terracotta-700 bg-terracotta-700 text-white" : "border-sand-300 bg-white hover:border-terracotta-700"
      }`}
    >
      <input type="radio" name={name} checked={checked} onChange={onChange} className="sr-only" />
      {children}
    </label>
  );
}
