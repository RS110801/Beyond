"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BadgeCheck,
  CalendarDays,
  Eye,
  EyeOff,
  LogOut,
  Megaphone,
  Pencil,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserPlus,
} from "lucide-react";
import Avatar from "./Avatar";
import SupportLink from "./SupportLink";
import Kindred from "./Kindred";
import FeedbackPrompt from "./FeedbackPrompt";
import { VerificationBadge } from "./VerificationBadge";
import {
  AddressPicker,
  InterestPicker,
  NeedPicker,
  PhotoPicker,
  PrefsPicker,
  RegionPicker,
  StoryPicker,
  fieldCls,
} from "./ProfileFields";
import { addr } from "@/lib/address";
import { experiences, getPlace } from "@/lib/data";
import { EMPTY_PREFS, GROUPS } from "@/lib/prefs";
import { INTERESTS, MOODS, NEEDS, REGIONS, STORY_OPTIONS, formatDate, storyVisibleTo } from "@/lib/labels";
import { MY_HOSTED, MY_PAST, MY_UPCOMING_IDS, useMyProfile } from "@/lib/my-profile";
import { signOut, useUser } from "@/lib/auth";
import { useMyHosted, useMyJoinedExperiences, type ExperienceStatus } from "@/lib/experiences-db";
import { supabase } from "@/lib/supabase";
import type { Experience, Mood, MyProfile, StoryVisibility } from "@/lib/types";

type Mode = "view" | "edit" | "public";

const card = "rounded-3xl border border-sand-200 bg-white p-6";

function SectionTitle({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="text-2xl font-bold text-ink-900">
      {children}
    </h2>
  );
}

const HOSTED_STATUS: Record<ExperienceStatus, string> = {
  pending: "מחכה לאישור",
  published: "פורסמה",
  cancelled: "בוטלה",
};

/** הפרופיל שלי: צפייה, עריכה, ו"איך אחרים רואים אותי". מי שמחובר/ת – נשמר ב-Supabase */
export default function ProfileView() {
  const [profile, save] = useMyProfile();
  const a = (t: string) => addr(t, profile.address);
  const [mode, setMode] = useState<Mode>("view");
  const [draft, setDraft] = useState<MyProfile>(profile);
  const [saved, setSaved] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  // מי שמחובר/ת: החוויות שאירחתי או שאני מארח/ת באמת (מהשרת)
  const myHosted = useMyHosted();
  const hosted: { key: string; title: string; date: string; note: string; href?: string }[] = myHosted
    ? myHosted.map((h) => ({
        key: h.experience.id,
        title: h.experience.title,
        date: h.experience.date,
        note: HOSTED_STATUS[h.status],
        href: `/experiences/${h.experience.id}`,
      }))
    : profile.fresh
      ? []
      : MY_HOSTED.map((x) => ({ key: x.title + x.date, title: x.title, date: x.date, note: `${x.guests} משתתפים` }));
  // מי שמחובר/ת: החוויות שהצטרפתי אליהן באמת (מהשרת)
  // (כולל חוויות שנוצרו באתר, וכאלה שהמארח/ת ביטל/ה – כדי שיהיה ברור שבוטלו)
  const joined = useMyJoinedExperiences();
  const today = new Date().toISOString().slice(0, 10);
  const upcoming: (Experience & { cancelled?: boolean })[] = joined
    ? joined
        .filter((j) => j.experience.date >= today)
        .map((j) => ({ ...j.experience, cancelled: j.status === "cancelled" }))
        .sort((x, y) => x.date.localeCompare(y.date))
    : profile.fresh
      ? []
      : experiences.filter((e) => MY_UPCOMING_IDS.includes(e.id));
  // חוויות שהשתתפתי בהן (עברו ולא בוטלו) – מהשרת, או מהדוגמה
  const joinedPast = joined
    ? joined
        .filter((j) => j.experience.date < today && j.status !== "cancelled")
        .map((j) => j.experience)
        .sort((x, y) => y.date.localeCompare(x.date))
    : [];
  const past = joined
    ? joinedPast.map((e) => ({ title: e.title, place: getPlace(e.placeId)?.name ?? "", date: e.date }))
    : profile.fresh
      ? []
      : MY_PAST;

  const switchTo = (m: Mode) => {
    if (m === "edit") setDraft(profile);
    setSaved(false);
    setMode(m);
  };

  useEffect(() => {
    topRef.current?.focus();
    window.scrollTo({ top: 0 });
  }, [mode]);

  // ---------------------------------------------------------------- עריכה
  if (mode === "edit") {
    const set = (patch: Partial<MyProfile>) => setDraft({ ...draft, ...patch });
    const ad = (t: string) => addr(t, draft.address);
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSaveFailed(false);
          save({ ...draft, name: draft.name.trim() || profile.name }).then((ok) => {
            if (!ok) {
              setSaved(false);
              setSaveFailed(true);
            }
          });
          setMode("view");
          setSaved(true);
        }}
      >
        <div ref={topRef} tabIndex={-1} className="outline-none">
          <button
            type="button"
            onClick={() => switchTo("view")}
            className="inline-flex items-center gap-1.5 rounded-full py-2 pe-3 font-medium text-ink-700 hover:text-terracotta-600"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            חזרה לפרופיל בלי לשמור
          </button>
          <h1 className="mt-2 text-4xl font-extrabold text-ink-900">עריכת הפרופיל</h1>
          <p className="mt-2 text-lg text-ink-700">משנים מה שרוצים, ושומרים פעם אחת למטה.</p>
        </div>

        <div className="mt-8 space-y-6">
          <section aria-labelledby="e-basic" className={`${card} space-y-6`}>
            <SectionTitle id="e-basic">קצת עליי</SectionTitle>
            <label className="block">
              <span className="font-semibold">שם</span>
              <input value={draft.name} onChange={(e) => set({ name: e.target.value })} className={fieldCls} />
            </label>
            <AddressPicker value={draft.address ?? "x"} onChange={(address) => set({ address })} />
            <RegionPicker value={draft.region} onChange={(region) => set({ region })} address={draft.address} />
            <PhotoPicker name={draft.name} photo={draft.photo} onChange={(photo) => set({ photo })} />
          </section>

          <section aria-labelledby="e-love" className={card}>
            <SectionTitle id="e-love">{ad("מה אני אוהב/ת")}</SectionTitle>
            <div className="mt-4">
              <InterestPicker value={draft.interests} onChange={(interests) => set({ interests })} />
            </div>
          </section>

          <section aria-labelledby="e-mood" className={card}>
            <SectionTitle id="e-mood">בדרך כלל בא לי...</SectionTitle>
            <div className="mt-4 flex flex-wrap gap-2">
              {(Object.keys(MOODS) as Mood[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={draft.mood === m}
                  onClick={() => set({ mood: m })}
                  className={`rounded-full border-2 px-5 py-2.5 font-semibold transition ${
                    draft.mood === m
                      ? "border-ink-900 bg-ink-900 text-white"
                      : "border-sand-300 bg-white hover:border-ink-900"
                  }`}
                >
                  {MOODS[m].label}
                </button>
              ))}
            </div>
          </section>

          <section aria-labelledby="e-needs" className={card}>
            <SectionTitle id="e-needs">מה עוזר לי</SectionTitle>
            <p className="mt-1 text-ink-700">
              לא שואלים מה קרה לך. רק מה עוזר לך ליהנות. זה לא מופיע בפרופיל הציבורי.
            </p>
            <div className="mt-4">
              <NeedPicker value={draft.needs} onChange={(needs) => set({ needs })} />
            </div>
            <SupportLink className="mt-5" />
          </section>

          <section aria-labelledby="e-prefs" className={card}>
            <SectionTitle id="e-prefs">ההעדפות שלי</SectionTitle>
            <p className="mt-1 text-ink-700">לפי זה נסנן לך את החוויות. תמיד אפשר לבטל את הסינון בדף החוויות.</p>
            <div className="mt-4">
              <PrefsPicker value={draft.prefs ?? EMPTY_PREFS} onChange={(prefs) => set({ prefs })} address={draft.address} />
            </div>
          </section>

          <section aria-labelledby="e-story" className={card}>
            <SectionTitle id="e-story">הסיפור שלי: מי יודע?</SectionTitle>
            <div className="mt-4">
              <StoryPicker
                value={draft.storyVisibility}
                story={draft.story}
                onChange={(storyVisibility) => set({ storyVisibility })}
                onStory={(story) => set({ story })}
                address={draft.address}
              />
            </div>
          </section>

          <section aria-labelledby="e-plus" className={card}>
            <SectionTitle id="e-plus">הפלוס אחד שלי</SectionTitle>
            <p className="mt-1 text-ink-700">
              מי שמגיע איתך בדרך כלל: חבר או חברה, בן או בת משפחה, או מלווה. בני משפחה וחברים מגיעים לחוויות רק כפלוס אחד
              שלך.
            </p>
            <label className="mt-4 flex items-center gap-3">
              <input
                type="checkbox"
                checked={draft.plusOne !== null}
                onChange={(e) => set({ plusOne: e.target.checked ? { name: "", relation: "" } : null })}
                className="h-5 w-5 accent-terracotta-500"
              />
              <span className="font-semibold">יש לי פלוס אחד קבוע</span>
            </label>
            {draft.plusOne && (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="font-semibold">שם</span>
                  <input
                    value={draft.plusOne.name}
                    onChange={(e) => set({ plusOne: { ...draft.plusOne!, name: e.target.value } })}
                    className={fieldCls}
                  />
                </label>
                <label className="block">
                  <span className="font-semibold">מי זה בשבילך?</span>
                  <input
                    value={draft.plusOne.relation}
                    onChange={(e) => set({ plusOne: { ...draft.plusOne!, relation: e.target.value } })}
                    className={fieldCls}
                    placeholder="אחותי, חבר מהצבא, מלווה..."
                  />
                </label>
              </div>
            )}
          </section>
        </div>

        {/* כפתור שמירה אחד, בסוף. לא צף ולא מסתיר כלום */}
        <div className="mt-10 flex flex-col gap-3 border-t border-sand-200 pt-8 sm:flex-row sm:items-center">
          <button
            type="submit"
            className="w-full rounded-full bg-terracotta-500 px-10 py-4 text-lg font-bold text-white shadow-md transition hover:bg-terracotta-600 sm:w-auto"
          >
            שמירת השינויים
          </button>
          <button
            type="button"
            onClick={() => switchTo("view")}
            className="w-full rounded-full px-6 py-4 font-semibold text-ink-700 hover:bg-sand-100 sm:w-auto"
          >
            ביטול
          </button>
        </div>
      </form>
    );
  }

  // ---------------------------------------------------------------- איך אחרים רואים אותי
  if (mode === "public") return <PublicPreview profile={profile} onBack={() => switchTo("view")} topRef={topRef} />;

  // ---------------------------------------------------------------- צפייה
  const badges = [
    { on: profile.verification === "verified", icon: BadgeCheck, t: a("מאומת/ת"), d: a("אומת/ה כפצוע/ת צה\"ל"), cls: "bg-terracotta-100 text-terracotta-700" },
    { on: hosted.length > 0, icon: Megaphone, t: a("מארח/ת"), d: a("אירח/ה חוויה"), cls: "bg-terracotta-100 text-terracotta-700" },
    { on: past.length >= 5, icon: Award, t: a("השתתף/ה ב-5 חוויות"), d: "חלק מהקהילה", cls: "bg-terracotta-100 text-terracotta-700" },
  ];
  const mood = MOODS[profile.mood];
  const story = STORY_OPTIONS[profile.storyVisibility];

  return (
    <div>
      <p role="status" aria-live="polite">
        {saved && (
          <span className="mb-4 inline-block rounded-full bg-terracotta-100 px-4 py-2 font-semibold text-terracotta-700">
            נשמר! ✓
          </span>
        )}
        {saveFailed && (
          <span className="mb-4 block rounded-2xl border border-terracotta-500 bg-terracotta-100 p-4 font-semibold text-terracotta-700">
            השינויים נשמרו במכשיר הזה, אבל לא הגיעו לשרת. כדאי לבדוק את החיבור לאינטרנט ולשמור שוב.
          </span>
        )}
      </p>

      {/* ---------- כרטיס עליון ---------- */}
      <div
        ref={topRef}
        tabIndex={-1}
        className="flex flex-col items-center gap-6 rounded-[2rem] bg-gradient-to-l from-sand-100 to-sunset-100 p-8 text-center outline-none md:flex-row md:text-start"
      >
        <Avatar name={profile.name} src={profile.photo} size="xl" className="ring-8 ring-white" />
        <div className="min-w-0 flex-1">
          <h1 className="flex flex-wrap items-center justify-center gap-2 text-3xl font-extrabold text-ink-900 md:justify-start md:text-4xl">
            {profile.name}
            <VerificationBadge status={profile.verification} />
            {profile.verification !== "verified" && (
              <Link
                href="/verify"
                className="rounded-full px-2 py-1 text-base font-semibold text-terracotta-600 underline underline-offset-4 hover:text-terracotta-700"
              >
                {profile.verification === "pending" ? "לפרטים" : "לאימות"}
              </Link>
            )}
          </h1>
          <p className="mt-2 text-lg font-medium text-ink-900">
            {REGIONS[profile.region]} · {a("חבר/ה")} ב-BEYOND מאז {profile.since}
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => switchTo("edit")}
            className="inline-flex items-center gap-2 rounded-full bg-ink-900 px-5 py-3 font-semibold text-white transition hover:bg-ink-700"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            עריכת הפרופיל
          </button>
          <button
            type="button"
            onClick={() => switchTo("public")}
            className="inline-flex items-center gap-2 rounded-full border-2 border-ink-900 bg-white px-5 py-2.5 font-semibold text-ink-900 transition hover:bg-sand-50"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            איך אחרים רואים אותי
          </button>
        </div>
      </div>

      {/* ---------- תגים ---------- */}
      <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="התגים שלי">
        {badges.map((b) => (
          <li
            key={b.t}
            className={`flex items-center gap-3 rounded-2xl p-4 ${b.on ? b.cls : "bg-sand-50 text-ink-500"}`}
          >
            <b.icon className="h-7 w-7 shrink-0" aria-hidden="true" />
            <span>
              <span className="block font-bold">{b.t}</span>
              <span className="block text-sm">{b.on ? b.d : "עוד לא, אבל בדרך"}</span>
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* ---------- מה אני אוהב/ת ---------- */}
        <section aria-labelledby="love-title" className={card}>
          <SectionTitle id="love-title">{a("מה אני אוהב/ת")}</SectionTitle>
          {profile.interests.length > 0 ? (
            <ul className="mt-4 flex flex-wrap gap-2">
              {profile.interests.map((i) => (
                <li key={i} className={`rounded-full px-4 py-2 font-semibold ${INTERESTS[i].cls}`}>
                  {INTERESTS[i].label}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-ink-500">עוד לא בחרת. אפשר להוסיף בעריכה.</p>
          )}
        </section>

        {/* ---------- בדרך כלל בא לי ---------- */}
        <section aria-labelledby="mood-title" className={card}>
          <SectionTitle id="mood-title">בדרך כלל בא לי</SectionTitle>
          <Link
            href={`/experiences?mood=${profile.mood}`}
            className="group mt-4 flex items-center gap-4 rounded-2xl bg-sand-50 p-3 transition hover:bg-sand-100"
          >
            <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl">
              <Image src={mood.image} alt={mood.imageAlt} fill sizes="64px" className="object-cover" />
            </span>
            <span>
              <span className="flex items-center gap-1.5 text-lg font-bold text-ink-900">
                <mood.icon className="h-5 w-5 text-terracotta-500" aria-hidden="true" />
                {mood.label}
              </span>
              <span className="block text-ink-700">{mood.description}</span>
            </span>
          </Link>
        </section>

        {/* ---------- מה עוזר לי ---------- */}
        <section aria-labelledby="needs-title" className={card}>
          <SectionTitle id="needs-title">מה עוזר לי</SectionTitle>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-500">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            {a("רק את/ה, ומארחי חוויות שהצטרפת אליהן, רואים את זה.")}
          </p>
          {profile.needs.length > 0 ? (
            <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {profile.needs.map((n) => {
                const N = NEEDS[n];
                return (
                  <li key={n} className="flex items-center gap-2.5 text-ink-900">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-terracotta-100 text-terracotta-700">
                      <N.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    {N.label}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-3 text-ink-500">לא סימנת כלום. זה בסדר גמור.</p>
          )}
          <SupportLink className="mt-5" />
        </section>

        {/* ---------- ההעדפות שלי ---------- */}
        <PrefsSummary profile={profile} a={a} />

        {/* ---------- הסיפור שלי ---------- */}
        <section aria-labelledby="story-title" className={card}>
          <SectionTitle id="story-title">הסיפור שלי</SectionTitle>
          <p className="mt-3 flex items-center gap-2 rounded-2xl bg-sand-100 px-4 py-3 font-semibold text-ink-900">
            <story.icon className="h-5 w-5 shrink-0 text-terracotta-600" aria-hidden="true" />
            {story.who}
          </p>
          {profile.storyVisibility !== "none" && profile.story && (
            <p className="mt-3 leading-relaxed text-ink-700">&quot;{profile.story}&quot;</p>
          )}
        </section>

        {/* ---------- פלוס אחד ---------- */}
        <section aria-labelledby="plus-title" className={card}>
          <SectionTitle id="plus-title">הפלוס אחד שלי</SectionTitle>
          {profile.plusOne && profile.plusOne.name ? (
            <p className="mt-4 flex items-center gap-3">
              <Avatar name={profile.plusOne.name} size="md" />
              <span>
                <span className="block text-lg font-bold text-ink-900">{profile.plusOne.name}</span>
                {profile.plusOne.relation && <span className="block text-ink-700">{profile.plusOne.relation}</span>}
              </span>
            </p>
          ) : (
            <p className="mt-3 flex items-center gap-2 text-ink-500">
              <UserPlus className="h-5 w-5" aria-hidden="true" />
              אין עדיין. אפשר להוסיף בעריכה, או לבחור בכל חוויה מחדש.
            </p>
          )}
        </section>
      </div>

      {/* ---------- איך היה? ---------- */}
      {joinedPast.length > 0 && <FeedbackPrompt past={joinedPast} />}

      {/* ---------- מישהו שמבין (AI) ---------- */}
      <Kindred />

      {/* ---------- החוויות שלי ---------- */}
      <section aria-labelledby="mine-title" className="mt-12">
        <h2 id="mine-title" className="text-3xl font-extrabold text-ink-900">
          החוויות שלי
        </h2>

        <h3 className="mt-6 text-xl font-bold text-ink-900">קרובות</h3>
        {upcoming.length > 0 ? (
          <ul className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {upcoming.map((e) => (
              <li key={e.id}>
                <Link
                  href={`/experiences/${e.id}`}
                  className="group flex items-center gap-4 rounded-3xl border border-sand-200 bg-white p-3 transition hover:shadow-lg"
                >
                  <span className="relative h-20 w-24 shrink-0 overflow-hidden rounded-2xl">
                    <Image src={e.image} alt={e.imageAlt} fill sizes="96px" className="object-cover" />
                  </span>
                  <span>
                    <span className="block font-bold text-ink-900 group-hover:text-terracotta-600">{e.title}</span>
                    <span className="mt-1 flex items-center gap-1.5 text-ink-700">
                      <CalendarDays className="h-4 w-4" aria-hidden="true" />
                      {formatDate(e.date, "short")} · {e.start}
                    </span>
                    {e.cancelled && (
                      <span className="mt-1 inline-block rounded-full bg-sand-200 px-2.5 py-0.5 text-sm font-semibold text-ink-900">
                        החוויה בוטלה
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-ink-700">
            עוד לא נרשמת לחוויה.{" "}
            <Link href="/experiences" className="font-semibold text-terracotta-600 underline underline-offset-4">
              בואו נמצא אחת
            </Link>
          </p>
        )}

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <h3 className="text-xl font-bold text-ink-900">השתתפתי ({past.length})</h3>
            {past.length > 0 ? (
              <ul className="mt-3 divide-y divide-sand-200 rounded-3xl border border-sand-200 bg-white">
                {past.map((x) => (
                  <li key={x.title + x.date} className="flex flex-wrap justify-between gap-x-3 gap-y-0.5 px-5 py-3.5">
                    <span className="font-medium text-ink-900">{x.title}</span>
                    <span className="text-ink-500">
                      {x.place} · {formatDate(x.date, "short")}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-ink-500">כאן יופיעו החוויות שהיית בהן.</p>
            )}
          </div>
          <div>
            <h3 className="text-xl font-bold text-ink-900">אירוחים ({hosted.length})</h3>
            {hosted.length > 0 ? (
              <ul className="mt-3 divide-y divide-sand-200 rounded-3xl border border-sand-200 bg-white">
                {hosted.map((x) => (
                  <li key={x.key} className="flex flex-wrap justify-between gap-x-3 gap-y-0.5 px-5 py-3.5">
                    {x.href ? (
                      <Link href={x.href} className="font-medium text-ink-900 underline underline-offset-4 hover:text-terracotta-700">
                        {x.title}
                      </Link>
                    ) : (
                      <span className="font-medium text-ink-900">{x.title}</span>
                    )}
                    <span className="text-ink-500">
                      {x.note} · {formatDate(x.date, "short")}
                      {x.href && (
                        <>
                          {" · "}
                          <Link
                            href={`/host/manage/${x.key}`}
                            className="font-semibold text-terracotta-700 underline underline-offset-4"
                          >
                            ניהול
                          </Link>
                        </>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
            <Link
              href="/host/new"
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-terracotta-50 px-5 py-2.5 font-semibold text-terracotta-700 hover:bg-terracotta-100"
            >
              <Megaphone className="h-4 w-4" aria-hidden="true" />
              {hosted.length > 0 ? "לארח עוד חוויה" : "לארח חוויה ראשונה"}
            </Link>
          </div>
        </div>
      </section>

      <SignOutButton />
      <DeleteAccount />
    </div>
  );
}

/** יציאה מהחשבון (מופיע רק למי שמחובר/ת) */
function SignOutButton() {
  const { user } = useUser();
  const [busy, setBusy] = useState(false);
  if (!user) return null;
  return (
    <div className="mt-16 -mb-8">
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          await signOut();
          window.location.href = "/";
        }}
        className="flex items-center gap-2 rounded-full border-2 border-sand-300 px-5 py-2.5 font-semibold text-ink-900 transition hover:bg-sand-100 disabled:opacity-70"
      >
        <LogOut className="h-5 w-5" aria-hidden="true" />
        {busy ? "יוצאים..." : "יציאה מהחשבון"}
      </button>
    </div>
  );
}

/** מחיקת החשבון וכל המידע, גם מ-Supabase */
function DeleteAccount() {
  const [asking, setAsking] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [error, setError] = useState(false);

  const remove = async () => {
    setError(false);
    // מי שמחובר/ת: מוחקים את החשבון ואת כל המידע גם ממסד הנתונים
    if (supabase) {
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        const { error } = await supabase.rpc("delete_my_account");
        if (error) {
          setError(true);
          return;
        }
        await supabase.auth.signOut();
      }
    }
    try {
      Object.keys(window.localStorage)
        .filter((k) => k.startsWith("beyond-"))
        .forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // אם הדפדפן חוסם – אין מה למחוק
    }
    setDeleted(true);
    setTimeout(() => (window.location.href = "/"), 2500);
  };

  return (
    <section
      id="delete-account"
      aria-labelledby="delete-title"
      className="mt-16 scroll-mt-28 rounded-3xl border border-sand-200 bg-white p-6"
    >
      <h2 id="delete-title" className="flex items-center gap-2 text-xl font-bold text-ink-900">
        <Trash2 className="h-5 w-5 text-terracotta-700" aria-hidden="true" />
        מחיקת החשבון
      </h2>
      <p className="mt-1 text-ink-700">
        אפשר למחוק את החשבון ואת כל המידע בכל רגע, בלי לתת הסבר.{" "}
        <Link href="/privacy" className="font-semibold text-terracotta-700 underline underline-offset-4">
          מה נשמר ומי רואה מה
        </Link>
      </p>
      <div role="status" aria-live="polite">
        {deleted && (
          <p className="mt-4 rounded-2xl bg-terracotta-100 p-4 font-semibold text-terracotta-700">
            החשבון וכל המידע נמחקו. תודה שהיית חלק מהקהילה. חוזרים לדף הבית...
          </p>
        )}
        {error && (
          <p className="mt-4 rounded-2xl border border-terracotta-500 bg-terracotta-100 p-4 font-semibold text-terracotta-700">
            המחיקה לא הצליחה. כדאי לנסות שוב בעוד רגע, או לכתוב לנו במייל.
          </p>
        )}
      </div>
      {!deleted &&
        (asking ? (
          <div className="mt-4 rounded-2xl bg-terracotta-50 p-4 ring-1 ring-terracotta-100">
            <p className="font-semibold text-ink-900">
              למחוק באמת? זה ימחק את הפרופיל, ההעדפות, הסיפור וההצטרפויות. אי אפשר לשחזר.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={remove}
                className="rounded-full bg-terracotta-600 px-5 py-2.5 font-bold text-white transition hover:bg-terracotta-700"
              >
                כן, למחוק הכל
              </button>
              <button
                type="button"
                onClick={() => setAsking(false)}
                className="rounded-full px-5 py-2.5 font-semibold text-ink-700 hover:bg-sand-100"
              >
                לא, להשאיר
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAsking(true)}
            className="mt-4 rounded-full border-2 border-terracotta-600 px-5 py-2.5 font-semibold text-terracotta-700 transition hover:bg-terracotta-50"
          >
            למחוק את החשבון ואת כל המידע
          </button>
        ))}
    </section>
  );
}

/** "איך אחרים רואים אותי" – בדיוק מה שמשתתפים אחרים יראו */
function PublicPreview({
  profile,
  onBack,
  topRef,
}: {
  profile: MyProfile;
  onBack: () => void;
  topRef: RefObject<HTMLDivElement | null>;
}) {
  const [viewer, setViewer] = useState<StoryVisibility>("none");
  const first = profile.name.split(" ")[0];
  const a = (t: string) => addr(t, profile.address);
  const showStory = !!profile.story && storyVisibleTo(profile.storyVisibility, viewer);
  const hiddenStory = profile.storyVisibility !== "none" && !showStory;

  return (
    <div>
      <div ref={topRef} tabIndex={-1} className="outline-none">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-full py-2 pe-3 font-medium text-ink-700 hover:text-terracotta-600"
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          חזרה לפרופיל שלי
        </button>
        <h1 className="mt-2 text-4xl font-extrabold text-ink-900">איך אחרים רואים אותי</h1>
        <p className="mt-2 text-lg text-ink-700">
          {a("ככה נראה הכרטיס שלך כשמישהו לוחץ עליך בחוויה. אפשר לבחור מי מסתכל:")}
        </p>
      </div>

      <fieldset className="mt-5">
        <legend className="sr-only">מי מסתכל?</legend>
        <div className="flex flex-wrap gap-2">
          {[
            { v: "none" as StoryVisibility, t: "משתתף רגיל" },
            { v: "similar" as StoryVisibility, t: "מישהו שעבר משהו דומה" },
          ].map((o) => (
            <button
              key={o.v}
              type="button"
              aria-pressed={viewer === o.v}
              onClick={() => setViewer(o.v)}
              className={`rounded-full border-2 px-5 py-2.5 font-semibold transition ${
                viewer === o.v ? "border-ink-900 bg-ink-900 text-white" : "border-sand-300 bg-white hover:border-ink-900"
              }`}
            >
              {o.t}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="mt-6 max-w-md rounded-[2rem] border border-sand-200 bg-white p-6 shadow-xl">
        <div className="flex items-center gap-4">
          <Avatar name={profile.name} src={profile.photo} size="lg" />
          <div>
            <p className="flex flex-wrap items-center gap-2 text-2xl font-extrabold text-ink-900">
              {profile.name}
              {profile.verification === "verified" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-terracotta-100 px-2.5 py-0.5 text-sm font-semibold text-terracotta-700">
                  <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                  {a("מאומת/ת")}
                </span>
              )}
            </p>
            <p className="mt-1 text-ink-700">{REGIONS[profile.region]}</p>
          </div>
        </div>
        <p className="mt-3 text-sm text-ink-500">ב-BEYOND מאז {profile.since}</p>

        {profile.interests.length > 0 && (
          <div className="mt-5">
            <p className="font-bold text-ink-900">
              {first} {a("אוהב/ת")}:
            </p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {profile.interests.map((i) => (
                <li key={i} className={`rounded-full px-3 py-1 text-sm font-medium ${INTERESTS[i].cls}`}>
                  {INTERESTS[i].label}
                </li>
              ))}
            </ul>
          </div>
        )}

        {showStory && (
          <div className="mt-5 rounded-2xl bg-sand-100 p-4">
            <p className="font-bold text-ink-900">הסיפור של {first}</p>
            <p className="mt-1 leading-relaxed text-ink-700">{profile.story}</p>
          </div>
        )}
      </div>

      <ul className="mt-6 max-w-2xl space-y-2 text-ink-700">
        {hiddenStory && (
          <li className="flex items-start gap-2">
            <EyeOff className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
            הסיפור שלך מוסתר מהצופה הזה. רק מי שעבר משהו דומה יראה אותו.
          </li>
        )}
        {profile.storyVisibility === "none" && (
          <li className="flex items-start gap-2">
            <EyeOff className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
            בחרת שאף אחד לא יראה את הסיפור שלך, אז הוא לא מופיע לאף אחד.
          </li>
        )}
        <li className="flex items-start gap-2">
          <ShieldCheck className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
          &quot;מה עוזר לי&quot; לא מופיע כאן. רק מארחי חוויות שהצטרפת אליהן רואים אותו, כדי להתכונן.
        </li>
      </ul>
    </div>
  );
}

/** "ההעדפות שלי" בתצוגת הפרופיל */
function PrefsSummary({ profile, a }: { profile: MyProfile; a: (t: string) => string }) {
  const p = profile.prefs ?? EMPTY_PREFS;
  const items = [
    p.shabbat && a("שומר/ת שבת"),
    p.kosher && a("אוכל/ת רק כשר"),
    p.vegetarian && a("צמחוני/ת או טבעוני/ת"),
    p.noLimits && !p.shabbat && !p.kosher && !p.vegetarian && "אין לי הגבלות",
  ].filter(Boolean) as string[];
  const groups = p.groups.includes("any")
    ? "לא משנה לי"
    : p.groups.map((g) => (g === "any" ? "" : GROUPS[g].label)).join(", ");
  const noAllergies = !!p.noAllergies && p.allergies.length === 0;
  const empty = items.length === 0 && !groups && p.allergies.length === 0 && !noAllergies;
  return (
    <section aria-labelledby="prefs-title" className={card}>
      <SectionTitle id="prefs-title">ההעדפות שלי</SectionTitle>
      {empty ? (
        <p className="mt-3 text-ink-500">לא סימנת העדפות. אפשר להוסיף בעריכה.</p>
      ) : (
        <dl className="mt-4 space-y-3">
          {items.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <dt className="sr-only">מה מתאים לי</dt>
              {items.map((t) => (
                <dd key={t} className="rounded-full bg-terracotta-100 px-4 py-1.5 font-semibold text-terracotta-700">
                  {t}
                </dd>
              ))}
            </div>
          )}
          {groups && (
            <div>
              <dt className="text-sm text-ink-500">איזו קבוצה מתאימה לי</dt>
              <dd className="font-semibold text-ink-900">{groups}</dd>
            </div>
          )}
          {noAllergies && (
            <div>
              <dt className="text-sm text-ink-500">אלרגיות</dt>
              <dd className="font-semibold text-ink-900">אין לי אלרגיות</dd>
            </div>
          )}
          {p.allergies.length > 0 && (
            <div>
              <dt className="flex items-center gap-1.5 text-sm text-ink-500">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                אלרגיות (רואה רק מארח של חוויה שהצטרפת אליה{p.shareAllergyName ? ", עם השם שלך" : ", בלי השם שלך"})
              </dt>
              <dd className="font-semibold text-ink-900">{p.allergies.join(", ")}</dd>
            </div>
          )}
        </dl>
      )}
      <p className="mt-4 flex items-center gap-1.5 text-sm text-ink-700">
        <SlidersHorizontal className="h-4 w-4 text-terracotta-600" aria-hidden="true" />
        לפי זה מסננים לך את החוויות.
      </p>
    </section>
  );
}
