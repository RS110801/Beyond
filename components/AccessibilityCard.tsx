import { Check, Lightbulb, Minus, Star, Users, X } from "lucide-react";
import { placeScore, verifiedCount } from "@/lib/data";
import { NEEDS, PLACE_NEED_IDS } from "@/lib/labels";
import type { FeatureStatus, Place } from "@/lib/types";
import RateAccessibility from "./RateAccessibility";

const STATUS: Record<FeatureStatus, { label: string; icon: typeof Check; cls: string }> = {
  yes: { label: "כן", icon: Check, cls: "bg-terracotta-100 text-terracotta-700" },
  partial: { label: "חלקית", icon: Minus, cls: "bg-sand-200 text-ink-900" },
  no: { label: "לא", icon: X, cls: "bg-white text-ink-500 ring-1 ring-sand-300" },
};

/** כרטיס הנגישות של המקום – מאומת על ידי הקהילה */
export default function AccessibilityCard({ place }: { place: Place }) {
  const score = placeScore(place);
  return (
    <section
      aria-labelledby="a11y-title"
      className="overflow-hidden rounded-3xl border border-sand-200 bg-white shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand-200 bg-sand-100 px-6 py-5">
        <div>
          <h2 id="a11y-title" className="text-xl font-bold text-ink-900">
            כרטיס נגישות: {place.name}
          </h2>
          {place.pending ? (
            <p className="mt-1 text-ink-700">
              מקום חדש שהוצע לאתר. הצוות עוד לא בדק אותו, והפרטים הם מה שנמסר בהצעה.
            </p>
          ) : (
            <p className="mt-1 flex items-center gap-1.5 text-ink-700">
              <Users className="h-4 w-4" aria-hidden="true" />
              {verifiedCount(place)} אנשים מהקהילה אימתו את הפרטים
            </p>
          )}
        </div>
        {score && (
          <div className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 font-bold text-ink-900 shadow-sm">
            <Star className="h-5 w-5 fill-sunset-400 text-sunset-400" aria-hidden="true" />
            {score}
            <span className="font-normal text-ink-500">/ 5 נגישות בפועל</span>
          </div>
        )}
      </div>

      <ul className="grid grid-cols-1 gap-x-6 gap-y-3 px-6 py-5 sm:grid-cols-2">
        {PLACE_NEED_IDS.map((n) => {
          const s = STATUS[place.features[n]];
          const NeedIcon = NEEDS[n].icon;
          return (
            <li key={n} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2.5 text-ink-900" title={NEEDS[n].hint}>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-terracotta-100 text-terracotta-700">
                  <NeedIcon className="h-4 w-4" aria-hidden="true" />
                </span>
                {NEEDS[n].label}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-semibold ${s.cls}`}
              >
                <s.icon className="h-3.5 w-3.5" aria-hidden="true" />
                {place.pending && place.features[n] === "no" ? "לא צוין" : s.label}
              </span>
            </li>
          );
        })}
      </ul>

      {place.tips && (
      <div className="mx-6 mb-5 flex gap-3 rounded-2xl bg-sunset-100/60 p-4">
        <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-terracotta-600" aria-hidden="true" />
        <p className="text-ink-900">
          <span className="font-semibold">טיפ מהקהילה: </span>
          {place.tips}
        </p>
      </div>
      )}

      <div className="border-t border-sand-200 px-6 py-5">
        <h3 className="font-bold text-ink-900">מה אומרים מי שהיו שם</h3>
        {place.reviews.length === 0 && <p className="mt-2 text-ink-700">עוד אין ביקורות על המקום הזה.</p>}
        <ul className="mt-3 space-y-4">
          {place.reviews.map((r) => (
            <li key={r.author + r.date}>
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="grid h-8 w-8 place-items-center rounded-full bg-terracotta-100 font-bold text-terracotta-700"
                >
                  {r.author[0]}
                </span>
                <span className="font-semibold">{r.author}</span>
                <span className="flex" aria-label={`${r.rating} מתוך 5`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      aria-hidden="true"
                      className={`h-4 w-4 ${i < r.rating ? "fill-sunset-400 text-sunset-400" : "text-sand-300"}`}
                    />
                  ))}
                </span>
              </div>
              <p className="mt-1.5 leading-relaxed text-ink-700">{r.text}</p>
            </li>
          ))}
        </ul>
        <RateAccessibility placeName={place.name} />
      </div>
    </section>
  );
}
