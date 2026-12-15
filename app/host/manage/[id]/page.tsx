import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CalendarDays, Lock, TriangleAlert, Users, Utensils } from "lucide-react";
import Avatar from "@/components/Avatar";
import { experiences, getExperience, getHost } from "@/lib/data";
import { byGender } from "@/lib/gender";
import { formatDate } from "@/lib/labels";
import { participantsFor } from "@/lib/people";
import { ALLERGY_PRESETS, FOOD } from "@/lib/prefs";
import type { FoodTag } from "@/lib/types";

export function generateStaticParams() {
  return experiences.map((e) => ({ id: e.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const e = getExperience(id);
  return { title: e ? `ניהול: ${e.title}` : "ניהול חוויה" };
}

/**
 * דף הניהול של המארח: מי מגיע, ואילו אלרגיות יש בקבוצה.
 * מי שלא בחר/ה לשתף את השם מופיע/ה בלי שם.
 * בשלב 3 רק המארח של החוויה יוכל להיכנס לכאן (Supabase).
 */
export default async function ManageExperiencePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const e = getExperience(id);
  if (!e) notFound();

  const host = getHost(e.hostId);
  const people = participantsFor(e);
  const withAllergies = people.filter((p) => p.allergies && p.allergies.length > 0);

  // אלרגיות שהאוכל המתוכנן לא מסומן כמתאים להן
  const needed = withAllergies
    .flatMap((p) => p.allergies!.map((a) => ALLERGY_PRESETS.find((x) => x.label === a)?.food))
    .filter((t): t is FoodTag => !!t);
  const warnings = e.food ? Array.from(new Set(needed)).filter((t) => !e.food!.includes(t)) : [];

  return (
    <div className="mx-auto max-w-3xl px-5 pb-20 pt-28 md:px-8">
      <Link
        href={`/experiences/${e.id}`}
        className="inline-flex items-center gap-1.5 rounded-full py-2 pe-3 font-medium text-ink-700 hover:text-terracotta-600"
      >
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
        לדף החוויה
      </Link>

      <p className="mt-2 font-semibold text-terracotta-600">ניהול החוויה</p>
      <h1 className="mt-1 text-3xl font-extrabold leading-tight text-ink-900 md:text-4xl">{e.title}</h1>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-ink-700">
        <li className="flex items-center gap-1.5">
          <CalendarDays className="h-4 w-4 text-terracotta-600" aria-hidden="true" />
          {formatDate(e.date)} · {e.start}
        </li>
        <li className="flex items-center gap-1.5">
          <Users className="h-4 w-4 text-terracotta-600" aria-hidden="true" />
          {e.joined} מתוך {e.capacity} הצטרפו
        </li>
        <li className="flex items-center gap-1.5">
          <Utensils className="h-4 w-4 text-terracotta-600" aria-hidden="true" />
          {e.food ? `אוכל: ${e.food.map((t) => FOOD[t].label).join(", ")}` : "אין אוכל בחוויה"}
        </li>
      </ul>

      <p className="mt-6 flex items-start gap-2 rounded-2xl bg-sand-100 p-4 text-ink-900">
        <Lock className="mt-0.5 h-5 w-5 shrink-0 text-terracotta-700" aria-hidden="true" />
        <span>
          {byGender(host, "רק אתה, המארח של החוויה, רואה את הדף הזה.", "רק את, המארחת של החוויה, רואה את הדף הזה.")}{" "}
          משתתפים שלא בחרו לשתף את השם מופיעים בלי שם.
          <span className="mt-1 block text-sm text-ink-700">
            בגרסת ההדגמה הדף פתוח לכולם. אחרי החיבור למסד הנתונים רק המארח יוכל להיכנס.
          </span>
        </span>
      </p>

      <section aria-labelledby="allergies-title" className="mt-8 rounded-3xl border border-sand-200 bg-white p-6">
        <h2 id="allergies-title" className="text-2xl font-bold text-ink-900">
          אלרגיות ורגישויות בקבוצה
        </h2>

        {warnings.length > 0 && (
          <p role="note" className="mt-4 flex items-start gap-2 rounded-2xl bg-sunset-100 p-4 text-ink-900">
            <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-terracotta-700" aria-hidden="true" />
            <span>
              <span className="font-semibold">שווה להתכונן: </span>
              יש בקבוצה מי שצריך אוכל {warnings.map((t) => FOOD[t].label).join(", ")}, והאוכל שתכננת לא מסומן ככזה.
            </span>
          </p>
        )}

        {withAllergies.length > 0 ? (
          <ul className="mt-4 divide-y divide-sand-200">
            {withAllergies.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
                {p.allergyNamed ? (
                  <>
                    <Avatar name={p.name} src={p.avatar} size="sm" />
                    <span className="font-semibold text-ink-900">{p.name}</span>
                  </>
                ) : (
                  <span className="font-semibold text-ink-500">בלי שם</span>
                )}
                <span className="text-ink-700">{p.allergies!.join(", ")}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-ink-700">אף אחד בקבוצה לא סימן אלרגיה.</p>
        )}
        {!e.food && withAllergies.length > 0 && (
          <p className="mt-4 text-sm text-ink-700">
            בחוויה הזו אין אוכל, אבל אם בכל זאת מביאים משהו, טוב לדעת.
          </p>
        )}
      </section>
    </div>
  );
}
