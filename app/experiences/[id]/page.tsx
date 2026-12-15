import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  Clock,
  Feather,
  MapPin,
  Backpack,
  ClipboardList,
  TrainFront,
  Users,
  Utensils,
  Volume2,
} from "lucide-react";
import AccessibilityCard from "@/components/AccessibilityCard";
import JoinPanel from "@/components/JoinPanel";
import ExperienceCard from "@/components/ExperienceCard";
import Avatar from "@/components/Avatar";
import ProfilePeek from "@/components/ProfilePeek";
import { byGender } from "@/lib/gender";
import { participantsFor } from "@/lib/people";
import { FOOD, GROUPS } from "@/lib/prefs";
import { experiences, getExperience, getHost, getPlace } from "@/lib/data";
import { CATEGORIES, LEVELS, MOODS, NEEDS, REGIONS, formatDate } from "@/lib/labels";
import type { Level } from "@/lib/types";

const LEVEL_STYLE: Record<Level, string> = {
  low: "bg-terracotta-100 text-terracotta-700",
  medium: "bg-sunset-100 text-terracotta-700",
  high: "bg-terracotta-100 text-terracotta-700",
};

/** פס של 3 נקודות שמראה רמה */
function LevelDots({ level }: { level: Level }) {
  const n = level === "low" ? 1 : level === "medium" ? 2 : 3;
  return (
    <span className="flex gap-1" aria-hidden="true">
      {[1, 2, 3].map((i) => (
        <span key={i} className={`h-2.5 w-6 rounded-full ${i <= n ? "bg-terracotta-500" : "bg-sand-200"}`} />
      ))}
    </span>
  );
}

export function generateStaticParams() {
  return experiences.map((e) => ({ id: e.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const e = getExperience(id);
  return { title: e?.title ?? "חוויה" };
}

export default async function ExperiencePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const e = getExperience(id);
  if (!e) notFound();

  const place = getPlace(e.placeId);
  const host = getHost(e.hostId);
  const cat = CATEGORIES[e.category];
  const people = participantsFor(e);
  const g = e.gallery.slice(0, 2);
  const more = experiences
    .filter((x) => x.id !== e.id && x.moods.some((m) => e.moods.includes(m)))
    .slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-24 md:px-8 lg:pb-0">
      <Link
        href="/experiences"
        className="inline-flex items-center gap-1.5 rounded-full py-2 pe-3 font-medium text-ink-700 hover:text-terracotta-600"
      >
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
        לכל החוויות
      </Link>

      {/* ---------- כותרת ---------- */}
      <header className="mt-2">
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sand-100 px-3 py-1 font-medium text-ink-700">
            <cat.icon className="h-4 w-4 text-terracotta-500" aria-hidden="true" />
            {cat.label}
          </span>
          {e.moods.map((m) => (
            <span key={m} className="rounded-full bg-terracotta-100 px-3 py-1 font-medium text-terracotta-700">
              {MOODS[m].label}
            </span>
          ))}
        </div>
        <h1 className="mt-3 text-3xl font-extrabold leading-tight text-ink-900 md:text-5xl">{e.title}</h1>
        <p className="mt-2 flex items-center gap-1.5 text-lg text-ink-700">
          <MapPin className="h-5 w-5 shrink-0" aria-hidden="true" />
          {place.name}, {place.city} · {REGIONS[place.region]}
        </p>
      </header>

      {/* ---------- גלריה ---------- */}
      <div className="mt-6 grid h-[46vh] min-h-72 grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-[2rem] md:h-[58vh]">
        <div className={`relative col-span-4 row-span-2 ${g.length > 0 ? "md:col-span-3" : ""}`}>
          <Image
            src={e.image}
            alt={e.imageAlt}
            fill
            priority
            sizes={g.length > 0 ? "(min-width: 768px) 75vw, 100vw" : "100vw"}
            className="object-cover"
          />
        </div>
        {g.map((x) => (
          <div key={x.src} className={`relative hidden md:block ${g.length === 1 ? "row-span-2" : ""}`}>
            <Image src={x.src} alt={x.alt} fill sizes="25vw" className="object-cover" />
          </div>
        ))}
      </div>

      <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-10">
          {/* ---------- פרטים מהירים ---------- */}
          <ul className="grid grid-cols-1 gap-4 rounded-3xl border border-sand-200 bg-white p-5 sm:grid-cols-3">
            <li className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-terracotta-100 text-terracotta-600">
                <CalendarDays className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm text-ink-500">מתי</span>
                <span className="font-semibold">{formatDate(e.date)}</span>
              </span>
            </li>
            <li className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-terracotta-100 text-terracotta-600">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm text-ink-500">שעות</span>
                <span className="font-semibold">
                  {e.start}–{e.end}
                </span>
              </span>
            </li>
            <li className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-terracotta-100 text-terracotta-600">
                <Users className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm text-ink-500">גודל הקבוצה</span>
                <span className="font-semibold">עד {e.capacity} אנשים</span>
              </span>
            </li>
          </ul>

          {/* ---------- שבת, קבוצה, אוכל, הגעה ---------- */}
          <ul className="flex flex-wrap gap-2" aria-label="עוד פרטים">
            <li className="rounded-full bg-sand-100 px-4 py-2 font-medium text-ink-900">
              {e.shabbat ? "מתקיימת בשבת" : "לא בשבת"}
            </li>
            <li className="inline-flex items-center gap-1.5 rounded-full bg-sand-100 px-4 py-2 font-medium text-ink-900">
              <Users className="h-4 w-4 text-terracotta-600" aria-hidden="true" />
              {e.group === "mixed" ? "קבוצה מעורבת" : GROUPS[e.group].label}
            </li>
            <li className="inline-flex items-center gap-1.5 rounded-full bg-sand-100 px-4 py-2 font-medium text-ink-900">
              <Utensils className="h-4 w-4 text-terracotta-600" aria-hidden="true" />
              {e.food ? `יש אוכל: ${e.food.map((t) => FOOD[t].label).join(", ")}` : "אין אוכל (אולי שתייה חמה)"}
            </li>
            {e.nearTransit && (
              <li className="inline-flex items-center gap-1.5 rounded-full bg-sand-100 px-4 py-2 font-medium text-ink-900">
                <TrainFront className="h-4 w-4 text-terracotta-600" aria-hidden="true" />
                קרוב לתחבורה ציבורית
              </li>
            )}
          </ul>

          {/* ---------- המארח ---------- */}
          <section aria-labelledby="host-title" className="flex gap-5">
            <ProfilePeek person={host} bio={host.bio} isHost className="h-fit shrink-0">
              <Avatar name={host.name} src={host.avatar} size="lg" />
            </ProfilePeek>
            <div>
              <h2 id="host-title" className="flex flex-wrap items-center gap-2 text-xl font-bold text-ink-900">
                {byGender(host, "המארח", "המארחת")}: {host.name}
                {host.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-terracotta-100 px-2.5 py-0.5 text-sm font-semibold text-terracotta-700">
                    <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                    {byGender(host, "מאומת", "מאומתת")}
                  </span>
                )}
              </h2>
              <p className="mt-0.5 text-ink-500">
                {byGender(host, "אירח", "אירחה")} {host.hostedCount} חוויות · ב-BEYOND מאז {host.since}
              </p>
              <p className="mt-2 text-lg leading-relaxed text-ink-700">{host.bio}</p>
              <ProfilePeek
                person={host}
                bio={host.bio}
                isHost
                label={`לפרופיל הקצר של ${host.name}`}
                className="mt-2 font-semibold text-terracotta-600 underline underline-offset-4"
              >
                לפרופיל של {host.name.split(" ")[0]}
              </ProfilePeek>
              {host.story && host.storyVisibility === "everyone" && (
                <p className="mt-3 rounded-2xl bg-sand-100 p-4 leading-relaxed text-ink-700">
                  <span className="font-semibold text-ink-900">הסיפור של {host.name.split(" ")[0]}: </span>
                  {host.story}
                </p>
              )}
              <Link
                href={`/host/manage/${e.id}`}
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-ink-700 underline underline-offset-4 hover:text-terracotta-700"
              >
                <ClipboardList className="h-4 w-4" aria-hidden="true" />
                לדף הניהול של החוויה ({byGender(host, "למארח", "למארחת")})
              </Link>
            </div>
          </section>

          {/* ---------- מי כבר מגיע ---------- */}
          {people.length > 0 && (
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
                      <span className="text-sm font-medium text-ink-900">{p.name}</span>
                    </ProfilePeek>
                  </li>
                ))}
                {e.joined > people.length && (
                  <li className="flex w-20 flex-col items-center gap-1.5 p-1 text-sm text-ink-500">
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-sand-100 font-bold text-ink-700">
                      +{e.joined - people.length}
                    </span>
                    ועוד
                  </li>
                )}
              </ul>
            </section>
          )}

          {/* ---------- על החוויה ---------- */}
          <section aria-labelledby="about-title">
            <h2 id="about-title" className="text-2xl font-bold text-ink-900">
              מה עושים?
            </h2>
            <p className="mt-3 text-lg leading-relaxed text-ink-700">{e.description}</p>
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <h3 className="font-bold text-ink-900">מה כלול</h3>
                <ul className="mt-2 space-y-2">
                  {e.included.map((x) => (
                    <li key={x} className="flex gap-2 text-ink-700">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-terracotta-600" aria-hidden="true" />
                      {x}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-bold text-ink-900">מה להביא</h3>
                <ul className="mt-2 space-y-2">
                  {e.bring.map((x) => (
                    <li key={x} className="flex gap-2 text-ink-700">
                      <Backpack className="mt-1 h-4 w-4 shrink-0 text-terracotta-500" aria-hidden="true" />
                      {x}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="mt-6 flex items-start gap-2 rounded-2xl bg-sand-100 p-4 text-ink-900">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-terracotta-700" aria-hidden="true" />
              <span>
                <span className="font-semibold">נקודת מפגש: </span>
                {e.meetingPoint}
              </span>
            </p>
          </section>

          {/* ---------- מה מצפה לך ---------- */}
          <section aria-labelledby="expect-title" className="rounded-3xl border border-sand-200 bg-white p-6">
            <h2 id="expect-title" className="text-2xl font-bold text-ink-900">
              מה מצפה לך
            </h2>
            <p className="mt-1 text-ink-700">ככה זה ייראה, שלב אחרי שלב. בלי הפתעות.</p>

            <ol className="relative mt-5 space-y-4 border-s-2 border-sand-200 ps-6">
              {e.expect.schedule.map((step) => (
                <li key={step.time + step.text} className="relative">
                  <span
                    className="absolute -start-[31px] top-1.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-terracotta-500"
                    aria-hidden="true"
                  />
                  <span className="font-bold text-terracotta-600" dir="ltr">
                    {step.time}
                  </span>
                  <span className="ms-3 text-ink-900">{step.text}</span>
                </li>
              ))}
            </ol>

            <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-sand-50 p-4">
                <dt className="flex flex-wrap items-center justify-between gap-2 font-semibold text-ink-900">
                  <span className="flex items-center gap-2">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-terracotta-100 text-terracotta-600">
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    </span>
                    רמת רעש
                  </span>
                  <span className="flex items-center gap-2">
                    <LevelDots level={e.expect.noise} />
                    <span className={`rounded-full px-2.5 py-0.5 text-sm ${LEVEL_STYLE[e.expect.noise]}`}>
                      {LEVELS[e.expect.noise]}
                    </span>
                  </span>
                </dt>
                <dd className="mt-2 text-ink-700">{e.expect.noiseNote}</dd>
              </div>
              <div className="rounded-2xl bg-sand-50 p-4">
                <dt className="flex flex-wrap items-center justify-between gap-2 font-semibold text-ink-900">
                  <span className="flex items-center gap-2">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-terracotta-100 text-terracotta-600">
                      <Users className="h-4 w-4" aria-hidden="true" />
                    </span>
                    כמה צפוף
                  </span>
                  <span className="flex items-center gap-2">
                    <LevelDots level={e.expect.crowd} />
                    <span className={`rounded-full px-2.5 py-0.5 text-sm ${LEVEL_STYLE[e.expect.crowd]}`}>
                      {LEVELS[e.expect.crowd]}
                    </span>
                  </span>
                </dt>
                <dd className="mt-2 text-ink-700">{e.expect.crowdNote}</dd>
              </div>
              <div className="rounded-2xl bg-sand-100 p-4 sm:col-span-2">
                <dt className="flex items-center gap-2 font-semibold text-terracotta-700">
                  <Feather className="h-5 w-5" aria-hidden="true" />
                  פינה שקטה, אם צריך הפסקה
                </dt>
                <dd className="mt-1 text-ink-900">{e.expect.quietCorner}</dd>
              </div>
            </dl>

            {e.offers.length > 0 && (
              <ul className="mt-5 flex flex-wrap gap-2" aria-label="מה החוויה מציעה">
                {e.offers.map((n) => {
                  const N = NEEDS[n];
                  return (
                    <li
                      key={n}
                      title={N.hint}
                      className="inline-flex items-center gap-1.5 rounded-full bg-terracotta-100 px-3 py-1.5 font-medium text-terracotta-700"
                    >
                      <N.icon className="h-4 w-4" aria-hidden="true" />
                      {N.label}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* ---------- כרטיס נגישות ---------- */}
          <AccessibilityCard place={place} />
        </div>

        {/* ---------- הצטרפות ---------- */}
        <aside id="join" className="lg:sticky lg:top-24 lg:self-start">
          <JoinPanel
            title={e.title}
            capacity={e.capacity}
            joined={e.joined}
            plusOneAllowed={e.plusOne}
            dateLabel={formatDate(e.date)}
            timeLabel={`${e.start}–${e.end}`}
            hostFirstName={host.name.split(" ")[0]}
            hostGender={host.gender}
            hasFood={e.food !== null}
          />
        </aside>
      </div>

      {/* ---------- עוד חוויות ---------- */}
      {more.length > 0 && (
        <section aria-labelledby="more-title" className="mt-20">
          <h2 id="more-title" className="text-2xl font-bold text-ink-900 md:text-3xl">
            אולי יתאים לך גם
          </h2>
          <ul className="mt-6 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {more.map((x) => (
              <li key={x.id}>
                <ExperienceCard experience={x} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
