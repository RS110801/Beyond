"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, SearchX } from "lucide-react";
import ExperienceView from "./ExperienceView";
import { useAddr } from "./Addr";
import { fetchExperience, type ExperienceStatus } from "@/lib/experiences-db";
import type { Experience } from "@/lib/types";

type State =
  | { kind: "loading" }
  | { kind: "missing" }
  | { kind: "ok"; experience: Experience; status: ExperienceStatus; mine: boolean };

/** חוויה שנוצרה באתר: נטענת מ-Supabase */
export default function RemoteExperience({ id }: { id: string }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const a = useAddr();

  useEffect(() => {
    let alive = true;
    fetchExperience(id)
      .then((r) => alive && setState(r ? { kind: "ok", ...r } : { kind: "missing" }))
      .catch(() => alive && setState({ kind: "missing" }));
    return () => {
      alive = false;
    };
  }, [id]);

  if (state.kind === "loading") {
    return (
      <div className="mx-auto max-w-7xl px-5 pt-28 md:px-8" role="status">
        <p className="text-lg text-ink-700">טוענים את החוויה...</p>
      </div>
    );
  }

  if (state.kind === "missing") {
    return (
      <div className="mx-auto max-w-xl px-5 pb-16 pt-32 text-center">
        <SearchX className="mx-auto h-12 w-12 text-terracotta-500" aria-hidden="true" />
        <h1 className="mt-4 text-3xl font-extrabold text-ink-900">לא מצאנו את החוויה הזאת</h1>
        <p className="mt-2 text-lg text-ink-700">אולי היא בוטלה, או שעוד מחכה לאישור הצוות.</p>
        <Link
          href="/experiences"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-terracotta-500 px-6 py-3 text-lg font-bold text-white shadow-md transition hover:bg-terracotta-600"
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          לכל החוויות
        </Link>
      </div>
    );
  }

  return (
    <>
      {state.status !== "published" && (
        <div className="mx-auto max-w-7xl px-5 pt-24 md:px-8">
          <p
            role="status"
            className="flex items-start gap-2 rounded-2xl border-2 border-dashed border-terracotta-500 bg-terracotta-50 p-4 font-semibold text-ink-900"
          >
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-terracotta-700" aria-hidden="true" />
            {state.status === "pending"
              ? a(
                  "החוויה מחכה לבדיקה קצרה של הצוות. רק את/ה רואה אותה עכשיו, ואחרי האישור היא תופיע לכולם.",
                  "החוויה מחכה לבדיקה קצרה של הצוות. רק אתם רואים אותה עכשיו, ואחרי האישור היא תופיע לכולם.",
                )
              : "החוויה בוטלה, והיא לא מופיעה ברשימה."}
          </p>
        </div>
      )}
      <ExperienceView e={state.experience} remote mine={state.mine} />
    </>
  );
}
