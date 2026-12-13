import type { Metadata } from "next";
import CreateExperienceForm from "@/components/CreateExperienceForm";

export const metadata: Metadata = { title: "לארח חוויה" };

export default function NewExperiencePage() {
  return (
    <div className="mx-auto max-w-7xl px-5 pt-28 md:px-8">
      <p className="font-semibold text-terracotta-600">ממשתתף/ת למארח/ת</p>
      <h1 className="mt-1 text-4xl font-extrabold text-ink-900 md:text-5xl">בואו נבנה חוויה ביחד</h1>
      <p className="mt-3 max-w-2xl text-lg leading-relaxed text-ink-700">
        יש משהו שאת/ה אוהב/ת לעשות? טיול קבוע, מקום סודי לשקיעה, משחק שישי בבוקר? זה כל מה שצריך כדי לארח.
        אנחנו נעזור עם השאר.
      </p>
      <CreateExperienceForm />
    </div>
  );
}
