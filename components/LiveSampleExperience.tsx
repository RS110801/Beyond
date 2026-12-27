"use client";

import ExperienceView from "./ExperienceView";
import { useLiveSample } from "@/lib/experiences-db";
import type { Experience } from "@/lib/types";

/** דף של חוויה לדוגמה: מוצג מיד מהנתונים הקבועים, ומתעדכן לנתונים העדכניים מהמסד (מקומות, תאריך...) */
export default function LiveSampleExperience({ e }: { e: Experience }) {
  return <ExperienceView e={useLiveSample(e)} />;
}
