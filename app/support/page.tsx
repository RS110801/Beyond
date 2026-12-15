import type { Metadata } from "next";
import { Clock, HeartHandshake, Phone, Siren } from "lucide-react";
import Addr from "@/components/Addr";
import { SUPPORT_LINES } from "@/lib/site";

export const metadata: Metadata = { title: "לדבר עם מישהו" };

export default function SupportPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 pb-20 pt-28 md:px-8">
      <span className="grid h-14 w-14 place-items-center rounded-full bg-terracotta-100 text-terracotta-700">
        <HeartHandshake className="h-7 w-7" aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-4xl font-extrabold leading-tight text-ink-900 md:text-5xl">
        <Addr plural="צריכים לדבר עם מישהו עכשיו?">צריך/ה לדבר עם מישהו עכשיו?</Addr>
      </h1>
      <p className="mt-4 text-xl leading-relaxed text-ink-700">
        יש ימים כבדים יותר. זה בסדר, וזה לא אומר שמשהו לא תקין. לפעמים פשוט עוזר לדבר עם מישהו שמבין, ולא צריך
        סיבה מיוחדת כדי להתקשר.
      </p>

      <section aria-labelledby="lines-title" className="mt-8">
        <h2 id="lines-title" className="text-2xl font-bold text-ink-900">
          קווים שאפשר להתקשר אליהם
        </h2>
        <ul className="mt-4 space-y-4">
          {SUPPORT_LINES.map((l) => (
            <li key={l.name} className="rounded-3xl border border-sand-200 bg-white p-6 shadow-sm">
              <h3 className="text-xl font-bold text-ink-900">{l.name}</h3>
              <p className="mt-1 text-ink-700">{l.about}</p>
              <ul className="mt-3 flex flex-wrap gap-2" aria-label={`פרטים על ${l.name}`}>
                {l.notes.map((n) => (
                  <li
                    key={n}
                    className="inline-flex items-center gap-1.5 rounded-full bg-sand-100 px-3 py-1 text-sm font-semibold text-ink-900"
                  >
                    {n.includes("24/7") && <Clock className="h-4 w-4 text-terracotta-700" aria-hidden="true" />}
                    {n}
                  </li>
                ))}
              </ul>
              <a
                href={`tel:${l.dial}`}
                aria-label={`להתקשר ל${l.name}: ${l.phone}`}
                className="mt-5 flex w-full items-center justify-center gap-3 rounded-full bg-terracotta-500 px-7 py-4 text-xl font-bold text-white shadow-md transition hover:bg-terracotta-600 sm:inline-flex sm:w-auto"
              >
                <Phone className="h-6 w-6" aria-hidden="true" />
                <span dir="ltr">{l.phone}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="emergency-title"
        className="mt-6 flex items-start gap-3 rounded-3xl bg-terracotta-50 p-6 ring-1 ring-terracotta-100"
      >
        <Siren className="mt-1 h-6 w-6 shrink-0 text-terracotta-700" aria-hidden="true" />
        <div>
          <h2 id="emergency-title" className="text-xl font-bold text-ink-900">
            במצב של סכנה מיידית
          </h2>
          <p className="mt-1 text-lg text-ink-900">
            מד&quot;א:{" "}
            <a href="tel:101" className="inline-flex min-h-11 items-center rounded-full px-2 font-bold text-terracotta-700 underline underline-offset-4 hover:bg-white">
              101
            </a>{" "}
            · משטרה:{" "}
            <a href="tel:100" className="inline-flex min-h-11 items-center rounded-full px-2 font-bold text-terracotta-700 underline underline-offset-4 hover:bg-white">
              100
            </a>
          </p>
        </div>
      </section>

      <p className="mt-8 leading-relaxed text-ink-700">
        BEYOND היא קהילה של חוויות משותפות, לא שירות טיפולי. אנחנו כאן כדי לצאת ביחד, ולצידנו יש אנשי מקצוע שזה
        התפקיד שלהם.
      </p>
    </div>
  );
}
