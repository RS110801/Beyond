"use client";

import { useState } from "react";
import { Check, Copy, LoaderCircle, MessageCircleQuestion, Sparkles } from "lucide-react";
import { AI_ERROR_TEXT, callAi, codeText, type AiFail } from "@/lib/ai";

/** דף הניהול: 5 שאלות פתיחה לחוויה, לפי פרטי החוויה בלבד */
export default function IceBreakers({ experienceId }: { experienceId: string }) {
  const [busy, setBusy] = useState(false);
  const [questions, setQuestions] = useState<string[] | null>(null);
  const [error, setError] = useState<AiFail | "">("");
  const [code, setCode] = useState<string | undefined>();
  const [copied, setCopied] = useState(false);

  const make = async () => {
    setBusy(true);
    setError("");
    setCopied(false);
    const r = await callAi<{ questions: string[] }>("icebreakers", { experienceId });
    setBusy(false);
    if (r.ok) setQuestions(r.data.questions);
    else {
      setError(r.error);
      setCode(r.code);
    }
  };

  return (
    <section aria-labelledby="ice-title" className="mt-6 rounded-3xl border border-sand-200 bg-white p-6">
      <h2 id="ice-title" className="flex items-center gap-2 text-2xl font-bold text-ink-900">
        <MessageCircleQuestion className="h-6 w-6 text-terracotta-500" aria-hidden="true" />
        שאלות לשבירת קרח
      </h2>
      <p className="mt-1 text-ink-700">
        5 שאלות פתיחה קלילות שמתאימות לחוויה. הבינה המלאכותית מקבלת רק את פרטי החוויה, בלי שום מידע על המשתתפים.
      </p>

      <button
        type="button"
        onClick={make}
        disabled={busy}
        aria-busy={busy}
        className="mt-4 inline-flex items-center gap-2 rounded-full bg-terracotta-500 px-5 py-2.5 font-bold text-white transition hover:bg-terracotta-600 disabled:opacity-60"
      >
        {busy ? (
          <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
        ) : (
          <Sparkles className="h-5 w-5" aria-hidden="true" />
        )}
        {busy ? "כותבים שאלות..." : questions ? "שאלות אחרות" : "ליצור שאלות"}
      </button>

      <div aria-live="polite">
        {error && (
          <p role="alert" className="mt-4 rounded-2xl bg-sand-100 p-4 font-semibold text-terracotta-700">
            {AI_ERROR_TEXT[error]}
            {codeText(code)}
          </p>
        )}
        {questions && (
          <>
            <ol className="mt-5 list-decimal space-y-2 ps-6 text-lg text-ink-900 marker:font-bold marker:text-terracotta-600">
              {questions.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ol>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard
                  ?.writeText(questions.map((q, i) => `${i + 1}. ${q}`).join("\n"))
                  .then(() => setCopied(true))
                  .catch(() => {});
              }}
              className="mt-4 inline-flex items-center gap-2 rounded-full border-2 border-ink-900/20 px-4 py-2 font-semibold text-ink-900 transition hover:bg-sand-50"
            >
              {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
              {copied ? "הועתק" : "להעתיק"}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
