import type { Metadata } from "next";
import { ExternalLink, HeartHandshake, Phone, Siren } from "lucide-react";
import Addr from "@/components/Addr";
import { SUPPORT_LINE } from "@/lib/site";

export const metadata: Metadata = { title: "לדבר עם מישהו" };

export default function SupportPage() {
  const { name, org, phone, url } = SUPPORT_LINE;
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

      <section aria-labelledby="line-title" className="mt-8 rounded-3xl border border-sand-200 bg-white p-6 shadow-sm">
        <h2 id="line-title" className="text-2xl font-bold text-ink-900">
          קו התמיכה &quot;{name}&quot;
        </h2>
        <p className="mt-1 text-ink-700">של {org}.</p>

        <div className="mt-5 flex flex-wrap gap-3">
          {phone ? (
            <a
              href={`tel:${phone.replace(/[^\d*#+]/g, "")}`}
              className="inline-flex items-center gap-2 rounded-full bg-terracotta-500 px-7 py-3.5 text-lg font-bold text-white shadow-md transition hover:bg-terracotta-600"
            >
              <Phone className="h-5 w-5" aria-hidden="true" />
              <span>
                להתקשר: <span dir="ltr">{phone}</span>
              </span>
            </a>
          ) : (
            <p className="rounded-2xl bg-sand-100 px-4 py-3 font-semibold text-ink-900">מספר הטלפון יעודכן כאן בקרוב.</p>
          )}
          {url && (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border-2 border-ink-900 px-6 py-3 font-semibold text-ink-900 transition hover:bg-sand-100"
            >
              לאתר של {name}
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">(נפתח בחלון חדש)</span>
            </a>
          )}
        </div>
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
            <a href="tel:101" className="font-bold text-terracotta-700 underline underline-offset-4">
              101
            </a>{" "}
            · משטרה:{" "}
            <a href="tel:100" className="font-bold text-terracotta-700 underline underline-offset-4">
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
