import type { Metadata } from "next";
import ExperienceBrowser from "@/components/ExperienceBrowser";
import Addr from "@/components/Addr";
import AiSearch from "@/components/AiSearch";
import type { Mood } from "@/lib/types";

export const metadata: Metadata = { title: "חוויות קרובות אלייך" };

export default async function ExperiencesPage({
  searchParams,
}: {
  searchParams: Promise<{ mood?: string }>;
}) {
  const { mood } = await searchParams;
  const initialMood = (["live", "understand", "talk"].includes(mood ?? "") ? mood : null) as Mood | null;

  return (
    <div className="mx-auto max-w-7xl px-5 pt-28 md:px-8">
      <h1 className="text-4xl font-extrabold text-ink-900 md:text-5xl">
        <Addr>חוויות קרובות אלייך</Addr>
      </h1>
      <p className="mt-2 text-lg text-ink-700">
        מה בא לך היום? בוחרים מצב רוח, אזור ומה עוזר לך, ואנחנו נראה רק מה שמתאים.
      </p>
      <AiSearch className="mt-6" />
      <ExperienceBrowser initialMood={initialMood} />
    </div>
  );
}
