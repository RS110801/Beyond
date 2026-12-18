"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { useAddr } from "./Addr";
import { formatDate } from "@/lib/labels";
import { submitFeedback, useMyFeedbackIds, type Accessible } from "@/lib/feedback";
import type { Experience } from "@/lib/types";

/** "איך היה?" – לכל חוויה שעברה ועוד לא נתתי עליה משוב */
export default function FeedbackPrompt({ past }: { past: Experience[] }) {
  const done = useMyFeedbackIds();
  const [thanked, setThanked] = useState<string[]>([]);
  if (!done) return null;
  const open = past.filter((e) => !done.includes(e.id) || thanked.includes(e.id));
  if (open.length === 0) return null;

  return (
    <section aria-labelledby="feedback-title" className="mt-12">
      <h2 id="feedback-title" className="text-3xl font-extrabold text-ink-900">
        איך היה?
      </h2>
      <p className="mt-1 text-ink-700">שלוש שאלות קצרות. המארחים רואים רק סיכום, בלי שמות.</p>
      <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        {open.map((e) => (
          <FeedbackCard key={e.id} e={e} thanked={thanked.includes(e.id)} onDone={() => setThanked((t) => [...t, e.id])} />
        ))}
      </ul>
    </section>
  );
}

function Choice<T extends string | boolean>({
  value,
  current,
  onPick,
  children,
}: {
  value: T;
  current: T | null;
  onPick: (v: T) => void;
  children: React.ReactNode;
}) {
  const on = current === value;
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onPick(value)}
      className={`rounded-full border-2 px-4 py-1.5 font-semibold transition ${
        on ? "border-terracotta-500 bg-terracotta-500 text-white" : "border-sand-300 bg-white text-ink-900 hover:border-terracotta-500"
      }`}
    >
      {children}
    </button>
  );
}

function FeedbackCard({ e, thanked, onDone }: { e: Experience; thanked: boolean; onDone: () => void }) {
  const a = useAddr();
  const [rating, setRating] = useState(0);
  const [again, setAgain] = useState<boolean | null>(null);
  const [accessible, setAccessible] = useState<Accessible | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  if (thanked) {
    return (
      <li role="status" className="rounded-3xl bg-terracotta-100 p-5 font-semibold text-terracotta-700">
        תודה על המשוב על &quot;{e.title}&quot;! ✓
      </li>
    );
  }

  return (
    <li className="rounded-3xl border border-sand-200 bg-white p-5">
      <p className="text-lg font-bold text-ink-900">{e.title}</p>
      <p className="text-sm text-ink-700">{formatDate(e.date, "short")}</p>

      <fieldset className="mt-4">
        <legend className="font-semibold text-ink-900">איך היה, מ-1 עד 5?</legend>
        <div className="mt-1 flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={rating === n}
              aria-label={`${n} מתוך 5`}
              onClick={() => setRating(n)}
              className="rounded-full p-1 transition hover:scale-110"
            >
              <Star
                className={`h-8 w-8 ${n <= rating ? "fill-terracotta-500 text-terracotta-500" : "text-sand-300"}`}
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-4">
        <legend className="font-semibold text-ink-900">{a("הייתי מגיע/ה שוב?")}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          <Choice value={true} current={again} onPick={setAgain}>
            כן
          </Choice>
          <Choice value={false} current={again} onPick={setAgain}>
            לא
          </Choice>
        </div>
      </fieldset>

      <fieldset className="mt-4">
        <legend className="font-semibold text-ink-900">המקום היה נגיש כמו שהובטח?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          <Choice<Accessible> value="yes" current={accessible} onPick={setAccessible}>
            כן
          </Choice>
          <Choice<Accessible> value="partial" current={accessible} onPick={setAccessible}>
            חלקית
          </Choice>
          <Choice<Accessible> value="no" current={accessible} onPick={setAccessible}>
            לא
          </Choice>
        </div>
      </fieldset>

      <button
        type="button"
        disabled={!rating || busy}
        onClick={async () => {
          setBusy(true);
          setFailed(false);
          const ok = await submitFeedback(e.id, { rating, wouldReturn: again, accessible });
          setBusy(false);
          if (ok) onDone();
          else setFailed(true);
        }}
        className="mt-5 rounded-full bg-terracotta-500 px-6 py-2.5 font-bold text-white transition hover:bg-terracotta-600 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? "שולחים..." : "לשלוח"}
      </button>
      {!rating && <p className="mt-2 text-sm text-ink-700">צריך לבחור לפחות דירוג.</p>}
      {failed && (
        <p role="alert" className="mt-2 text-sm font-semibold text-terracotta-700">
          השליחה לא הצליחה. כדאי לנסות שוב בעוד רגע.
        </p>
      )}
    </li>
  );
}
