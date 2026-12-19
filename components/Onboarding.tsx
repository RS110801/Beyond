"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, PartyPopper } from "lucide-react";
import {
  AddressPicker,
  InterestPicker,
  MoodPicker,
  NeedPicker,
  PhotoPicker,
  PrefsPicker,
  RegionPicker,
  StoryPicker,
  fieldCls,
} from "./ProfileFields";
import SupportLink from "./SupportLink";
import { addr } from "@/lib/address";
import { readProfile, saveProfile, syncFromServer } from "@/lib/my-profile";
import { EMPTY_PREFS } from "@/lib/prefs";
import type { MyProfile } from "@/lib/types";

const STEPS = [
  { title: "קצת עליך", sub: "שם, איך לפנות אלייך, איפה את/ה בארץ, ותמונה אם בא לך." },
  { title: "מה את/ה אוהב/ת?", sub: "נבחר כמה דברים, וככה נמצא חוויות ואנשים שמתאימים לך." },
  { title: "מה עוזר לך?", sub: "נסמן רק מה שחשוב לך. רק מארחים של חוויות שהצטרפת אליהן יראו את זה, כדי להתכונן." },
  { title: "העדפות", sub: "שבת, כשרות, איזו קבוצה מתאימה לך ואלרגיות. ככה נראה לך קודם את מה שמתאים." },
  { title: "הסיפור שלי", sub: "את/ה מחליט/ה מי יודע מה קרה לך. אפשר לשנות את זה בכל רגע." },
];

/** אחרי ההרשמה: 5 שלבים קצרים, ואפשר לדלג על כל אחד */
export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [p, setP] = useState<MyProfile | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    setP(readProfile());
    // מי שמחובר/ת: מביאים את הפרופיל מהשרת (למשל אחרי לחיצה על הקישור במייל)
    let alive = true;
    syncFromServer().then(() => alive && setP(readProfile()));
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    // אחרי מעבר שלב – הפוקוס עובר לכותרת, כדי שקורא מסך ידע איפה הוא
    titleRef.current?.focus();
  }, [step]);

  if (!p) return <div className="min-h-[60vh]" />;

  const set = (patch: Partial<MyProfile>) => setP({ ...p, ...patch });
  const done = step >= STEPS.length;

  /** "דילוג" מחזיר את השלב הזה למה שהיה שמור, וממשיך */
  const skip = () => {
    const saved = readProfile();
    const restore: Partial<MyProfile>[] = [
      { address: saved.address, region: saved.region, photo: saved.photo },
      { interests: saved.interests, moods: saved.moods },
      { needs: saved.needs },
      { prefs: saved.prefs },
      { storyVisibility: saved.storyVisibility, story: saved.story },
    ];
    const next = { ...p, ...restore[step] };
    setP(next);
    go(step + 1, next);
  };

  const go = (to: number, profile: MyProfile = p) => {
    saveProfile(profile);
    setStep(to);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (done) {
    return (
      <div className="animate-fade-up mx-auto max-w-xl py-10 text-center">
        <PartyPopper className="mx-auto h-16 w-16 text-terracotta-500" aria-hidden="true" />
        <h1 ref={titleRef} tabIndex={-1} className="mt-5 text-4xl font-extrabold text-ink-900">
          {p.name}, {addr("ברוך/ה הבא/ה", p.address)} ל-BEYOND
        </h1>
        <p className="mt-3 text-lg leading-relaxed text-ink-700">
          הפרופיל שלך מוכן. אפשר לשנות כל דבר בו מתי שרוצים, ולראות בדיוק איך אחרים רואים אותך.
        </p>
        {p.verification !== "verified" && (
          <p className="mt-4 rounded-2xl bg-terracotta-50 p-4 text-ink-900">
            {addr("נשאר רק דבר אחד: כדי להצטרף לחוויות, מאמתים פעם אחת שאת/ה פצוע/ת צה\"ל.", p.address)}{" "}
            <Link href="/verify" className="font-bold text-terracotta-600 underline underline-offset-4">
              לאימות
            </Link>
          </p>
        )}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/experiences"
            className="rounded-full bg-terracotta-500 px-7 py-3.5 text-lg font-bold text-white shadow-md transition hover:bg-terracotta-600"
          >
            למצוא חוויה ראשונה
          </Link>
          <Link
            href="/profile"
            className="rounded-full border-2 border-ink-900 px-7 py-3.5 text-lg font-semibold transition hover:bg-sand-100"
          >
            לפרופיל שלי
          </Link>
        </div>
      </div>
    );
  }

  const s = STEPS[step];
  return (
    <div className="mx-auto max-w-2xl">
      {/* ---------- פס התקדמות ---------- */}
      <div>
        <p className="flex justify-between text-sm font-semibold text-ink-700">
          <span>
            שלב {step + 1} מתוך {STEPS.length}
          </span>
          <span>אפשר לדלג על כל שלב</span>
        </p>
        <div
          role="progressbar"
          aria-label="התקדמות בהרשמה"
          aria-valuemin={1}
          aria-valuemax={STEPS.length}
          aria-valuenow={step + 1}
          className="mt-2 flex gap-1.5"
        >
          {STEPS.map((_, i) => (
            <span
              key={i}
              className={`h-2.5 flex-1 rounded-full transition-colors duration-500 ${
                i <= step ? "bg-terracotta-500" : "bg-sand-200"
              }`}
            />
          ))}
        </div>
      </div>

      <div key={step} className="animate-fade-up mt-8">
        <h1 ref={titleRef} tabIndex={-1} className="text-3xl font-extrabold text-ink-900 outline-none md:text-4xl">
          {addr(s.title, p.address)}
        </h1>
        <p className="mt-2 text-lg leading-relaxed text-ink-700">{addr(s.sub, p.address)}</p>

        <div className="mt-7">
          {step === 0 && (
            <div className="space-y-7">
              <label className="block">
                <span className="font-semibold">איך לקרוא לך?</span>
                <input
                  value={p.name}
                  onChange={(e) => set({ name: e.target.value })}
                  autoComplete="given-name"
                  className={fieldCls}
                />
              </label>
              <AddressPicker value={p.address ?? "x"} onChange={(address) => set({ address })} />
              <RegionPicker value={p.region} onChange={(region) => set({ region })} address={p.address} />
              <PhotoPicker name={p.name} photo={p.photo} onChange={(photo) => set({ photo })} />
            </div>
          )}
          {step === 1 && (
            <div className="space-y-8">
              <InterestPicker value={p.interests} onChange={(interests) => set({ interests })} />
              <fieldset>
                <legend className="text-lg font-bold text-ink-900">בדרך כלל בא לי...</legend>
                <p className="mb-3 text-ink-700">אפשר לבחור כמה.</p>
                <MoodPicker value={p.moods ?? []} onChange={(moods) => set({ moods })} />
              </fieldset>
            </div>
          )}
          {step === 2 && (
            <>
              <NeedPicker value={p.needs} onChange={(needs) => set({ needs })} />
              <SupportLink className="mt-6" />
            </>
          )}
          {step === 3 && (
            <PrefsPicker value={p.prefs ?? EMPTY_PREFS} onChange={(prefs) => set({ prefs })} address={p.address} />
          )}
          {step === 4 && (
            <StoryPicker
              value={p.storyVisibility}
              story={p.story}
              onChange={(storyVisibility) => set({ storyVisibility })}
              onStory={(story) => set({ story })}
              address={p.address}
            />
          )}
        </div>
      </div>

      {/* ---------- כפתורים ---------- */}
      <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-sand-200 pt-6">
        {step > 0 && (
          <button
            type="button"
            onClick={() => go(step - 1)}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-3 font-semibold text-ink-700 hover:bg-sand-100"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            חזרה
          </button>
        )}
        <span className="flex-1" />
        <button
          type="button"
          onClick={skip}
          className="rounded-full px-5 py-3 font-semibold text-ink-700 underline underline-offset-4 hover:bg-sand-100"
        >
          דילוג
        </button>
        <button
          type="button"
          onClick={() => go(step + 1)}
          className="inline-flex items-center gap-1.5 rounded-full bg-terracotta-500 px-7 py-3.5 text-lg font-bold text-white shadow-md transition hover:bg-terracotta-600"
        >
          {step === STEPS.length - 1 ? "סיום" : "המשך"}
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
