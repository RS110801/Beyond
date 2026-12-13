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
  MapPin,
  Backpack,
  Users,
} from "lucide-react";
import AccessibilityCard from "@/components/AccessibilityCard";
import JoinPanel from "@/components/JoinPanel";
import ExperienceCard from "@/components/ExperienceCard";
import { experiences, getExperience, getHost, getPlace } from "@/lib/data";
import { CATEGORIES, MOODS, formatDate } from "@/lib/labels";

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
  const more = experiences
    .filter((x) => x.id !== e.id && x.moods.some((m) => e.moods.includes(m)))
    .slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-5 pt-24 md:px-8">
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
            <span key={m} className="rounded-full bg-sky-100 px-3 py-1 font-medium text-sky-700">
              {MOODS[m].label}
            </span>
          ))}
        </div>
        <h1 className="mt-3 text-3xl font-extrabold leading-tight text-ink-900 md:text-5xl">{e.title}</h1>
        <p className="mt-2 flex items-center gap-1.5 text-lg text-ink-700">
          <MapPin className="h-5 w-5 shrink-0" aria-hidden="true" />
          {place.name}, {place.city}
        </p>
      </header>

      {/* ---------- גלריה ---------- */}
      <div className="mt-6 grid h-[46vh] min-h-72 grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-[2rem] md:h-[58vh]">
        <div className="relative col-span-4 row-span-2 md:col-span-3">
          <Image src={e.image} alt={e.title} fill priority sizes="(min-width: 768px) 75vw, 100vw" className="object-cover" />
        </div>
        {e.gallery.map((g, i) => (
          <div key={g} className="relative hidden md:block">
            <Image src={g} alt={`תמונה נוספת ${i + 1}`} fill sizes="25vw" className="object-cover" />
          </div>
        ))}
      </div>

      <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-10">
          {/* ---------- פרטים מהירים ---------- */}
          <ul className="grid gap-4 rounded-3xl border border-sand-200 bg-white p-5 sm:grid-cols-3">
            <li className="flex items-center gap-3">
              <CalendarDays className="h-6 w-6 text-terracotta-500" aria-hidden="true" />
              <span>
                <span className="block text-sm text-ink-500">מתי</span>
                <span className="font-semibold">{formatDate(e.date)}</span>
              </span>
            </li>
            <li className="flex items-center gap-3">
              <Clock className="h-6 w-6 text-terracotta-500" aria-hidden="true" />
              <span>
                <span className="block text-sm text-ink-500">שעות</span>
                <span className="font-semibold">
                  {e.start}–{e.end}
                </span>
              </span>
            </li>
            <li className="flex items-center gap-3">
              <Users className="h-6 w-6 text-terracotta-500" aria-hidden="true" />
              <span>
                <span className="block text-sm text-ink-500">גודל הקבוצה</span>
                <span className="font-semibold">עד {e.capacity} אנשים</span>
              </span>
            </li>
          </ul>

          {/* ---------- המארח ---------- */}
          <section aria-labelledby="host-title" className="flex gap-5">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full">
              <Image src={host.avatar} alt={`תמונה של ${host.name}`} fill sizes="80px" className="object-cover" />
            </div>
            <div>
              <h2 id="host-title" className="flex flex-wrap items-center gap-2 text-xl font-bold text-ink-900">
                המארח/ת: {host.name}
                {host.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 text-sm font-semibold text-sky-700">
                    <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                    מאומת/ת
                  </span>
                )}
              </h2>
              <p className="mt-0.5 text-ink-500">
                אירח/ה {host.hostedCount} חוויות · ב-BEYOND מאז {host.since}
              </p>
              <p className="mt-2 text-lg leading-relaxed text-ink-700">{host.bio}</p>
              {host.story && (
                <p className="mt-3 rounded-2xl bg-sand-100 p-4 leading-relaxed text-ink-700">
                  <span className="font-semibold text-ink-900">הסיפור של {host.name.split(" ")[0]}: </span>
                  {host.story}
                </p>
              )}
            </div>
          </section>

          {/* ---------- על החוויה ---------- */}
          <section aria-labelledby="about-title">
            <h2 id="about-title" className="text-2xl font-bold text-ink-900">
              מה עושים?
            </h2>
            <p className="mt-3 text-lg leading-relaxed text-ink-700">{e.description}</p>
            <div className="mt-6 grid gap-6 sm:grid-cols-2">
              <div>
                <h3 className="font-bold text-ink-900">מה מחכה לכם</h3>
                <ul className="mt-2 space-y-2">
                  {e.expect.map((x) => (
                    <li key={x} className="flex gap-2 text-ink-700">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-olive-600" aria-hidden="true" />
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
            <p className="mt-6 flex items-start gap-2 rounded-2xl bg-sky-50 p-4 text-ink-900">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" aria-hidden="true" />
              <span>
                <span className="font-semibold">נקודת מפגש: </span>
                {e.meetingPoint}
              </span>
            </p>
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
            price={e.price}
            dateLabel={formatDate(e.date)}
            timeLabel={`${e.start}–${e.end}`}
            hostFirstName={host.name.split(" ")[0]}
          />
        </aside>
      </div>

      {/* ---------- עוד חוויות ---------- */}
      {more.length > 0 && (
        <section aria-labelledby="more-title" className="mt-20">
          <h2 id="more-title" className="text-2xl font-bold text-ink-900 md:text-3xl">
            אולי יתאים לך גם
          </h2>
          <ul className="mt-6 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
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
