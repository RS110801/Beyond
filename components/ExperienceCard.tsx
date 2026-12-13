import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, CalendarDays, MapPin, UserPlus } from "lucide-react";
import { getHost, getPlace } from "@/lib/data";
import { CATEGORIES, NEEDS, NEED_IDS, formatDate, spotsLeftText } from "@/lib/labels";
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
  // עד 4 אייקונים של נגישות שהמקום תומך בהם במלואם
  const topNeeds = NEED_IDS.filter((n) => place.features[n] === "yes").slice(0, 4);

  return (
    <Link
      href={`/experiences/${e.id}`}
      className="group block rounded-3xl focus-visible:outline-offset-4"
    >
      <article>
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-sand-200 shadow-sm transition-shadow duration-300 group-hover:shadow-xl">
          <Image
            src={e.image}
            alt=""
            fill
            priority={priority}
            sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 90vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-sm font-semibold text-ink-900 shadow-sm">
              <cat.icon className="h-4 w-4 text-terracotta-500" aria-hidden="true" />
              {cat.label}
            </span>
            {e.plusOne && (
              <span className="inline-flex items-center gap-1 rounded-full bg-ink-900/75 px-3 py-1.5 text-sm font-medium text-white backdrop-blur-sm">
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                פלוס אחד
              </span>
            )}
          </div>
          <div className="absolute inset-x-0 bottom-0 flex gap-1.5 bg-gradient-to-t from-black/60 to-transparent p-3 pt-10">
            {topNeeds.map((n) => {
              const Icon = NEEDS[n].icon;
              return (
                <span
                  key={n}
                  title={NEEDS[n].label}
                  className="grid h-8 w-8 place-items-center rounded-full bg-white/90 text-olive-700"
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span className="sr-only">{NEEDS[n].label}</span>
                </span>
              );
            })}
          </div>
        </div>

        <div className="mt-3 px-1">
          <p className="flex items-center gap-1 text-sm text-ink-500">
            <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
            {place.name} · {place.city}
          </p>
          <h3 className="mt-1 text-lg font-bold leading-snug text-ink-900 group-hover:text-terracotta-600">
            {e.title}
          </h3>
          <p className="mt-1.5 flex items-center gap-1.5 text-ink-700">
            <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
            {formatDate(e.date, "short")} · {e.start}
          </p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-sm text-ink-700">
              עם {host.name.split(" ")[0]}
              {host.verified && (
                <BadgeCheck className="h-4 w-4 text-sky-700" aria-label="מארח/ת מאומת/ת" />
              )}
            </p>
            <p
              className={`text-sm font-semibold ${left <= 3 ? "text-terracotta-600" : "text-olive-700"}`}
            >
              {spotsLeftText(left)}
            </p>
          </div>
        </div>
      </article>
    </Link>
  );
}
