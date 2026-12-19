"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, HeartHandshake, LoaderCircle, Sparkles } from "lucide-react";
import Avatar from "./Avatar";
import ProfilePeek from "./ProfilePeek";
import { useAddr } from "./Addr";
import { useUser } from "@/lib/auth";
import { useMyProfile } from "@/lib/my-profile";
import { useAllExperiences } from "@/lib/experiences-db";
import { useMyJoins } from "@/lib/joins";
import { byGender } from "@/lib/gender";
import { formatDate, INTERESTS, REGIONS } from "@/lib/labels";
import { AI_ERROR_TEXT, callAi, codeText, type AiFail } from "@/lib/ai";
import {
  answerProposal,
  fetchPublicPeople,
  sendProposal,
  useAiConsent,
  useProposals,
  withdrawProposal,
  type Proposal,
} from "@/lib/kindred";
import type { Category, Interest, PublicPerson } from "@/lib/types";

type Match = { person: PublicPerson; reason: string };

/** איזה סוג חוויה מתאים לכל תחביב (לסידור רשימת החוויות בהצעה) */
const INTEREST_CATEGORIES: Partial<Record<Interest, Category[]>> = {
  nature: ["nature"],
  stars: ["nature"],
  sea: ["nature", "sport"],
  photo: ["photo"],
  music: ["music"],
  sport: ["sport"],
  food: ["food"],
  coffee: ["talk", "food"],
};

const btn =
  "inline-flex items-center justify-center gap-2 rounded-full bg-terracotta-500 px-5 py-2.5 font-bold text-white transition hover:bg-terracotta-600 disabled:opacity-60";
const btnGhost =
  "rounded-full border-2 border-ink-900/20 px-4 py-2 font-semibold text-ink-900 transition hover:bg-sand-50 disabled:opacity-60";

/**
 * "מישהו שמבין": הבינה המלאכותית משווה סיפורים ומציעה עד 3 אנשים.
 * בלי צ'אט. הפעולה היחידה: להציע חוויה קבוצתית משותפת, והצד השני מאשר או דוחה.
 */
export default function Kindred() {
  const a = useAddr();
  const { user } = useUser();
  const [me] = useMyProfile();
  const [consent, setConsent] = useAiConsent();
  const proposals = useProposals();
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [matches, setMatches] = useState<Match[] | null>(null);
  // למה הרשימה ריקה (קוד קצר לבדיקה)
  const [emptyCode, setEmptyCode] = useState("");
  const [error, setError] = useState<AiFail | "">("");
  const [code, setCode] = useState<string | undefined>();

  if (!user) return null;

  const storyOk = me.storyVisibility !== "none" && !!me.story?.trim();
  const verified = me.verification === "verified";

  const find = async () => {
    setBusy(true);
    setError("");
    setEmptyCode("");
    const r = await callAi<{ matches: { id: string; reason: string }[]; empty?: string }>("match", {});
    if (r.ok) {
      if (r.data.empty) setEmptyCode(r.data.empty);
      // הפרטים הציבוריים נטענים בנפרד, דרך כללי האבטחה הרגילים
      const people = await fetchPublicPeople(r.data.matches.map((m) => m.id));
      const found = r.data.matches.flatMap((m) => {
        const person = people.find((p) => p.id === m.id);
        return person ? [{ person, reason: m.reason }] : [];
      });
      // E4 = השרת מצא אנשים, אבל לא הצלחנו לטעון את הפרופיל הציבורי שלהם
      if (found.length === 0 && r.data.matches.length > 0) setEmptyCode(`E4-${r.data.matches.length}/${people.length}`);
      setMatches(found);
    }
    setBusy(false);
    if (!r.ok) {
      setError(r.error);
      setCode(r.code);
    }
  };

  return (
    <section aria-labelledby="kindred-title" className="mt-12 rounded-[2rem] bg-sand-100 p-6 md:p-8">
      <h2 id="kindred-title" className="flex items-center gap-2 text-3xl font-extrabold text-ink-900">
        <HeartHandshake className="h-8 w-8 text-terracotta-500" aria-hidden="true" />
        מישהו שמבין
      </h2>
      <p className="mt-2 max-w-2xl text-ink-700">
        הבינה המלאכותית משווה בין הסיפורים ומציעה עד 3 אנשים שעברו משהו דומה. אין כאן צ&apos;אט: אפשר רק להציע חוויה
        קבוצתית משותפת, והמפגש תמיד בקבוצה.
      </p>

      <div className="mt-5">
        {!verified ? (
          <p className="rounded-2xl bg-white p-4 text-ink-900">
            {AI_ERROR_TEXT.verify}{" "}
            <Link href="/verify" className="font-semibold text-terracotta-600 underline underline-offset-4">
              לאימות
            </Link>
          </p>
        ) : !storyOk ? (
          <p className="rounded-2xl bg-white p-4 text-ink-900">
            {a(
              "כדי להשתמש בזה צריך לכתוב את הסיפור שלך, ולבחור שהוא גלוי ל\"מי שעבר משהו דומה\" או ל\"כולם\". אפשר לעשות את זה בעריכת הפרופיל, למעלה.",
            )}
          </p>
        ) : consent === null ? (
          <LoaderCircle className="h-6 w-6 animate-spin text-terracotta-500" aria-label="טוען" />
        ) : !consent ? (
          <div className="rounded-2xl bg-white p-5">
            <p className="font-bold text-ink-900">לפני השימוש הראשון</p>
            <p className="mt-1 text-ink-900">הסיפור שלך יישלח לבינה מלאכותית של Google לצורך ההתאמה.</p>
            <p className="mt-1 text-sm text-ink-700">
              בלי השם שלך ובלי פרטים אחרים. גם הסיפורים של האחרים נשלחים רק אם הם הסכימו לכך. אפשר לבטל את ההסכמה בכל
              רגע.
            </p>
            <label className="mt-4 flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={agree}
                onChange={(ev) => setAgree(ev.target.checked)}
                className="mt-1 h-5 w-5 accent-terracotta-500"
              />
              <span className="font-semibold text-ink-900">{a("אני מסכים/ה")}</span>
            </label>
            <button
              type="button"
              disabled={!agree || busy}
              onClick={async () => {
                setBusy(true);
                const ok = await setConsent(true);
                setBusy(false);
                if (!ok) setError("failed");
              }}
              className={`${btn} mt-4`}
            >
              להמשיך
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={find} disabled={busy} aria-busy={busy} className={btn}>
              {busy ? (
                <>
                  <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
                  מחפשים...
                </>
              ) : (
                <>
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                  למצוא אנשים שמבינים
                </>
              )}
            </button>
            <button
              type="button"
              onClick={async () => {
                if (await setConsent(false)) {
                  setMatches(null);
                  setAgree(false);
                }
              }}
              className="text-sm font-medium text-ink-700 underline underline-offset-4 hover:text-ink-900"
            >
              לבטל את ההסכמה לשליחת הסיפור
            </button>
          </div>
        )}
      </div>

      <div aria-live="polite">
        {error && (
          <p role="alert" className="mt-4 rounded-2xl bg-white p-4 font-semibold text-terracotta-700">
            {AI_ERROR_TEXT[error]}
            {codeText(code)}
          </p>
        )}
        {matches &&
          (matches.length > 0 ? (
            <ul className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
              {matches.map((m) => (
                <MatchCard key={m.person.id} m={m} />
              ))}
            </ul>
          ) : (
            <p className="mt-5 rounded-2xl bg-white p-4 text-ink-900">
              עוד לא מצאנו מישהו שמתאים. ככל שיותר אנשים ישתפו, יהיו יותר התאמות. אפשר לנסות שוב בעוד כמה ימים.
              {codeText(emptyCode)}
            </p>
          ))}
      </div>

      {proposals && proposals.length > 0 && <Proposals list={proposals} />}
    </section>
  );
}

/** אדם שהבינה המלאכותית הציעה, עם "להציע חוויה משותפת" */
export function MatchCard({ m }: { m: Match }) {
  const { person } = m;
  const [me] = useMyProfile();
  const all = useAllExperiences();
  const today = new Date().toISOString().slice(0, 10);
  // תחביבים משותפים – מחושב כאן, בלי AI ובלי לשלוח לשום מקום
  const shared = person.interests.filter((i) => me.interests.includes(i));
  const cats = new Set(shared.flatMap((i) => INTEREST_CATEGORIES[i] ?? []));
  const upcoming = all.filter((e) => e.date >= today);
  const fit = upcoming.filter((e) => cats.has(e.category));
  const rest = upcoming.filter((e) => !cats.has(e.category));
  const [open, setOpen] = useState(false);
  const [exp, setExp] = useState("");
  const [state, setState] = useState<"" | "busy" | "sent" | "dup" | "error">("");
  const chosen = exp || fit[0]?.id || rest[0]?.id || "";
  const option = (e: (typeof upcoming)[number]) => (
    <option key={e.id} value={e.id}>
      {e.title} · {formatDate(e.date, "short")}
    </option>
  );

  return (
    <li className="flex flex-col rounded-3xl bg-white p-5">
      <div className="flex items-center gap-3">
        <Avatar name={person.name} src={person.avatar} size="md" />
        <div className="min-w-0">
          <p className="text-lg font-bold text-ink-900">{person.name}</p>
          <p className="text-sm text-ink-700">{REGIONS[person.region] ?? ""}</p>
          <ProfilePeek
            person={person}
            label={`הפרופיל הקצר של ${person.name}`}
            className="text-sm font-semibold text-terracotta-600 underline underline-offset-4 hover:text-terracotta-700"
          >
            לפרופיל הקצר
          </ProfilePeek>
        </div>
      </div>
      <p className="mt-3 flex items-start gap-2 text-ink-900">
        <Sparkles className="mt-1 h-4 w-4 shrink-0 text-terracotta-500" aria-hidden="true" />
        {m.reason}
      </p>
      {shared.length > 0 && (
        <p className="mt-2 flex items-start gap-2 text-ink-700">
          <Heart className="mt-1 h-4 w-4 shrink-0 text-terracotta-500" aria-hidden="true" />
          <span>
            <span className="font-semibold text-ink-900">שניכם אוהבים:</span>{" "}
            {shared.map((i) => INTERESTS[i].label).join(", ")}
          </span>
        </p>
      )}
      <div className="flex-1" />

      {state === "sent" ? (
        <p role="status" className="mt-4 rounded-2xl bg-terracotta-100 p-3 font-semibold text-terracotta-700">
          ההצעה נשלחה ✓ {person.name} {byGender(person, "יראה", "תראה")} אותה בפרופיל.
        </p>
      ) : !open ? (
        <button type="button" onClick={() => setOpen(true)} className={`${btn} mt-4`}>
          להציע חוויה משותפת
        </button>
      ) : upcoming.length === 0 ? (
        <p className="mt-4 text-ink-700">אין כרגע חוויות קרובות להציע.</p>
      ) : (
        <div className="mt-4">
          <label className="block">
            <span className="text-sm font-semibold text-ink-700">איזו חוויה?</span>
            <select
              value={chosen}
              onChange={(ev) => setExp(ev.target.value)}
              className="mt-1 w-full rounded-xl border border-sand-300 bg-white p-2.5"
            >
              {fit.length > 0 ? (
                <>
                  <optgroup label="מתאימות לתחביבים של שניכם">{fit.map(option)}</optgroup>
                  {rest.length > 0 && <optgroup label="כל השאר">{rest.map(option)}</optgroup>}
                </>
              ) : (
                rest.map(option)
              )}
            </select>
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={state === "busy" || !chosen}
              onClick={async () => {
                setState("busy");
                const r = await sendProposal(person.id, chosen);
                setState(r === "ok" ? "sent" : r);
              }}
              className={btn}
            >
              {state === "busy" ? "שולחים..." : "לשלוח הצעה"}
            </button>
            <button type="button" onClick={() => setOpen(false)} className={btnGhost}>
              ביטול
            </button>
          </div>
          {state === "dup" && <p className="mt-2 text-sm font-semibold text-terracotta-700">כבר הצעת את החוויה הזו.</p>}
          {state === "error" && (
            <p className="mt-2 text-sm font-semibold text-terracotta-700">השליחה לא הצליחה. כדאי לנסות שוב.</p>
          )}
        </div>
      )}
    </li>
  );
}

/** הצעות שקיבלתי ושלחתי */
function Proposals({ list }: { list: Proposal[] }) {
  const a = useAddr();
  const incoming = list.filter((p) => !p.outgoing);
  const outgoing = list.filter((p) => p.outgoing);
  const [busy, setBusy] = useState("");
  // החוויות שכבר נרשמתי אליהן – כדי לא לבקש להירשם שוב
  const joins = useMyJoins();
  const joined = (p: Proposal) => !!joins?.some((j) => j.experienceId === p.experience.id);

  const act = async (id: string, fn: () => Promise<boolean>) => {
    setBusy(id);
    await fn();
    setBusy("");
  };

  const when = (p: Proposal) => `${formatDate(p.experience.date, "short")} · ${p.experience.start}`;
  const expLink = (p: Proposal) => (
    <Link
      href={`/experiences/${p.experience.id}`}
      className="font-semibold text-terracotta-600 underline-offset-4 hover:underline"
    >
      {p.experience.title}
    </Link>
  );

  return (
    <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
      {incoming.length > 0 && (
        <div>
          <h3 className="text-xl font-bold text-ink-900">הצעות שקיבלתי</h3>
          <ul className="mt-3 space-y-3">
            {incoming.map((p) => (
              <li key={p.id} className="rounded-2xl bg-white p-4">
                <div className="flex items-center gap-3">
                  <Avatar name={p.other.name} src={p.other.photo} size="sm" />
                  <p className="text-ink-900">
                    <span className="font-bold">{p.other.name}</span>{" "}
                    {byGender(p.other, "מציע", "מציעה")} להגיע יחד ל{expLink(p)} ({when(p)})
                  </p>
                </div>
                {p.status === "pending" && joined(p) && (
                  <p className="mt-2 text-ink-700">כבר נרשמת לחוויה הזאת.</p>
                )}
                {p.status === "pending" ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy === p.id}
                      onClick={() => act(p.id, () => answerProposal(p.id, "accepted"))}
                      className={btn}
                    >
                      {a("אשמח, אני בא/ה", "אשמח להגיע")}
                    </button>
                    <button
                      type="button"
                      disabled={busy === p.id}
                      onClick={() => act(p.id, () => answerProposal(p.id, "declined"))}
                      className={btnGhost}
                    >
                      לא הפעם
                    </button>
                  </div>
                ) : p.status === "accepted" ? (
                  joined(p) || p.iAmHost ? (
                    <p className="mt-3 text-ink-900">
                      {a("אישרת ✓", "אישרתם ✓")}{" "}
                      {p.iAmHost ? "נתראה בחוויה שלך." : "כבר נרשמת לחוויה, אז הכל מוכן. נתראה שם."}
                    </p>
                  ) : (
                    <p className="mt-3 text-ink-900">
                      {a("אישרת ✓ כדי לשמור מקום, צריך גם להצטרף לחוויה:", "אישרתם ✓ כדי לשמור מקום, צריך גם להצטרף לחוויה:")}{" "}
                      {expLink(p)}
                    </p>
                  )
                ) : (
                  <p className="mt-3 text-ink-700">{a("ענית \"לא הפעם\".", "עניתם \"לא הפעם\".")}</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {outgoing.length > 0 && (
        <div>
          <h3 className="text-xl font-bold text-ink-900">הצעות ששלחתי</h3>
          <ul className="mt-3 space-y-3">
            {outgoing.map((p) => (
              <li key={p.id} className="rounded-2xl bg-white p-4">
                <div className="flex items-center gap-3">
                  <Avatar name={p.other.name} src={p.other.photo} size="sm" />
                  <p className="text-ink-900">
                    ל<span className="font-bold">{p.other.name}</span>: {expLink(p)} ({when(p)})
                  </p>
                </div>
                <p className="mt-2 text-ink-700">
                  {p.status === "pending"
                    ? "מחכה לתשובה"
                    : p.status === "accepted"
                      ? `${p.other.name} ${byGender(p.other, "אישר", "אישרה")} ✓ ` +
                        (p.iAmHost
                          ? "נתראה בחוויה שלך."
                          : joined(p)
                            ? "נתראה בחוויה."
                            : "כדי לשמור לך מקום, צריך להצטרף גם לחוויה.")
                      : "הפעם זה לא הסתדר. זה בסדר."}
                </p>
                {p.status === "pending" && (
                  <button
                    type="button"
                    disabled={busy === p.id}
                    onClick={() => act(p.id, () => withdrawProposal(p.id))}
                    className="mt-2 text-sm font-medium text-ink-700 underline underline-offset-4 hover:text-ink-900"
                  >
                    לבטל את ההצעה
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
