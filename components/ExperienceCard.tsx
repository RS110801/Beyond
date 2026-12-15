import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, CalendarDays, MapPin, UserPlus } from "lucide-react";
import { getHost, getPlace } from "@/lib/data";
import { byGender } from "@/lib/gender";
import { experienceTags } from "@/lib/prefs";
import { CATEGORIES, NEEDS, NEED_IDS, REGIONS, formatDate, meetsNeed, spotsLeftText } from "@/lib/labels";
import type { Experience } from "@/lib/types";

export default function ExperienceCard({
  experience: e,
  priority = false,
}: {
  experience: Experience;
  priority?: boolean;
}) {
  const place = getPlace(e.placeId);
  const host = getHost(e.hostId);
  const left = e.capacity - e.joined;
  const cat = CATEGORIES[e.category];
  // עד 4 דברים שהחוויה עונה עליהם במלואם
  const topNeeds = NEED_IDS.filter((n) => meetsNeed(e, place, n)).slice(0, 4);
  const needsText = topNeeds.map((n) => NEEDS[n].label).join(", ");
  const tags = experienceTags(e);

  return (
    <article className="group relative">
      <div className="relative aspect-[4/3] rounded-3xl bg-sand-200 shadow-sm transition-shadow duration-300 group-hover:shadow-xl">
        <div className="absolute inset-0 overflow-hidden rounded-3xl">
          <Image
            src={e.image}
            alt={e.imageAlt}
            fill
            priority={priority}
            sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 90vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 to-transparent" />
        </div>
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-sm font-semibold text-ink-900 shadow-sm">
            <cat.icon className="h-4 w-4 text-terracotta-500" aria-hidden="true" />
            {cat.label}
          </span>
          {e.plusOne && (
            <span className="inline-flex items-center gap-1 rounded-full bg-terracotta-100 px-3 py-1.5 text-sm font-semibold text-terracotta-700 shadow-sm">
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              פלוס אחד
            </span>
          )}
        </div>

        {/* אייקוני נגישות – עם הסבר כשעוברים עם העכבר */}
        <ul className="absolute bottom-3 start-3 z-10 flex gap-1.5" aria-hidden="true">
          {topNeeds.map((n) => {
            const Icon = NEEDS[n].icon;
            return (
              <li key={n} className="group/tip relative">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-terracotta-100 text-terracotta-700 shadow-sm">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="pointer-events-none absolute bottom-full start-0 mb-2 hidden w-max max-w-52 rounded-xl bg-ink-900 px-3 py-2 text-sm leading-snug text-white shadow-lg group-hover/tip:block">
                  <span className="block font-semibold">{NEEDS[n].label}</span>
                  <span className="block text-white/80">{NEEDS[n].hint}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-3 px-1">
        <p className="flex items-center gap-1 text-sm text-ink-500">
          <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
          {place.city} · {REGIONS[place.region]}
        </p>
        <h3 className="mt-1 text-lg font-bold leading-snug text-ink-900">
          {/* הקישור "מתפרש" על כל הכרטיס, כך שכל הכרטיס לחיץ */}
          <Link
            href={`/experiences/${e.id}`}
            className="after:absolute after:inset-0 after:rounded-3xl after:content-[''] group-hover:text-terracotta-600"
          >
            {e.title}
          </Link>
        </h3>
        <p className="mt-1.5 flex items-center gap-1.5 text-ink-700">
          <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
          {formatDate(e.date, "short")} · {e.start}
        </p>
        {tags.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="פרטים">
            {tags.map((t) => (
              <li key={t} className="rounded-full bg-sand-100 px-2.5 py-0.5 text-sm font-semibold text-ink-700">
                {t}
              </li>
            ))}
          </ul>
        )}
        {needsText && <p className="sr-only">מה עוזר כאן: {needsText}</p>}
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-sm text-ink-700">
            עם {host.name.split(" ")[0]}
            {host.verified && (
              <BadgeCheck className="h-4 w-4 text-terracotta-700" aria-label={byGender(host, "מארח מאומת", "מארחת מאומתת")} />
            )}
          </p>
          <p className={`text-sm font-semibold ${left <= 3 ? "text-terracotta-600" : "text-terracotta-700"}`}>
            {spotsLeftText(left)}
          </p>
        </div>
      </div>
    </article>
  );
}
