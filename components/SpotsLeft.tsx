"use client";

import { spotsLeftText } from "@/lib/labels";
import { useTaken } from "@/lib/joins";

/** כמה מקומות נשארו – מהשרת, ועד שהוא עונה מהנתונים לדוגמה */
export default function SpotsLeft({
  experienceId,
  capacity,
  joined,
}: {
  experienceId: string;
  capacity: number;
  joined: number;
}) {
  const left = capacity - useTaken(experienceId, joined);
  return (
    <p className={`text-sm font-semibold ${left <= 3 ? "text-terracotta-600" : "text-terracotta-700"}`}>
      {spotsLeftText(left)}
    </p>
  );
}
