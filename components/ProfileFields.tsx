"use client";

// חלקי הטופס של הפרופיל. משמשים גם בהרשמה (welcome) וגם בעריכת הפרופיל.
import { useId, useState } from "react";
import { Camera, Check, Lock, Plus, Trash2, X } from "lucide-react";
import Avatar from "./Avatar";
import { INTERESTS, INTEREST_IDS, MOODS, NEEDS, NEED_IDS, REGIONS, STORY_OPTIONS } from "@/lib/labels";
import { resizePhoto } from "@/lib/my-profile";
import { ADDRESS_OPTIONS, addr } from "@/lib/address";
import { ALLERGY_PRESETS, GROUPS, GROUP_TYPES } from "@/lib/prefs";
import type { Address, GroupType, Interest, Mood, NeedId, Prefs, Region, StoryVisibility } from "@/lib/types";

export const fieldCls =
  "mt-1.5 w-full rounded-2xl border border-sand-300 bg-white px-4 py-3.5 text-ink-900 focus:border-terracotta-500";

function toggle<T>(list: T[], x: T) {
  return list.includes(x) ? list.filter((y) => y !== x) : [...list, x];
}

export function PhotoPicker({
  name,
  photo,
  onChange,
}: {
  name: string;
  photo?: string;
  onChange: (p: string | undefined) => void;
}) {
  const id = useId();
  const [err, setErr] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-5">
      <Avatar name={name || "?"} src={photo} size="xl" />
      <div className="min-w-0">
        <label
          htmlFor={id}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border-2 border-ink-900 px-5 py-2.5 font-semibold transition hover:bg-sand-100 focus-within:outline focus-within:outline-3 focus-within:outline-terracotta-700"
        >
          <Camera className="h-5 w-5" aria-hidden="true" />
          {photo ? "להחליף תמונה" : "להוסיף תמונה"}
          <input
            id={id}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                setErr("");
                onChange(await resizePhoto(f));
              } catch {
                setErr("לא הצלחנו לפתוח את התמונה. אפשר לנסות אחרת.");
              }
            }}
          />
        </label>
        {photo && (
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="ms-2 inline-flex items-center gap-1 rounded-full px-3 py-2 text-ink-700 hover:bg-sand-100"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            להסיר
          </button>
        )}
        <p className="mt-2 text-sm text-ink-500">
          לא חובה. בלי תמונה נראה עיגול עם האות הראשונה של השם.
        </p>
        {err && (
          <p role="alert" className="mt-1 text-sm text-terracotta-700">
            {err}
          </p>
        )}
      </div>
    </div>
  );
}

export function AddressPicker({ value, onChange }: { value: Address; onChange: (a: Address) => void }) {
  return (
    <fieldset>
      <legend className="font-semibold">איך לפנות אלייך?</legend>
      <p className="mt-0.5 text-sm text-ink-500">ככה ייכתבו הטקסטים באתר בשבילך. אפשר לשנות מתי שרוצים.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {ADDRESS_OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={value === o.id}
            onClick={() => onChange(o.id)}
            className={`rounded-2xl border-2 px-5 py-2.5 text-start transition ${
              value === o.id
                ? "border-terracotta-700 bg-terracotta-700 text-white"
                : "border-sand-300 bg-white text-ink-900 hover:border-terracotta-700"
            }`}
          >
            <span className="block text-lg font-bold">{o.label}</span>
            <span className={`block text-sm ${value === o.id ? "text-white/90" : "text-ink-500"}`}>{o.example}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function RegionPicker({
  value,
  onChange,
  address,
}: {
  value: Region;
  onChange: (r: Region) => void;
  address?: Address;
}) {
  return (
    <fieldset>
      <legend className="font-semibold">{addr("איפה את/ה גר/ה?", address)}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {(Object.keys(REGIONS) as Region[]).map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={value === r}
            onClick={() => onChange(r)}
            className={`rounded-full border-2 px-4 py-2 font-medium transition ${
              value === r
                ? "border-terracotta-700 bg-terracotta-700 text-white"
                : "border-sand-300 bg-white text-ink-900 hover:border-terracotta-700"
            }`}
          >
            {REGIONS[r]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function InterestPicker({ value, onChange }: { value: Interest[]; onChange: (v: Interest[]) => void }) {
  return (
    <ul className="flex flex-wrap gap-2.5" aria-label="תחומי עניין">
      {INTEREST_IDS.map((i) => {
        const on = value.includes(i);
        return (
          <li key={i}>
            <button
              type="button"
              aria-pressed={on}
              onClick={() => onChange(toggle(value, i))}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-lg font-semibold transition ${
                on ? `${INTERESTS[i].cls} ring-2 ring-ink-900` : "bg-white text-ink-700 ring-1 ring-sand-300 hover:ring-ink-500"
              }`}
            >
              {on && <Check className="h-4 w-4" aria-hidden="true" />}
              {INTERESTS[i].label}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** "בדרך כלל בא לי" – בחירה מרובה */
export function MoodPicker({ value, onChange }: { value: Mood[]; onChange: (v: Mood[]) => void }) {
  return (
    <ul className="flex flex-wrap gap-2.5" aria-label="בדרך כלל בא לי">
      {(Object.keys(MOODS) as Mood[]).map((m) => {
        const on = value.includes(m);
        const M = MOODS[m];
        return (
          <li key={m}>
            <button
              type="button"
              aria-pressed={on}
              onClick={() => onChange(toggle(value, m))}
              className={`inline-flex items-center gap-1.5 rounded-full border-2 px-5 py-2.5 font-semibold transition ${
                on ? "border-ink-900 bg-ink-900 text-white" : "border-sand-300 bg-white text-ink-900 hover:border-ink-900"
              }`}
            >
              {on ? <Check className="h-4 w-4" aria-hidden="true" /> : <M.icon className="h-4 w-4 text-terracotta-500" aria-hidden="true" />}
              {M.label}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function NeedPicker({ value, onChange }: { value: NeedId[]; onChange: (v: NeedId[]) => void }) {
  return (
    <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2" aria-label="מה עוזר לי">
      {NEED_IDS.map((n) => {
        const N = NEEDS[n];
        const on = value.includes(n);
        return (
          <li key={n}>
            <button
              type="button"
              aria-pressed={on}
              onClick={() => onChange(toggle(value, n))}
              className={`flex w-full items-start gap-3 rounded-2xl border-2 p-3.5 text-start transition ${
                on ? "border-terracotta-500 bg-sand-100" : "border-sand-200 bg-white hover:border-sand-300"
              }`}
            >
              <span
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                  on ? "bg-terracotta-700 text-white" : "bg-terracotta-100 text-terracotta-700"
                }`}
              >
                <N.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-semibold text-ink-900">{N.label}</span>
                <span className="block text-sm text-ink-500">{N.hint}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function StoryPicker({
  value,
  story,
  onChange,
  onStory,
  address,
}: {
  value: StoryVisibility;
  story: string;
  onChange: (v: StoryVisibility) => void;
  onStory: (s: string) => void;
  address?: Address;
}) {
  const name = useId();
  return (
    <div>
      <fieldset>
        <legend className="sr-only">מי יודע את הסיפור שלי?</legend>
        <div className="grid gap-3">
          {(Object.keys(STORY_OPTIONS) as StoryVisibility[]).map((v) => {
            const o = STORY_OPTIONS[v];
            const on = value === v;
            return (
              <label
                key={v}
                className={`flex cursor-pointer items-start gap-4 rounded-2xl border-2 p-4 transition focus-within:outline focus-within:outline-3 focus-within:outline-terracotta-700 ${
                  on ? "border-terracotta-500 bg-terracotta-50" : "border-sand-200 bg-white hover:border-sand-300"
                }`}
              >
                <input
                  type="radio"
                  name={name}
                  checked={on}
                  onChange={() => onChange(v)}
                  className="sr-only"
                />
                <span
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${
                    on ? "bg-terracotta-500 text-white" : "bg-terracotta-100 text-terracotta-600"
                  }`}
                >
                  <o.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-lg font-bold text-ink-900">{o.title}</span>
                  <span className="mt-0.5 block leading-relaxed text-ink-700">{addr(o.desc, address)}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      {value !== "none" && (
        <label className="mt-5 block">
          <span className="font-semibold">רוצה לכתוב כמה מילים? (לא חובה)</span>
          <textarea
            rows={3}
            maxLength={300}
            value={story}
            onChange={(e) => onStory(e.target.value)}
            className={fieldCls}
            placeholder="מה שבא לך לספר, במילים שלך. אפשר גם משפט אחד."
          />
          <span className="mt-1 block text-sm text-ink-500">{story.length}/300</span>
        </label>
      )}
    </div>
  );
}

/** כפתור בחירה (כן/לא) בסגנון אחיד */
function PrefChip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 font-semibold transition ${
        on ? "bg-terracotta-700 text-white" : "bg-white text-ink-900 ring-1 ring-sand-300 hover:ring-ink-500"
      }`}
    >
      {on && <Check className="h-4 w-4" aria-hidden="true" />}
      {children}
    </button>
  );
}

/** "העדפות": שבת, כשרות, סוג קבוצה ואלרגיות */
export function PrefsPicker({
  value,
  onChange,
  address,
}: {
  value: Prefs;
  onChange: (v: Prefs) => void;
  address?: Address;
}) {
  const a = (t: string) => addr(t, address);
  const [adding, setAdding] = useState(false);
  const [custom, setCustom] = useState("");
  const inputId = useId();
  const set = (patch: Partial<Prefs>) => onChange({ ...value, ...patch });
  const presetLabels = ALLERGY_PRESETS.map((p) => p.label);
  const customAllergies = value.allergies.filter((x) => !presetLabels.includes(x));

  // "אין לי הגבלות": בלי שבת/כשר/צמחוני. בחירה באחד מהם מורידה אותו, ולהפך
  const noLimits = !!value.noLimits && !value.shabbat && !value.kosher && !value.vegetarian;
  const noAllergies = !!value.noAllergies && value.allergies.length === 0;

  const toggleGroup = (g: GroupType | "any") => {
    if (g === "any") return set({ groups: value.groups.includes("any") ? [] : ["any"] });
    set({ groups: toggle(value.groups.filter((x) => x !== "any"), g) });
  };
  const addCustom = () => {
    const t = custom.trim();
    if (t && !value.allergies.includes(t)) set({ allergies: [...value.allergies, t], noAllergies: false });
    setCustom("");
    setAdding(false);
  };

  return (
    <div className="space-y-7">
      <fieldset>
        <legend className="font-semibold text-ink-900">מה מתאים לי</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          <PrefChip
            on={noLimits}
            onClick={() =>
              set(noLimits ? { noLimits: false } : { noLimits: true, shabbat: false, kosher: false, vegetarian: false })
            }
          >
            אין לי הגבלות
          </PrefChip>
          <PrefChip on={value.shabbat} onClick={() => set({ shabbat: !value.shabbat, noLimits: false })}>
            {a("שומר/ת שבת")}
          </PrefChip>
          <PrefChip on={value.kosher} onClick={() => set({ kosher: !value.kosher, noLimits: false })}>
            {a("אוכל/ת רק כשר")}
          </PrefChip>
          <PrefChip on={value.vegetarian} onClick={() => set({ vegetarian: !value.vegetarian, noLimits: false })}>
            {a("צמחוני/ת או טבעוני/ת")}
          </PrefChip>
        </div>
      </fieldset>

      <fieldset>
        <legend className="font-semibold text-ink-900">
          איזו קבוצה מתאימה לי? <span className="font-normal text-ink-500">(אפשר לבחור כמה)</span>
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {GROUP_TYPES.map((g) => (
            <PrefChip key={g} on={value.groups.includes(g)} onClick={() => toggleGroup(g)}>
              {g === "families" ? "משפחות עם ילדים" : GROUPS[g].label}
            </PrefChip>
          ))}
          <PrefChip on={value.groups.includes("any")} onClick={() => toggleGroup("any")}>
            לא משנה לי
          </PrefChip>
        </div>
      </fieldset>

      <fieldset>
        <legend className="font-semibold text-ink-900">אלרגיות או רגישויות במזון</legend>
        <p className="mt-1 flex items-start gap-1.5 text-sm text-ink-700">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-terracotta-700" aria-hidden="true" />
          רק המארח של חוויה שהצטרפת אליה יראה את זה, כדי שיוכל להתכונן.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <PrefChip
            on={noAllergies}
            onClick={() => set(noAllergies ? { noAllergies: false } : { allergies: [], noAllergies: true })}
          >
            אין לי אלרגיות
          </PrefChip>
          {presetLabels.map((l) => (
            <PrefChip
              key={l}
              on={value.allergies.includes(l)}
              onClick={() => set({ allergies: toggle(value.allergies, l), noAllergies: false })}
            >
              {l}
            </PrefChip>
          ))}
        </div>

        {customAllergies.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2" aria-label="אלרגיות שהוספתי">
            {customAllergies.map((x) => (
              <li
                key={x}
                className="inline-flex items-center gap-1 rounded-full bg-terracotta-700 py-1.5 pe-1.5 ps-4 font-semibold text-white"
              >
                {x}
                <button
                  type="button"
                  onClick={() => set({ allergies: value.allergies.filter((y) => y !== x) })}
                  aria-label={`מחיקת ${x}`}
                  className="grid h-7 w-7 place-items-center rounded-full hover:bg-white/20"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}

        {adding ? (
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <label htmlFor={inputId} className="sr-only">
              שם האלרגיה
            </label>
            <input
              id={inputId}
              autoFocus
              value={custom}
              maxLength={40}
              onChange={(e) => setCustom(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addCustom();
                }
                if (e.key === "Escape") setAdding(false);
              }}
              placeholder="למשל: תותים"
              className="min-w-0 flex-1 rounded-2xl border border-sand-300 bg-white px-4 py-3 text-ink-900 focus:border-terracotta-500"
            />
            <button
              type="button"
              onClick={addCustom}
              className="rounded-full bg-terracotta-600 px-5 py-3 font-bold text-white transition hover:bg-terracotta-700"
            >
              הוספה
            </button>
            <button
              type="button"
              onClick={() => {
                setCustom("");
                setAdding(false);
              }}
              className="rounded-full px-4 py-3 font-semibold text-ink-700 hover:bg-sand-100"
            >
              ביטול
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full border-2 border-dashed border-sand-300 px-4 py-2 font-semibold text-terracotta-700 hover:border-terracotta-700"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            הוספת אלרגיה
          </button>
        )}

        {value.allergies.length > 0 && (
          <label className="mt-4 flex items-start gap-3">
            <input
              type="checkbox"
              checked={value.shareAllergyName}
              onChange={(e) => set({ shareAllergyName: e.target.checked })}
              className="mt-1 h-5 w-5 shrink-0 accent-terracotta-500"
            />
            <span className="text-ink-700">
              המארח יכול לראות את השם שלי ליד האלרגיה. בלי הסימון הזה, המארח רואה רק את האלרגיה, בלי שם.
            </span>
          </label>
        )}
      </fieldset>
    </div>
  );
}
