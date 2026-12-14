"use client";

import { useState } from "react";
import { Star } from "lucide-react";

/** "הייתם שם? ספרו לנו כמה זה באמת נגיש" – בשלב 4 יישמר בטבלת place_reviews */
export default function RateAccessibility({ placeName }: { placeName: string }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <p role="status" className="mt-5 rounded-2xl bg-terracotta-100 p-4 font-medium text-terracotta-700">
        תודה! הדירוג שלך עוזר לאנשים אחרים לצאת בביטחון.
      </p>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-5 w-full rounded-full border-2 border-ink-900 px-5 py-3 font-semibold text-ink-900 transition hover:bg-ink-900 hover:text-white"
      >
        הייתי שם, אני רוצה לדרג
      </button>
    );
  }

  return (
    <form
      className="mt-5 rounded-2xl bg-sand-50 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (rating) setSent(true);
      }}
    >
      <fieldset>
        <legend className="font-semibold">כמה {placeName} באמת נגיש?</legend>
        <div className="mt-2 flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              aria-pressed={rating === n}
              aria-label={`${n} מתוך 5`}
              className="rounded-lg p-1"
            >
              <Star
                aria-hidden="true"
                className={`h-8 w-8 transition ${n <= rating ? "fill-sunset-400 text-sunset-400" : "text-sand-300"}`}
              />
            </button>
          ))}
        </div>
      </fieldset>
      <label className="mt-3 block">
        <span className="font-medium">משהו שכדאי שאחרים יידעו? (לא חובה)</span>
        <textarea
          rows={2}
          className="mt-1.5 w-full rounded-xl border border-sand-300 bg-white p-3 focus:border-terracotta-500"
          placeholder="למשל: יש מדרגה אחת בכניסה, אבל יש רמפה מהצד"
        />
      </label>
      <button
        type="submit"
        disabled={!rating}
        className="mt-3 rounded-full bg-terracotta-500 px-6 py-2.5 text-lg font-bold text-white transition hover:bg-terracotta-600 disabled:cursor-not-allowed disabled:opacity-50"
      >
        שליחת דירוג
      </button>
    </form>
  );
}
