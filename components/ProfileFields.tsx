"use client";

// חלקי הטופס של הפרופיל. משמשים גם בהרשמה (welcome) וגם בעריכת הפרופיל.
import { useId, useState } from "react";
import { Camera, Check, Trash2 } from "lucide-react";
import Avatar from "./Avatar";
import { INTERESTS, INTEREST_IDS, NEEDS, NEED_IDS, REGIONS, STORY_OPTIONS } from "@/lib/labels";
import { resizePhoto } from "@/lib/my-profile";
import { ADDRESS_OPTIONS, addr } from "@/lib/address";
import type { Address, Interest, NeedId, Region, StoryVisibility } from "@/lib/types";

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
