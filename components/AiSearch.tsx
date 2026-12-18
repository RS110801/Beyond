"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { HeartHandshake, LoaderCircle, Sparkles } from "lucide-react";
import ExperienceCard from "./ExperienceCard";
import { useUser } from "@/lib/auth";
import { useMyProfile } from "@/lib/my-profile";
import { useAllExperiences } from "@/lib/experiences-db";
import { AI_ERROR_TEXT, callAi, codeText, type AiFail } from "@/lib/ai";

const EXAMPLES = ["משהו שקט בטבע, בלי הרבה אנשים", "בא לי לזוז ולהזיע קצת", "קפה ושיחה טובה, בלי לחץ"];

type State =
  | { kind: "idle" }
  | { kind: "busy" }
  | { kind: "done"; understood: boolean; distress: boolean; matches: { id: string; reason: string }[] }
  | { kind: "error"; error: AiFail; code?: string };

/**
 * "ספרו מה בא לכם": כותבים במילים שלכם, ו-Gemini מציע עד 3 חוויות.
 * נשלח ל-Google רק מה שנכתב כאן ופרטי החוויות – בלי פרטים אישיים.
 * אם ה-AI לא עונה, הסינון הרגיל בדף ממשיך לעבוד כרגיל.
 */
export default function AiSearch({ className = "" }: { className?: string }) {
  const id = useId();
  const { user } = useUser();
  const [me] = useMyProfile();
  const all = useAllExperiences();
  const [text, setText] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });

  const search = async (q: string) => {
    if (q.trim().length < 2) return setState({ kind: "error", error: "bad" });
    if (!user) return setState({ kind: "error", error: "login" });
    setState({ kind: "busy" });
    const r = await callAi<{ understood: boolean; distress: boolean; matches: { id: string; reason: string }[] }>("search", {
      text: q.trim(),
      address: me.address ?? "x",
    });
    setState(r.ok ? { kind: "done", understood: r.data.understood !== false, distress: !!r.data.distress, matches: r.data.matches ?? [] } : { kind: "error", error: r.error, code: r.code });
  };

  const found =
    state.kind === "done"
      ? state.matches.flatMap((m) => {
          const e = all.find((x) => x.id === m.id);
          return e ? [{ ...m, e }] : [];
        })
      : [];

  return (
    <section aria-labelledby={`${id}-title`} className={`rounded-[2rem] bg-sand-100 p-6 md:p-8 ${className}`}>
      <h2 id={`${id}-title`} className="flex items-center gap-2 text-2xl font-extrabold text-ink-900 md:text-3xl">
        <Sparkles className="h-7 w-7 text-terracotta-500" aria-hidden="true" />
        ספרו מה בא לכם
      </h2>
      <p className="mt-1 text-ink-700">כותבים במילים שלכם, והבינה המלאכותית תמצא עד 3 חוויות שמתאימות.</p>

      <form
        className="mt-4 flex flex-col gap-3 sm:flex-row"
        onSubmit={(ev) => {
          ev.preventDefault();
          search(text);
        }}
      >
        <label htmlFor={`${id}-q`} className="sr-only">
          מה בא לכם?
        </label>
        <input
          id={`${id}-q`}
          value={text}
          maxLength={300}
          onChange={(ev) => setText(ev.target.value)}
          placeholder="למשל: בא לי משהו שקט בטבע, בלי הרבה אנשים"
          className="min-w-0 flex-1 rounded-full border border-sand-300 bg-white px-5 py-3.5 text-lg text-ink-900 placeholder:text-ink-500 focus:border-terracotta-500 focus:outline-none focus:ring-2 focus:ring-terracotta-500/30"
        />
        <button
          type="submit"
          disabled={state.kind === "busy"}
          aria-busy={state.kind === "busy"}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-terracotta-500 px-7 py-3.5 text-lg font-bold text-white shadow-md transition hover:bg-terracotta-600 disabled:opacity-60"
        >
          {state.kind === "busy" ? (
            <>
              <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
              מחפשים...
            </>
          ) : (
            "למצוא לי"
          )}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-ink-700">רעיונות:</span>
        {EXAMPLES.map((x) => (
          <button
            key={x}
            type="button"
            onClick={() => {
              setText(x);
              search(x);
            }}
            className="rounded-full border border-sand-300 bg-white px-3 py-1.5 font-medium text-ink-900 transition hover:border-terracotta-500"
          >
            {x}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-ink-700">
        רק מה שנכתב כאן ופרטי החוויות נשלחים לבינה המלאכותית של Google. בלי פרטים אישיים.
      </p>

      <div aria-live="polite">
        {state.kind === "error" && (
          <div role="alert" className="mt-5 rounded-2xl bg-white p-4 text-ink-900">
            <p className="font-semibold">
              {AI_ERROR_TEXT[state.error]}
              {codeText(state.code)}
            </p>
            {state.error === "login" ? (
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  href="/login"
                  className="rounded-full bg-terracotta-500 px-5 py-2.5 font-bold text-white transition hover:bg-terracotta-600"
                >
                  התחברות
                </Link>
                <Link
                  href="/signup"
                  className="rounded-full border-2 border-ink-900 px-5 py-2 font-semibold transition hover:bg-sand-50"
                >
                  הצטרפות
                </Link>
              </div>
            ) : (
              state.error !== "bad" && (
                <p className="mt-1 text-ink-700">
                  בינתיים אפשר{" "}
                  <Link href="/experiences" className="font-semibold text-terracotta-600 underline underline-offset-4">
                    לבחור לבד בדף החוויות
                  </Link>
                  , עם הסינון הרגיל.
                </p>
              )
            )}
          </div>
        )}

        {state.kind === "done" && state.distress && (
          <p className="mt-5 flex items-start gap-2 rounded-2xl bg-white p-4 text-ink-900">
            <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0 text-terracotta-600" aria-hidden="true" />
            <span>
              נשמע שקשה עכשיו. אם צריך לדבר עם מישהו, יש מי שמקשיב, בכל שעה.{" "}
              <Link href="/support" className="font-semibold text-terracotta-600 underline underline-offset-4">
                לקווי התמיכה
              </Link>
            </span>
          </p>
        )}
        {state.kind === "done" && !state.understood && (
          <p className="mt-5 rounded-2xl bg-white p-4 text-ink-900">
            <span className="font-semibold">לא בטוח שהבנו מה מחפשים.</span> אפשר לנסח אחרת, למשל &quot;בא לי משהו שקט
            בטבע&quot; או &quot;יום רע, צריך לצאת מהבית&quot;.
          </p>
        )}
        {state.kind === "done" &&
          state.understood &&
          (found.length > 0 ? (
            <>
              <h3 className="mt-6 text-xl font-bold text-ink-900">
                {found.length === 1 ? "מצאנו חוויה אחת שמתאימה" : `מצאנו ${found.length} חוויות שמתאימות`}
              </h3>
              <ul className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {found.map((m) => (
                  <li key={m.id} className="flex flex-col gap-3">
                    <p className="flex items-start gap-2 rounded-2xl bg-white p-3 font-medium text-ink-900">
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-terracotta-500" aria-hidden="true" />
                      {m.reason}
                    </p>
                    <ExperienceCard experience={m.e} />
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-5 rounded-2xl bg-white p-4 font-semibold text-ink-900">
              לא מצאנו חוויה שמתאימה בדיוק. אפשר לנסות לכתוב אחרת, או לבחור לבד בדף החוויות.
            </p>
          ))}
      </div>
    </section>
  );
}
