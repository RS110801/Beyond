"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Lock, SearchX } from "lucide-react";
import ManageView from "./ManageView";
import { useTaken } from "@/lib/joins";
import { fetchHostManage, type ManageData } from "@/lib/experiences-db";

type State = { kind: "loading" } | { kind: "missing" } | { kind: "ok"; data: ManageData };

/** דף הניהול של חוויה שנוצרה באתר. רק המארח/ת שלה רואה את הפרטים */
export default function HostManage({ id }: { id: string }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const taken = useTaken(id, 0);

  useEffect(() => {
    let alive = true;
    fetchHostManage(id)
      .then((d) => alive && setState(d ? { kind: "ok", data: d } : { kind: "missing" }))
      .catch(() => alive && setState({ kind: "missing" }));
    return () => {
      alive = false;
    };
  }, [id]);

  if (state.kind === "loading") {
    return (
      <div className="mx-auto max-w-3xl px-5 pt-28 md:px-8" role="status">
        <p className="text-lg text-ink-700">טוענים את דף הניהול...</p>
      </div>
    );
  }

  if (state.kind === "missing" || !state.data.mine) {
    const missing = state.kind === "missing";
    const Icon = missing ? SearchX : Lock;
    return (
      <div className="mx-auto max-w-xl px-5 pb-16 pt-32 text-center">
        <Icon className="mx-auto h-12 w-12 text-terracotta-500" aria-hidden="true" />
        <h1 className="mt-4 text-3xl font-extrabold text-ink-900">
          {missing ? "לא מצאנו את החוויה הזאת" : "הדף הזה רק למארחים של החוויה"}
        </h1>
        <p className="mt-2 text-lg text-ink-700">
          {missing
            ? "אולי היא בוטלה, או שצריך להתחבר לחשבון שיצר אותה."
            : "כאן מופיעים פרטים על המשתתפים, ולכן רק מי שמארחים את החוויה יכולים להיכנס."}
        </p>
        <Link
          href={missing ? "/experiences" : `/experiences/${id}`}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-terracotta-500 px-6 py-3 text-lg font-bold text-white shadow-md transition hover:bg-terracotta-600"
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          {missing ? "לכל החוויות" : "לדף החוויה"}
        </Link>
      </div>
    );
  }

  const d = state.data;
  return (
    <ManageView
      e={d.experience}
      demo={false}
      status={d.status}
      taken={taken}
      people={d.people}
      allergies={d.allergies}
      needs={d.needs}
      waiting={d.waiting}
      feedback={d.feedback}
    />
  );
}
